// Playwright helpers for the discovery redesign specs.
// - Serves the synthetic catalogue in place of docs/manifest.json.
// - Blocks every non-local request. The Lucide CDN script is answered with a
//   no-op stub so icon code paths run without network access. Fuse.js and any
//   other CDN resource are aborted, so search runs on the app's local fallback.
// - installAwayPage serves a static same-origin page for history Back/Forward tests.
// Use together with `test.use({ serviceWorkers: 'block' })` so the service
// worker cannot answer requests from its cache and bypass these routes.
import { expect } from '@playwright/test';
import { SYNTHETIC_HACKS, SYSTEM_BY_ID } from './discovery-redesign-data.js';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);
const LUCIDE_STUB = 'window.lucide = window.lucide || { createIcons: function () {}, icons: {} };';

export const SEL = {
    grid: '#hackGrid',
    gridCards: '#hackGrid .hack-card[data-hack-id]',
    curated: '#curatedSections',
    curatedSections: '#curatedSections .curated-section',
    sortSelect: '#sortSelect',
    searchInput: '#searchInput',
    clearFilters: '#clearFilters',
    filterBar: '#filterBar',
    filterBarCount: '#filterBar .filter-bar-count',
    filterBarActions: '#filterBar .filter-bar-actions',
    filterBarClear: '#filterBar .filter-bar-clear'
};

/**
 * Install network isolation and the fixture manifest on a page.
 * Returns a list that collects every blocked external URL.
 */
export async function isolateDiscoveryPage(page, hacks = SYNTHETIC_HACKS) {
    const blocked = [];
    await page.route(url => !LOCAL_HOSTS.has(url.hostname), async route => {
        const url = route.request().url();
        if (/lucide/i.test(url)) {
            await route.fulfill({ status: 200, contentType: 'application/javascript', body: LUCIDE_STUB });
            return;
        }
        blocked.push(url);
        await route.abort('blockedbyclient');
    });
    await page.route(
        url => LOCAL_HOSTS.has(url.hostname) && url.pathname.endsWith('/manifest.json'),
        route => route.fulfill({ json: hacks, headers: { 'cache-control': 'no-store' } })
    );
    return { blocked };
}

export async function waitForLibrary(page) {
    await expect(page.locator(SEL.gridCards).first(), 'library grid renders fixture cards').toBeAttached();
}

export async function gotoLibrary(page) {
    await page.goto('/library/');
    await waitForLibrary(page);
}

// Same-origin page used to leave the library and return through browser history.
// It shares the library's origin (and so its session storage), has no scripts
// and makes no further requests.
export const AWAY_PATH = '/__discovery-history-away__.html';
export const AWAY_URL = /\/__discovery-history-away__\.html$/;
export const LIBRARY_URL = /\/library\/(?:[?#].*)?$/;
const AWAY_HTML = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Away</title></head>'
    + '<body><main id="historyAway">Away from the library</main></body></html>';

export async function installAwayPage(page) {
    await page.route(
        url => LOCAL_HOSTS.has(url.hostname) && url.pathname === AWAY_PATH,
        route => route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: AWAY_HTML })
    );
}

export async function gotoAway(page) {
    await page.goto(AWAY_PATH);
    await expect(page.locator('#historyAway'), 'away page renders').toBeVisible();
}

/**
 * Browser Back/Forward, then confirm the history entry. goBack/goForward can
 * resolve to null (no entry to move to, or no new main-resource response), so
 * the URL is the check rather than the return value.
 */
export async function historyBack(page, expectedUrl) {
    await page.goBack();
    await expect(page, 'Back lands on the expected history entry').toHaveURL(expectedUrl);
}

export async function historyForward(page, expectedUrl) {
    await page.goForward();
    await expect(page, 'Forward lands on the expected history entry').toHaveURL(expectedUrl);
}

export async function gridIds(page) {
    return page.locator(SEL.gridCards).evaluateAll(els => els.map(el => el.dataset.hackId));
}

export async function curatedIds(page, sectionKey) {
    return page
        .locator(`${SEL.curated} .curated-section[data-section-key="${sectionKey}"] .hack-card[data-hack-id]`)
        .evaluateAll(els => els.map(el => el.dataset.hackId));
}

/** Grid shows exactly these ids, in this order. Use for result sets smaller than a page. */
export async function expectGridExactly(page, expectedIds) {
    await expect.poll(() => gridIds(page), { message: 'grid ids (exact, ordered)' }).toEqual(expectedIds);
}

/**
 * Grid order matches the expected full order. Tolerates pagination: the
 * rendered list must be a prefix of the expected order with at least
 * `minRendered` items.
 */
export async function expectGridOrder(page, expectedIds, minRendered = Math.min(expectedIds.length, 4)) {
    await expect.poll(async () => {
        const ids = await gridIds(page);
        const prefix = expectedIds.slice(0, ids.length);
        return ids.length >= minRendered && ids.join(',') === prefix.join(',') ? 'match' : ids.join(',');
    }, { message: `grid order should start with ${expectedIds.join(',')}` }).toBe('match');
}

/** Grid ids are grouped by system in non-decreasing alphabetical order. */
export async function expectGridGroupedBySystem(page) {
    await expect.poll(async () => {
        const systems = (await gridIds(page)).map(id => SYSTEM_BY_ID[id]);
        const sorted = [...systems].sort((a, b) => a.localeCompare(b));
        return systems.length >= 4 && systems.join(',') === sorted.join(',') ? 'grouped' : systems.join(',');
    }, { message: 'grid grouped by meta.system' }).toBe('grouped');
}

export async function typeSearch(page, text) {
    await page.locator(SEL.searchInput).fill(text);
}

export function chip(page, type, value) {
    return page.locator(`${SEL.filterBar} .filter-bar-chips .tag-chip[data-filter-type="${type}"][data-filter-value="${value}"]`);
}

export function removableChip(page, type, value) {
    return page.locator(`${SEL.filterBar} .filter-bar-active-chips .tag-chip[data-filter-type="${type}"][data-filter-value="${value}"]`);
}

/**
 * Rewrite the persisted sort value in place, without assuming StateManager's
 * key prefix or value encoding. Returns the storage key that was changed, or null.
 */
export async function corruptPersistedSort(page, fromKey, toKey) {
    return page.evaluate(([from, to]) => {
        for (const store of [window.sessionStorage, window.localStorage]) {
            for (let i = 0; i < store.length; i++) {
                const key = store.key(i);
                if (key && key.includes('library_sort')) {
                    const raw = store.getItem(key) || '';
                    if (raw.includes(from)) {
                        store.setItem(key, raw.split(from).join(to));
                        return key;
                    }
                }
            }
        }
        return null;
    }, [fromKey, toKey]);
}
