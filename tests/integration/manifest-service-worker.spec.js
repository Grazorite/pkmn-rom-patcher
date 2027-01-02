import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const prefix = '/synthetic-app/';
const valid = [{ id: 'invented-catalogue-item', title: 'Synthetic entry' }];
const next = [{ id: 'another-invented-item', title: 'Updated synthetic entry' }];

test.use({ serviceWorkers: 'allow' });

async function withWorker(page, exercise, { cacheUnavailable = false } = {}) {
    const workerSource = await readFile('docs/sw.js', 'utf8');
    const loaderSource = await readFile('docs/assets/js/utils/manifest-loader.js', 'utf8');
    // Inject a failure at the storage boundary only, leaving real SW networking intact.
    const fault = cacheUnavailable ? `const originalCacheOpen = caches.open.bind(caches);
        caches.open = name => name === 'manifest-cache-v1'
            ? Promise.reject(new Error('Invented cache failure')) : originalCacheOpen(name);` : '';
    const source = fault + '\n' + workerSource;
    let mode = { status: 200, body: valid };
    const requests = [];
    const server = createServer((req, res) => {
        const path = new URL(req.url, 'http://127.0.0.1').pathname;
        res.setHeader('Cache-Control', 'no-store');
        if (path === prefix + 'sw.js') {
            res.setHeader('Content-Type', 'application/javascript');
            res.end(source);
        } else if (path === prefix || path === prefix + 'library/') {
            res.setHeader('Content-Type', 'text/html');
            res.end('<!doctype html><title>Synthetic service worker fixture</title>');
        } else if (path.endsWith('manifest.json')) {
            requests.push(path);
            if (mode.offline) { req.socket.destroy(); return; }
            res.statusCode = mode.status;
            res.setHeader('Content-Type', 'application/json');
            for (const [name, value] of Object.entries(mode.headers ?? {})) res.setHeader(name, value);
            res.end(mode.raw ?? JSON.stringify(mode.body));
        } else if (path === prefix + 'assets/js/utils/manifest-loader.js') {
            res.setHeader('Content-Type', 'application/javascript');
            res.end(loaderSource);
        } else if (path.startsWith(prefix + 'assets/')) {
            // Only the install-time cache paths: invented empty source, no real assets.
            res.setHeader('Content-Type', path.endsWith('.css') ? 'text/css' : 'application/javascript');
            res.end('');
        } else {
            res.statusCode = 404;
            res.end();
        }
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const origin = 'http://127.0.0.1:' + server.address().port;
    try {
        await page.goto(origin + prefix);
        await page.evaluate(async () => {
            await navigator.serviceWorker.register('./sw.js');
            await navigator.serviceWorker.ready;
            if (!navigator.serviceWorker.controller) {
                await new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange', resolve, {once: true}));
            }
        });
        await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
        const get = (file = 'manifest.json') => page.evaluate(async file => {
            const response = await fetch('./' + file, { cache: 'no-cache' });
            const text = await response.text();
            let json = null;
            try { json = JSON.parse(text); } catch {}
            return { status: response.status, json };
        }, file);
        await exercise({ get, setMode: value => { mode = value; }, requests, origin });
    } finally {
        // Do not leave artificial network sockets or service-worker processes alive.
        await page.close().catch(() => {});
        server.closeAllConnections();
        await new Promise(resolve => server.close(resolve));
    }
}

test('controlled cold network failure is not a successful empty catalogue', async ({ page }) => {
    await withWorker(page, async ({ get, setMode, requests }) => {
        setMode({ offline: true });
        expect((await get()).status).toBe(503);
        expect(requests).toContain(prefix + 'manifest.json');
    });
});

test('controlled warm network failure restores most recent valid catalogue', async ({ page }) => {
    await withWorker(page, async ({ get, setMode, requests }) => {
        expect(await get()).toEqual({ status: 200, json: valid });
        setMode({ status: 200, body: next });
        expect(await get()).toEqual({ status: 200, json: next });
        setMode({ offline: true });
        expect(await get()).toEqual({ status: 200, json: next });
        expect(requests.length).toBeGreaterThanOrEqual(3);
    });
});

test('malformed and HTTP failure responses do not replace a valid offline snapshot', async ({ page }) => {
    await withWorker(page, async ({ get, setMode }) => {
        expect(await get()).toEqual({ status: 200, json: valid });
        setMode({ status: 200, body: { temporary: 'invalid' } });
        expect(await get()).toEqual({ status: 200, json: { temporary: 'invalid' } });
        setMode({ status: 200, raw: '{ broken JSON' });
        expect(await get()).toEqual({ status: 200, json: null });
        setMode({ status: 503, body: { temporary: 'unavailable' } });
        expect((await get()).status).toBe(503);
        setMode({ offline: true });
        expect(await get()).toEqual({ status: 200, json: valid });
    });
});

test('valid empty catalogue is cached as valid data', async ({ page }) => {
    await withWorker(page, async ({ get, setMode }) => {
        expect(await get()).toEqual({ status: 200, json: valid });
        setMode({ status: 200, body: [] });
        expect(await get()).toEqual({ status: 200, json: [] });
        const savedEmpty = await page.evaluate(async () => {
            const cache = await caches.open('manifest-cache-v1');
            const response = await cache.match('./manifest.json');
            return response ? response.json() : null;
        });
        expect(savedEmpty).toEqual([]);
        setMode({ offline: true });
        expect(await get()).toEqual({ status: 200, json: [] });
    });
});

test('offline lookalike path cannot impersonate the canonical manifest cache', async ({ page }) => {
    await withWorker(page, async ({ get, setMode }) => {
        await page.evaluate(async () => {
            const otherCache = await caches.open('unrelated-synthetic-fixture');
            await otherCache.put('./manifest.json', new Response('[{"id":"unrelated"}]'));
        });
        setMode({ offline: true });
        expect((await get()).status).toBe(503);
        expect((await get('other-manifest.json')).status).toBe(503);
    });
});


test('unavailable manifest storage does not turn a successful fetch into a failure', async ({ page }) => {
    await withWorker(page, async ({ get, setMode }) => {
        expect(await get()).toEqual({ status: 200, json: valid });
        setMode({ offline: true });
        expect((await get()).status).toBe(503);
        setMode({ status: 200, body: next });
        expect(await get()).toEqual({ status: 200, json: next });
    }, { cacheUnavailable: true });
});

test('an invalid old snapshot is not treated as a catalogue', async ({ page }) => {
    await withWorker(page, async ({ get, setMode }) => {
        await page.evaluate(async () => {
            const cache = await caches.open('manifest-cache-v1');
            await cache.put('./manifest.json', new Response('{"unexpected":"old response"}'));
        });
        setMode({ offline: true });
        expect((await get()).status).toBe(503);
    });
});

test('the real ManifestLoader can retry after a controlled cold failure and read a warm snapshot', async ({ page }) => {
    await withWorker(page, async ({ origin, setMode }) => {
        setMode({ offline: true });
        await page.goto(origin + prefix + 'library/');
        await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
        const load = (fresh = false) => page.evaluate(async fresh => {
            const { ManifestLoader } = await import('../assets/js/utils/manifest-loader.js');
            if (fresh || !window.fixtureLoader) {
                window.fixtureLoader = new ManifestLoader();
                // Limit fixture backoff; production retry behavior remains covered separately.
                window.fixtureLoader.maxRetries = 0;
            }
            try { return { ok: true, data: await window.fixtureLoader.load() }; }
            catch { return { ok: false }; }
        }, fresh);
        expect(await load()).toEqual({ ok: false });
        setMode({ status: 200, body: next });
        expect(await load()).toEqual({ ok: true, data: next });
        setMode({ offline: true });
        expect(await load(true)).toEqual({ ok: true, data: next });
    });
});


test('non-GET catalogue requests do not enter manifest or generic storage paths', async ({ page }) => {
    await withWorker(page, async ({ setMode }) => {
        expect(await page.evaluate(async () => (await fetch('./manifest.json', { method: 'HEAD' })).status)).toBe(200);
        setMode({ offline: true });
        const networkRejected = await page.evaluate(async () => {
            try { await fetch('./manifest.json', { method: 'HEAD' }); return false; }
            catch { return true; }
        });
        expect(networkRejected).toBe(true);
    });
});


test('a real Cache API put rejection preserves both online response and prior snapshot', async ({ page }) => {
    await withWorker(page, async ({ get, setMode }) => {
        expect(await get()).toEqual({ status: 200, json: valid });
        // Cache.put rejects Vary: *; the candidate must not lose the earlier copy.
        setMode({ status: 200, body: next, headers: { Vary: '*' } });
        expect(await get()).toEqual({ status: 200, json: next });
        setMode({ offline: true });
        expect(await get()).toEqual({ status: 200, json: valid });
    });
});
