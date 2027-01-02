import { test, expect } from '../fixtures/base.js';
import { SYNTHETIC_HACKS } from '../fixtures/discovery-redesign-data.js';
import { isolateDiscoveryPage } from '../fixtures/discovery-redesign-page.js';
import { readFile } from 'node:fs/promises';

const selectors = {
    rom: '#rom-patcher-input-file-rom', apply: '#rom-patcher-button-apply',
    crc: '#rom-patcher-span-crc32', error: '#rom-patcher-error-message'
};
const fixture = {name: 'fixture.gba', mimeType: 'application/octet-stream', buffer: Buffer.alloc(4096)};

async function openFixture(page, mode) {
    // This only injects a benign processing fault; no real ROM or malformed input.
    await page.addInitScript(mode => {
        const NativeWorker = window.Worker;
        let injected = false;
        window.Worker = class extends NativeWorker {
            constructor(path, ...opts) {
                const kind = String(path).includes('RomPatcher.webworker.apply.js') ? 'apply'
                    : String(path).includes('RomPatcher.webworker.crc.js') ? 'crc' : '';
                if (!injected && kind === mode) {
                    injected = true;
                    super(URL.createObjectURL(new Blob([
                        'self.onmessage = () => { throw new Error("Synthetic processing failure"); };'
                    ], {type: 'application/javascript'})));
                } else {
                    super(path, ...opts);
                }
                this.kind = kind;
            }
            postMessage(...args) {
                if (!injected && this.kind === 'apply' && mode === 'send') {
                    injected = true;
                    throw new Error('Synthetic send failure');
                }
                return super.postMessage(...args);
            }
            set onmessage(handler) {
                super.onmessage = event => {
                    if (!injected && ((this.kind === 'apply' && mode === 'stale') || (this.kind === 'crc' && mode === 'stale-crc'))) {
                        injected = true;
                        window.__releaseSyntheticWorker = () => handler(event);
                    } else handler(event);
                };
            }
            get onmessage() { return super.onmessage; }
        };
    }, mode);
    const fixtures = ['Emerald Paper', 'Gold Wire'].map((title, i) => ({
        ...SYNTHETIC_HACKS[i], title, type: 'ips', file: `/synthetic/fixture-${i}.ips`,
        meta: {...SYNTHETIC_HACKS[i].meta, ...(i === 1 ? {crc32: '12345678'} : {})}
    }));
    await isolateDiscoveryPage(page, fixtures);
    await page.route('**/synthetic/fixture-*.ips', route => route.fulfill({
        contentType: 'application/octet-stream',
        body: Buffer.from(route.request().url().includes('fixture-0') ? '5041544348000000000101454f46' : '5041544348000000000102454f46', 'hex')
    }));
    await page.goto('/patcher/');
    await page.waitForFunction(() => window.patcherApp?.patches.length === 2);
    await selectPatch(page, 'Emerald');
}
async function selectPatch(page, name) {
    await page.fill('#patchSearch', name);
    const result = page.locator('.patch-result').filter({hasText: name});
    await expect(result).toHaveCount(1);
    await result.click();
    await expect(page.locator('#rom-patcher-container')).toBeVisible();
}
async function uploadRom(page) {
    const rom = page.locator(selectors.rom);
    await expect(rom).toBeEnabled();
    await rom.setInputFiles(fixture);
}
async function ready(page) {
    await expect(page.locator(selectors.crc)).toHaveText(/^c71c0011$/i);
    await expect(page.locator(selectors.apply)).toBeEnabled();
}
async function applyAndCheck(page, firstByte = 1) {
    const downloadPromise = page.waitForEvent('download');
    await page.locator(selectors.apply).click();
    const download = await downloadPromise;
    const bytes = await readFile(await download.path());
    expect(bytes.length).toBe(4096);
    expect(bytes[0]).toBe(firstByte);
    expect(bytes.subarray(1).every(value => value === 0)).toBe(true);
    await expect(page.locator(selectors.apply)).toBeEnabled();
}

