import { test, expect } from '@playwright/test';
import { SYNTHETIC_HACKS } from '../fixtures/discovery-redesign-data.js';
import { isolateDiscoveryPage, gotoLibrary, chip, removableChip } from '../fixtures/discovery-redesign-page.js';

test.use({ serviceWorkers: 'block', hasTouch: true });

async function openSheet(page) {
    await page.setViewportSize({ width: 320, height: 568 });
    await isolateDiscoveryPage(page);
    await gotoLibrary(page);
    await page.evaluate(() => window.scrollTo({ top: 846, behavior: 'instant' }));
    expect(await page.evaluate(() => scrollY)).toBe(846);
    await page.locator('#floatingFilterBtn').tap();
    await expect(page.locator('.mobile-filter-sheet')).toHaveCSS('right', '0px');
}

test('backdrop blocks swipes, content scrolls and desktop resize unlocks the page', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Real touch input uses Chromium DevTools');
    await openSheet(page);
    const session = await page.context().newCDPSession(page);
    async function swipe(x) {
        for (const y of [430, 394, 358, 322, 286, 250]) {
            await session.send('Input.dispatchTouchEvent', {
                type: y === 430 ? 'touchStart' : 'touchMove', touchPoints: [{ x, y }]
            });
            await page.waitForTimeout(40);
        }
        await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await page.waitForTimeout(350); // Let the compositor finish the gesture.
    }
    await swipe(20);
    expect(await page.evaluate(() => scrollY)).toBe(846);
    await swipe(190);
    expect(await page.locator('.mobile-filter-content').evaluate(el => el.scrollTop)).toBeGreaterThan(0);
    expect(await page.evaluate(() => scrollY)).toBe(846);
    await page.setViewportSize({ width: 900, height: 568 });
    await expect(page.locator('.mobile-filter-sheet')).not.toHaveClass(/open/);
    await expect(page.locator('.sidebar #searchInput')).toBeVisible();
    await expect(page.locator('.mobile-filter-backdrop')).toBeHidden();
    const start = await page.evaluate(() => scrollY);
    expect(start).toBe(846);
    await swipe(620);
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(start);
});

test('dialog confines focus and keeps collapsed options out of keyboard navigation', async ({ page }) => {
    await openSheet(page);
    const dialog = page.getByRole('dialog', { name: 'Filters' });
    const close = dialog.getByRole('button', { name: 'Close filters' });
    await expect(close).toBeFocused();
    await page.locator('#sortSelect').focus();
    await expect(close).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(dialog.locator('.filter-group h4').last()).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(close).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(dialog.getByRole('textbox', { name: 'Search hacks' })).toBeFocused();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    const system = dialog.getByRole('button', { name: /^System/ });
    const gba = dialog.locator('#system-GBA');
    await expect(system).toBeFocused();
    await gba.focus();
    await expect(system).toBeFocused();
    await expect(dialog.getByRole('checkbox')).toHaveCount(0);
    await page.keyboard.press('Space');
    await expect(system).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#hackGrid .hack-card')).toHaveCount(10);
    await page.keyboard.press('Tab');
    await expect(gba).toBeFocused();
    await page.keyboard.press('Space');
    await expect(gba).toBeChecked();
    await expect(gba).toBeFocused();
    await page.keyboard.press('Space');
    await expect(system).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(system).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(page.locator('#floatingFilterBtn')).toBeFocused();
    await expect(page.locator('#sortSelect')).toBeEnabled();
});

test('both cold curated rows load art across horizontal scroll and handle missing art', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await isolateDiscoveryPage(page, SYNTHETIC_HACKS.map(h => ({
        ...h, meta: { ...h.meta, images: { boxArt: '/art/' + h.id + '.svg' } }
    })));
    await page.route('**/art/*.svg', route => route.fulfill(route.request().url().endsWith('/syn-fox.svg')
        ? { status: 404, body: '' }
        : { contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="81" height="96"><circle cx="40" cy="48" r="30" fill="teal"/></svg>' }));
    await gotoLibrary(page);
    for (const key of ['recent', 'top-rated']) {
        const row = page.locator('[data-section-key="' + key + '"] .curated-scroll');
        const cards = row.locator('.hack-card');
        for (const card of [cards.first(), row.locator('[data-hack-id="syn-fox"]'), cards.last()]) {
            await card.scrollIntoViewIfNeeded();
            if (await card.getAttribute('data-hack-id') === 'syn-fox') {
                await expect(card.getByText('Image unavailable')).toBeVisible();
            } else {
                const image = card.locator('.hack-card-image img');
                await expect(image).toHaveJSProperty('naturalWidth', 81);
                await expect(image).toHaveCSS('opacity', '1');
                await expect(image).toHaveCSS('object-fit', 'cover');
                expect(await image.evaluate(img =>
                    img.offsetHeight <= img.parentElement.clientHeight &&
                    img.offsetWidth <= img.parentElement.clientWidth)).toBe(true);
            }
        }
        expect(await row.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
    }
});

for (const input of ['pointer', 'Enter', 'Space']) {
    test('curated card opens once and badge only filters after rerenders via ' + input, async ({ page }) => {
        await isolateDiscoveryPage(page);
        await gotoLibrary(page);
        await page.evaluate(() => {
            const original = window.app.openDetailPanel.bind(window.app);
            window.opens = [];
            window.app.openDetailPanel = id => {
                window.opens.push(id);
                return original(id);
            };
            window.app.renderCuratedSections();
            window.app.renderCuratedSections();
        });
        const card = page.locator('#curatedSections .hack-card').first();
        const badge = card.locator('.badge-system');
        if (input === 'pointer') await badge.click();
        else await badge.press(input);
        expect(await page.evaluate(() => window.opens)).toEqual([]);
        const toggle = chip(page, 'system', 'GBA');
        await expect(toggle).toHaveAttribute('aria-pressed', 'true');
        const remove = removableChip(page, 'system', 'GBA');
        await expect(remove).toHaveAccessibleName('Remove GBA filter');
        await remove.press('Enter');
        await expect(toggle).toHaveAttribute('aria-pressed', 'false');
        await expect(toggle).toBeFocused();
        if (input === 'pointer') await card.click({ position: { x: 12, y: 12 } });
        else await card.getByRole('button', { name: 'Cinder Quest' }).press(input);
        await expect(page.locator('#detailPanel')).toHaveClass(/open/);
        expect(await page.evaluate(() => window.opens)).toEqual(['syn-charlie']);
    });
}

test('desktop sidebar collapse removes its expanded checkboxes from focus', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await isolateDiscoveryPage(page);
    await gotoLibrary(page);
    const system = page.getByRole('button', { name: 'System', exact: true });
    await system.press('Enter');
    const gba = page.locator('#system-GBA');
    await gba.focus();
    await expect(gba).toBeFocused();
    const toggle = page.locator('#sidebarToggle');
    await toggle.press('Space');
    await gba.focus();
    await expect(toggle).toBeFocused();
    await expect(page.getByRole('checkbox')).toHaveCount(0);
    await toggle.press('Enter');
    await gba.focus();
    await expect(gba).toBeFocused();
});