test.describe('Worker processing recovery', () => {
    test.use({serviceWorkers: 'block'});

    test('apply worker failure clears detached inputs and allows a fresh selection', async ({page}) => {
        const errors = []; page.on('pageerror', error => errors.push(error.message));
        await openFixture(page, 'apply');
        await uploadRom(page); await ready(page);
        await page.locator(selectors.apply).click();
        await expect(page.locator(selectors.error)).toHaveText('Processing failed. Select the patch and ROM again.');
        await expect(page.locator(selectors.apply)).toBeDisabled();
        await expect(page.locator(selectors.rom)).toBeEnabled();
        await expect(page.locator(selectors.crc)).toHaveText('');
        await page.locator('#closePatchDescription').click();
        await selectPatch(page, 'Emerald');
        await uploadRom(page); await ready(page);
        await applyAndCheck(page);
        expect(errors).toEqual([]);
    });

    test('keyboard Close restores search focus', async ({page, isMobile}) => {
        test.skip(isMobile, 'keyboard interaction is covered on desktop');
        await openFixture(page, 'normal');
        const close = page.getByRole('button', {name: 'Close patch details'});
        await close.focus();
        await close.press('Enter');
        await expect(page.locator('#patchSearch')).toBeFocused();
        await expect(page.locator('#rom-patcher-container')).toBeHidden();
    });

    test('checksum worker failure resets stale calculation and can recover without changing patch', async ({page}) => {
        const errors = []; page.on('pageerror', error => errors.push(error.message));
        await openFixture(page, 'crc'); await uploadRom(page);
        await expect(page.locator(selectors.error)).toHaveText('Processing failed. Select the ROM again.');
        await expect(page.locator(selectors.apply)).toBeDisabled();
        await expect(page.locator(selectors.rom)).toBeEnabled();
        await expect(page.locator(selectors.crc)).toHaveText('');
        await uploadRom(page); await ready(page); await applyAndCheck(page);
        expect(errors).toEqual([]);
    });

    test('a synchronous apply send failure preserves the intact inputs for immediate retry', async ({page}) => {
        await openFixture(page, 'send'); await uploadRom(page); await ready(page);
        await page.locator(selectors.apply).click();
        await expect(page.locator(selectors.error)).toHaveText('Processing failed. Try again.');
        await ready(page); await applyAndCheck(page);
    });

    test('changing patch during pending apply revalidates the new selection and rejects stale output', async ({page, isMobile}) => {
        const errors = []; const downloads = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('download', file => downloads.push(file.suggestedFilename()));
        await openFixture(page, 'stale'); await uploadRom(page); await ready(page);
        await page.locator(selectors.apply).click();
        await page.waitForFunction(() => typeof window.__releaseSyntheticWorker === 'function');
        await page.evaluate(() => RomPatcherWeb.setSettings({requireValidation:true}));
        // Real pointer/touch interaction: layout must not extend beyond the device viewport.
        const close = page.locator('#closePatchDescription');
        await expect(close).toBeVisible();
        await close.scrollIntoViewIfNeeded();
        await expect(close).toHaveAccessibleName('Close patch details');
        await expect.poll(() => page.evaluate(() => ({inner:innerWidth,document:document.documentElement.scrollWidth}))).toEqual({inner:page.viewportSize().width,document:page.viewportSize().width});
        if (isMobile) {
            const box = await close.boundingBox();
            expect(box.width).toBeGreaterThanOrEqual(44);
            expect(box.height).toBeGreaterThanOrEqual(44);
            await close.tap({timeout:6000});
        }
        else await close.click({timeout:6000});
        await selectPatch(page, 'Gold');
        await expect(page.locator('#rom-patcher-loaded-patch-name')).toHaveText('fixture-1.ips');
        await expect(page.locator('#rom-patcher-select-patch')).toContainText('Gold Wire');
        await page.waitForTimeout(450); // both the old close and current open timers have settled
        await expect(page.locator('#selectedPatch')).toHaveCount(1);
        await expect(page.locator('#selectedPatch')).toBeVisible();
        await expect(page.locator('#selectedPatch')).toHaveClass(/\bshow\b/);
        await expect(page.locator('#selectedPatch')).not.toHaveClass(/\bhide\b/);
        await expect.poll(() => page.locator('#selectedPatch').evaluate(el => el.inert)).toBe(false);
        await expect.poll(() => page.locator('#selectedPatch').evaluate(el => getComputedStyle(el).opacity)).toBe('1');
        await page.locator('#closePatchDescription').click({ trial: true });
        await expect(page.locator('#selectedPatchBanner')).toContainText('Gold Wire');
        await page.evaluate(() => window.__releaseSyntheticWorker());
        await expect(page.locator(selectors.rom)).toBeEnabled();
        await expect(page.locator(selectors.apply)).toBeDisabled();
        await expect(page.locator(selectors.error)).toHaveText('Source ROM checksum mismatch');
        expect(downloads).toEqual([]);
        // Creator mode deliberately bypasses source validation; verify exact current output.
        await page.evaluate(() => { RomPatcherWeb.setSettings({requireValidation:false}); RomPatcherWeb.calculateCurrentRomChecksums(); });
        await ready(page); await applyAndCheck(page, 2);
        expect(downloads).toHaveLength(1);
        expect(errors).toEqual([]);
    });
    test('a newer ROM selected before an old checksum reply receives its own checksum', async ({page}) => {
        const errors = []; page.on('pageerror', error => errors.push(error.message));
        await openFixture(page, 'stale-crc'); await uploadRom(page);
        await page.waitForFunction(() => typeof window.__releaseSyntheticWorker === 'function');
        await page.evaluate(() => {
            const next = new BinFile(new Uint8Array(4096).fill(2));
            next.fileName = 'new-fixture.gba';
            RomPatcherWeb.provideRomFile(next, true);
            window.__releaseSyntheticWorker();
        });
        await expect(page.locator(selectors.crc)).toHaveText(/^e7e6ce3e$/i);
        await expect(page.locator(selectors.apply)).toBeEnabled();
        expect(errors).toEqual([]);
    });

    test('synthetic ZIP ROM and embedded optional patch keep the normal output path', async ({page}) => {
        // Deflated ZIPs contain only the invented zero-filled fixture and two one-byte IPS records.
        const romZip = Buffer.from('UEsDBBQAAAAIAAAAIVARABzHFAAAAAAQAAALAAAAZml4dHVyZS5nYmHtwQENAAAAwqD3T20PBxQAAADwblBLAQIUAxQAAAAIAAAAIVARABzHFAAAAAAQAAALAAAAAAAAAAAAAACAAQAAAABmaXh0dXJlLmdiYVBLBQYAAAAAAQABADkAAAA9AAAAAAA=', 'base64');
        const patchZip = Buffer.from('UEsDBBQAAAAIAAAAIVAsFcJwDgAAAA4AAAAIAAAAYmFzZS5pcHMLcAxx9mAAAkZGV383AFBLAwQUAAAACAAAACFQdrEAxBAAAAAOAAAADAAAAG9wdGlvbmFsLmlwcwtwDHH2YGBgZGBkcvV3AwBQSwECFAMUAAAACAAAACFQLBXCcA4AAAAOAAAACAAAAAAAAAAAAAAAgAEAAAAAYmFzZS5pcHNQSwECFAMUAAAACAAAACFQdrEAxBAAAAAOAAAADAAAAAAAAAAAAAAAgAE0AAAAb3B0aW9uYWwuaXBzUEsFBgAAAAACAAIAcAAAAG4AAAAAAA==', 'base64');
        await openFixture(page, 'normal');
        await expect(page.locator('#rom-patcher-select-patch')).toContainText('Emerald Paper');
        await expect(page.locator(selectors.rom)).toBeEnabled();
        await page.route('**/synthetic/bundle.zip', route => route.fulfill({contentType:'application/zip',body:patchZip}));
        await page.evaluate(() => RomPatcherWeb.setEmbededPatches({
            file:'/synthetic/bundle.zip', patches:[{file:'base.ips', name:'Base', outputName:'Synthetic'},{file:'optional.ips',name:'Optional',optional:true}]
        }));
        const optional = page.locator('#rom-patcher-container-optional-patches input');
        await expect(optional).toBeEnabled();
        await expect(page.locator(selectors.rom)).toBeEnabled();
        await page.locator(selectors.rom).setInputFiles({name:'fixture.zip',mimeType:'application/zip',buffer:romZip});
        await ready(page); await applyAndCheck(page);
        // The host app hides the upstream optional-patch selector; exercise the core path directly.
        await optional.evaluate(input => { input.checked = true; });
        const pending = page.waitForEvent('download'); await page.locator(selectors.apply).click();
        const download=await pending; const bytes=await readFile(await download.path());
        expect(bytes.length).toBe(4096); expect([...bytes.subarray(0,2)]).toEqual([1,2]);
        expect(bytes.subarray(2).every(value=>value===0)).toBe(true);
        await expect(page.locator(selectors.apply)).toBeEnabled();
    });

});
