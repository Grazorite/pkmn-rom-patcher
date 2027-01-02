// Discovery redesign regression coverage for docs/library/index.html.
// Spec: .kiro/specs/discovery-ux/requirements.md (Req 3, 4, 5, 6) and .kiro/specs/discovery-ux/design.md.
// Data: synthetic fixtures only (tests/fixtures/discovery-redesign-data.js).
// Network: external requests are blocked; the service worker is disabled.
// History: Back/Forward use a static same-origin away page; refresh resets state.
import { test, expect } from '@playwright/test';
import {
    SORT_KEYS,
    EXPECTED_ORDER,
    EXPECTED_RESULTS,
    SEARCH_TERM,
    NO_MATCH_TERM,
    CURATED_LIMIT,
    SYNTHETIC_HACKS
} from '../fixtures/discovery-redesign-data.js';
import {
    SEL,
    isolateDiscoveryPage,
    gotoLibrary,
    waitForLibrary,
    curatedIds,
    expectGridExactly,
    expectGridOrder,
    expectGridGroupedBySystem,
    typeSearch,
    chip,
    removableChip,
    corruptPersistedSort,
    installAwayPage,
    gotoAway,
    historyBack,
    historyForward,
    AWAY_URL,
    LIBRARY_URL
} from '../fixtures/discovery-redesign-page.js';

test.use({ serviceWorkers: 'block' });

test.beforeEach(async ({ page }) => {
    await isolateDiscoveryPage(page);
});

test.describe('Discovery redesign: sort order', () => {
    test('defaults to Recently Updated and offers every sort key (Req 5.2, 5.4)', async ({ page }) => {
        await gotoLibrary(page);

        const select = page.locator(SEL.sortSelect);
        await expect(select).toHaveValue('recent');
        const values = await select.locator('option').evaluateAll(opts => opts.map(o => o.value));
        expect(values).toEqual(SORT_KEYS);

        await expectGridOrder(page, EXPECTED_ORDER.recent);
    });

    test('each sort option reorders the main grid (Req 5.3)', async ({ page }) => {
        await gotoLibrary(page);
        const select = page.locator(SEL.sortSelect);

        await select.selectOption('title-az');
        await expectGridOrder(page, EXPECTED_ORDER['title-az']);

        await select.selectOption('title-za');
        await expectGridOrder(page, EXPECTED_ORDER['title-za']);

        await select.selectOption('top-rated');
        await expectGridOrder(page, EXPECTED_ORDER['top-rated']);

        await select.selectOption('system');
        await expectGridGroupedBySystem(page);

        await select.selectOption('recent');
        await expectGridOrder(page, EXPECTED_ORDER.recent);
    });

    test('selected sort survives navigating away and back (Req 5.5)', async ({ page }) => {
        await gotoLibrary(page);
        await page.locator(SEL.sortSelect).selectOption('title-za');
        await expectGridOrder(page, EXPECTED_ORDER['title-za']);

        await page.goto('about:blank');
        await gotoLibrary(page);
        await expect(page.locator(SEL.sortSelect)).toHaveValue('title-za');
        await expectGridOrder(page, EXPECTED_ORDER['title-za']);
    });

    test('refresh resets the session sort and search', async ({ page }) => {
        await gotoLibrary(page);
        await page.locator(SEL.sortSelect).selectOption('title-za');
        await expectGridOrder(page, EXPECTED_ORDER['title-za']);
        await typeSearch(page, SEARCH_TERM);
        await expect(page.locator(SEL.curated)).toBeHidden();
        await page.reload();
        await waitForLibrary(page);
        await expectGridOrder(page, EXPECTED_ORDER.recent);
        await expect(page.locator(SEL.curated)).toBeVisible();
        await expect(page.locator(SEL.sortSelect)).toHaveValue('recent');
        await expect(page.locator(SEL.searchInput)).toHaveValue('');
    });

    test('an unrecognised persisted sort key falls back to recent', async ({ page }) => {
        await gotoLibrary(page);
        await page.locator(SEL.sortSelect).selectOption('title-za');
        await expectGridOrder(page, EXPECTED_ORDER['title-za']);

        const changedKey = await corruptPersistedSort(page, 'title-za', 'not-a-sort-key');
        expect(changedKey, 'a storage entry containing "library_sort" holds the saved sort').not.toBeNull();

        await page.goto('about:blank');
        await gotoLibrary(page);
        await expect(page.locator(SEL.sortSelect)).toHaveValue('recent');
        await expectGridOrder(page, EXPECTED_ORDER.recent);
    });
});

test.describe('Discovery redesign: combined filters and search', () => {
    test('search and filter chips intersect, sync the sidebar and keep the chosen sort (Req 3.2, 3.3, 3.6, 6.4)', async ({ page }) => {
        await gotoLibrary(page);

        await typeSearch(page, SEARCH_TERM);
        await expectGridExactly(page, EXPECTED_RESULTS.quest);

        await chip(page, 'system', 'GBA').click();
        await expectGridExactly(page, EXPECTED_RESULTS.questGba);

        await chip(page, 'status', 'Completed').click();
        await expectGridExactly(page, EXPECTED_RESULTS.questGbaCompleted);

        await expect(page.locator(SEL.filterBarCount)).toHaveText('2 active');
        await expect(chip(page, 'system', 'GBA')).toHaveClass(/\bactive\b/);
        await expect(chip(page, 'status', 'Completed')).toHaveClass(/\bactive\b/);
        await expect(page.locator('#system-GBA')).toBeChecked();
        await expect(page.locator('#status-Completed')).toBeChecked();
        await expect(page.locator(SEL.searchInput)).toHaveValue(SEARCH_TERM);

        await page.locator(SEL.sortSelect).selectOption('title-za');
        await expectGridExactly(page, EXPECTED_RESULTS.questGbaCompletedTitleZa);
    });

    test('removing an active chip widens results and unchecks the sidebar option (Req 6.3, 6.4)', async ({ page }) => {
        await gotoLibrary(page);
        await typeSearch(page, SEARCH_TERM);
        await expectGridExactly(page, EXPECTED_RESULTS.quest);
        await chip(page, 'system', 'GBA').click();
        await chip(page, 'status', 'Completed').click();
        await expectGridExactly(page, EXPECTED_RESULTS.questGbaCompleted);

        await removableChip(page, 'status', 'Completed').click();

        await expectGridExactly(page, EXPECTED_RESULTS.questGba);
        await expect(page.locator(SEL.filterBarCount)).toHaveText('1 active');
        await expect(chip(page, 'status', 'Completed')).not.toHaveClass(/\bactive\b/);
        await expect(page.locator('#status-Completed')).not.toBeChecked();
        await expect(page.locator('#system-GBA')).toBeChecked();
    });

    test('active filters and search survive navigation', async ({ page }) => {
        await gotoLibrary(page);
        await typeSearch(page, SEARCH_TERM);
        await expectGridExactly(page, EXPECTED_RESULTS.quest);
        await chip(page, 'system', 'GBA').click();
        await expectGridExactly(page, EXPECTED_RESULTS.questGba);

        await page.goto('about:blank');
        await gotoLibrary(page);

        await expect(page.locator(SEL.searchInput)).toHaveValue(SEARCH_TERM);
        await expectGridExactly(page, EXPECTED_RESULTS.questGba);
        await expect(page.locator(SEL.curated)).toBeHidden();
    });
});

test.describe('Discovery redesign: empty results and reset', () => {
    test('a search with no matches renders no cards, and Clear filters restores the full library', async ({ page }) => {
        await gotoLibrary(page);

        await typeSearch(page, NO_MATCH_TERM);
        await expectGridExactly(page, []);
        await expect(page.locator(SEL.curated)).toBeHidden();

        await page.locator(SEL.clearFilters).click();

        await expect(page.locator(SEL.searchInput)).toHaveValue('');
        await expectGridOrder(page, EXPECTED_ORDER.recent);
        await expect(page.locator(SEL.curated)).toBeVisible();
        await expect(page.locator(SEL.filterBarActions)).toHaveCount(0);
    });

    test('contradictory search and filter yield no cards, and Clear all resets chips, checkboxes and search', async ({ page }) => {
        await gotoLibrary(page);

        await typeSearch(page, SEARCH_TERM);
        await expectGridExactly(page, EXPECTED_RESULTS.quest);
        await chip(page, 'system', 'NDS').click();
        await expectGridExactly(page, EXPECTED_RESULTS.questNds);
        await expect(page.locator(SEL.filterBarCount)).toHaveText('1 active');

        await page.locator(SEL.filterBarClear).click();

        await expectGridOrder(page, EXPECTED_ORDER.recent);
        await expect(page.locator(SEL.searchInput)).toHaveValue('');
        await expect(chip(page, 'system', 'NDS')).not.toHaveClass(/\bactive\b/);
        await expect(page.locator('#system-NDS')).not.toBeChecked();
        await expect(page.locator(SEL.filterBarActions)).toHaveCount(0);
        await expect(page.locator(SEL.curated)).toBeVisible();
    });

    test('reset keeps the selected sort', async ({ page }) => {
        await gotoLibrary(page);
        await page.locator(SEL.sortSelect).selectOption('top-rated');
        await chip(page, 'system', 'GBC').click();
        await expectGridExactly(page, ['syn-india', 'syn-echo', 'syn-bravo']);

        await page.locator(SEL.clearFilters).click();

        await expect(page.locator(SEL.sortSelect)).toHaveValue('top-rated');
        await expectGridOrder(page, EXPECTED_ORDER['top-rated']);
    });
});

// Restrict a full expected sort order to a subset of ids.
function inSortOrder(sortKey, ids) {
    return EXPECTED_ORDER[sortKey].filter(id => ids.includes(id));
}

// "Quest" + GBA chip, sorted Z-A: syn-hotel, syn-charlie, syn-alpha.
const QUEST_GBA_TITLE_ZA = inSortOrder('title-za', EXPECTED_RESULTS.questGba);
// "Quest" with no chip, sorted A-Z: syn-alpha, syn-charlie, syn-echo, syn-hotel.
const QUEST_TITLE_AZ = inSortOrder('title-az', EXPECTED_RESULTS.quest);

async function applyQuestGbaTitleZa(page) {
    await typeSearch(page, SEARCH_TERM);
    await expectGridExactly(page, EXPECTED_RESULTS.quest);
    await chip(page, 'system', 'GBA').click();
    await expectGridExactly(page, EXPECTED_RESULTS.questGba);
    await page.locator(SEL.sortSelect).selectOption('title-za');
    await expectGridExactly(page, QUEST_GBA_TITLE_ZA);
}

// Controls and results must agree: a browser restoring form values on its own
// (without the app re-applying them) shows the controls but the wrong cards.
async function expectQuestGbaTitleZa(page) {
    await waitForLibrary(page);
    await expect(page.locator(SEL.sortSelect)).toHaveValue('title-za');
    await expect(page.locator(SEL.searchInput)).toHaveValue(SEARCH_TERM);
    await expect(chip(page, 'system', 'GBA')).toHaveClass(/\bactive\b/);
    await expect(page.locator('#system-GBA')).toBeChecked();
    await expect(page.locator(SEL.filterBarCount)).toHaveText('1 active');
    await expect(page.locator(SEL.curated)).toBeHidden();
    await expectGridExactly(page, QUEST_GBA_TITLE_ZA);
}

async function expectDefaultLibrary(page) {
    await waitForLibrary(page);
    await expect(page.locator(SEL.sortSelect)).toHaveValue('recent');
    await expect(page.locator(SEL.searchInput)).toHaveValue('');
    await expect(chip(page, 'system', 'GBA')).not.toHaveClass(/\bactive\b/);
    await expect(page.locator('#system-GBA')).not.toBeChecked();
    await expect(page.locator(SEL.filterBarActions)).toHaveCount(0);
    await expect(page.locator(SEL.curated)).toBeVisible();
    await expectGridOrder(page, EXPECTED_ORDER.recent);
}

test.describe('Discovery redesign: browser history', () => {
    test.beforeEach(async ({ page }) => {
        await installAwayPage(page);
    });

    test('Back and Forward return to the same query, sort, filters and results', async ({ page }) => {
        // History: [away, library, away].
        await gotoAway(page);
        await gotoLibrary(page);
        await applyQuestGbaTitleZa(page);
        await gotoAway(page);

        await historyBack(page, LIBRARY_URL);
        await expectQuestGbaTitleZa(page);

        await historyBack(page, AWAY_URL);
        await historyForward(page, LIBRARY_URL);
        await expectQuestGbaTitleZa(page);

        await historyForward(page, AWAY_URL);
        await historyBack(page, LIBRARY_URL);
        await expectQuestGbaTitleZa(page);
    });

    test('changes made after returning are what the next Back and Forward show', async ({ page }) => {
        await gotoAway(page);
        await gotoLibrary(page);
        await applyQuestGbaTitleZa(page);
        await gotoAway(page);
        await historyBack(page, LIBRARY_URL);
        await expectQuestGbaTitleZa(page);

        await removableChip(page, 'system', 'GBA').click();
        await expectGridExactly(page, inSortOrder('title-za', EXPECTED_RESULTS.quest));
        await page.locator(SEL.sortSelect).selectOption('title-az');
        await expectGridExactly(page, QUEST_TITLE_AZ);

        await historyForward(page, AWAY_URL);
        await historyBack(page, LIBRARY_URL);

        await waitForLibrary(page);
        await expect(page.locator(SEL.sortSelect)).toHaveValue('title-az');
        await expect(page.locator(SEL.searchInput)).toHaveValue(SEARCH_TERM);
        await expect(chip(page, 'system', 'GBA')).not.toHaveClass(/\bactive\b/);
        await expect(page.locator('#system-GBA')).not.toBeChecked();
        await expect(page.locator(SEL.curated)).toBeHidden();
        await expectGridExactly(page, QUEST_TITLE_AZ);
    });

    // The established refresh rule covers sort and search, so no chip is applied here.
    test('refresh after returning still resets sort and search, and later Back and Forward keep the reset', async ({ page }) => {
        const questTitleZa = inSortOrder('title-za', EXPECTED_RESULTS.quest);
        await gotoAway(page);
        await gotoLibrary(page);
        await typeSearch(page, SEARCH_TERM);
        await expectGridExactly(page, EXPECTED_RESULTS.quest);
        await page.locator(SEL.sortSelect).selectOption('title-za');
        await expectGridExactly(page, questTitleZa);
        await gotoAway(page);

        await historyBack(page, LIBRARY_URL);
        await waitForLibrary(page);
        await expect(page.locator(SEL.sortSelect)).toHaveValue('title-za');
        await expect(page.locator(SEL.searchInput)).toHaveValue(SEARCH_TERM);
        await expect(page.locator(SEL.curated)).toBeHidden();
        await expectGridExactly(page, questTitleZa);

        await page.reload();
        await expectDefaultLibrary(page);

        // The refresh must clear the saved state, not only skip restoring it once.
        await historyBack(page, AWAY_URL);
        await historyForward(page, LIBRARY_URL);
        await expectDefaultLibrary(page);
    });
});

// Simulates a back/forward-cache return: set the search box to what the browser
// left there (WebKit empties autocomplete="off" inputs, without an input event),
// then fire pageshow. Not every engine exposes a PageTransitionEvent constructor.
async function simulatePageShow(page, { persisted, searchValue }) {
    await page.evaluate(([isPersisted, value]) => {
        document.getElementById('searchInput').value = value;
        let event;
        try {
            event = new PageTransitionEvent('pageshow', { persisted: isPersisted });
        } catch {
            event = new Event('pageshow');
            Object.defineProperty(event, 'persisted', { value: isPersisted });
        }
        window.dispatchEvent(event);
    }, [persisted, searchValue]);
}

test.describe('Discovery redesign: back/forward cache return', () => {
    test('a persisted pageshow puts back a search query the browser cleared, without re-filtering', async ({ page }) => {
        await gotoLibrary(page);
        await applyQuestGbaTitleZa(page);

        // Only bfcache returns are repaired; ordinary pageshow events are left alone.
        await simulatePageShow(page, { persisted: false, searchValue: '' });
        await expect(page.locator(SEL.searchInput)).toHaveValue('');

        await simulatePageShow(page, { persisted: true, searchValue: '' });
        await expectQuestGbaTitleZa(page);
    });

    // Matches instrumented WebKit: at pageshow the box still holds "Quest" and the
    // app's query is "Quest"; the box is emptied on a later task, with no input event.
    // The clear is queued after the app's 0 ms pass, so only a later pass can repair it.
    test('a search box cleared after a persisted pageshow is put back', async ({ page }) => {
        await gotoLibrary(page);
        await applyQuestGbaTitleZa(page);

        const atEvent = await page.evaluate(() => new Promise(resolve => {
            const input = document.getElementById('searchInput');
            dispatchPersistedPageShow();
            const valueAtEvent = input.value;
            setTimeout(() => {
                input.value = '';
                resolve({ valueAtEvent, valueAfterLateClear: input.value });
            }, 0);

            function dispatchPersistedPageShow() {
                let event;
                try {
                    event = new PageTransitionEvent('pageshow', { persisted: true });
                } catch {
                    event = new Event('pageshow');
                    Object.defineProperty(event, 'persisted', { value: true });
                }
                window.dispatchEvent(event);
            }
        }));
        expect(atEvent).toEqual({ valueAtEvent: SEARCH_TERM, valueAfterLateClear: '' });

        await expectQuestGbaTitleZa(page);
    });

    test('clearing the search box by hand right after a persisted pageshow is not undone', async ({ page }) => {
        const gbaTitleZa = EXPECTED_ORDER['title-za']
            .filter(id => SYNTHETIC_HACKS.find(h => h.id === id).meta.system === 'GBA');
        await gotoLibrary(page);
        await applyQuestGbaTitleZa(page);

        // Pageshow, then an immediate user edit inside the resync window.
        await simulatePageShow(page, { persisted: true, searchValue: SEARCH_TERM });
        await page.evaluate(() => {
            const input = document.getElementById('searchInput');
            input.value = '';
            input.dispatchEvent(new Event('input', { bubbles: true }));
        });

        // The search delay (400 ms) outlasts every resync pass, so the widened grid
        // also proves no pass refilled "Quest" before the edit was applied.
        await expectGridExactly(page, gbaTitleZa);
        await expect(page.locator(SEL.searchInput)).toHaveValue('');
        await expect(page.locator(SEL.sortSelect)).toHaveValue('title-za');
        await expect(chip(page, 'system', 'GBA')).toHaveClass(/\bactive\b/);
    });

    test('a persisted pageshow keeps a search value the browser kept, including unsaved typing', async ({ page }) => {
        await gotoLibrary(page);
        await applyQuestGbaTitleZa(page);

        await simulatePageShow(page, { persisted: true, searchValue: 'Ember' });

        await expect(page.locator(SEL.searchInput)).toHaveValue('Ember');
        await expect(page.locator(SEL.sortSelect)).toHaveValue('title-za');
        await expectGridExactly(page, QUEST_GBA_TITLE_ZA);
    });
});

test.describe('Discovery redesign: curated sections', () => {
    test('render Recently Updated and Top Rated rows capped at 8, in sort order (Req 4.1, 4.2, 4.3)', async ({ page }) => {
        expect(SYNTHETIC_HACKS.length).toBeGreaterThan(CURATED_LIMIT);
        await gotoLibrary(page);

        await expect(page.locator(SEL.curated)).toBeVisible();
        const keys = await page.locator(SEL.curatedSections)
            .evaluateAll(els => els.map(el => el.dataset.sectionKey));
        expect(keys).toEqual(['recent', 'top-rated']);

        await expect(page.locator(`${SEL.curated} .curated-section[data-section-key="recent"] .curated-title`))
            .toHaveText('Recently Updated');
        await expect(page.locator(`${SEL.curated} .curated-section[data-section-key="top-rated"] .curated-title`))
            .toHaveText('Top Rated');

        expect(await curatedIds(page, 'recent')).toEqual(EXPECTED_ORDER.recent.slice(0, CURATED_LIMIT));
        expect(await curatedIds(page, 'top-rated')).toEqual(EXPECTED_ORDER['top-rated'].slice(0, CURATED_LIMIT));
    });

    test('hide while searching and return when the search is cleared by hand (Req 4.6, 4.7)', async ({ page }) => {
        await gotoLibrary(page);

        await typeSearch(page, SEARCH_TERM);
        await expectGridExactly(page, EXPECTED_RESULTS.quest);
        await expect(page.locator(SEL.curated)).toBeHidden();

        await typeSearch(page, '');
        await expectGridOrder(page, EXPECTED_ORDER.recent);
        await expect(page.locator(SEL.curated)).toBeVisible();
    });

    test('hide while a chip filter is active and return when it is toggled off (Req 4.6, 4.7)', async ({ page }) => {
        await gotoLibrary(page);

        await chip(page, 'system', 'GBC').click();
        await expect(page.locator(SEL.curated)).toBeHidden();

        await chip(page, 'system', 'GBC').click();
        await expect(page.locator(SEL.curated)).toBeVisible();
        await expect(page.locator(SEL.filterBarActions)).toHaveCount(0);
    });

    test('View All applies the section sort to the grid and persists it (Req 4.5)', async ({ page }) => {
        await gotoLibrary(page);

        await page.locator(`${SEL.curated} .curated-view-all[data-sort-key="top-rated"]`).click();

        await expect(page.locator(SEL.sortSelect)).toHaveValue('top-rated');
        await expectGridOrder(page, EXPECTED_ORDER['top-rated']);

        await page.goto('about:blank');
        await gotoLibrary(page);
        await expect(page.locator(SEL.sortSelect)).toHaveValue('top-rated');
    });

    test('clicking a curated card opens the detail panel (Req 4.4)', async ({ page }) => {
        await gotoLibrary(page);

        const firstCard = page.locator(`${SEL.curated} .curated-section[data-section-key="recent"] .hack-card`).first();
        await firstCard.scrollIntoViewIfNeeded();
        // Click near the top-left corner (image area) so the click cannot land on a badge,
        // which applies a filter instead of opening the panel.
        await firstCard.click({ position: { x: 12, y: 12 } });

        await expect(page.locator('#detailPanel')).toHaveClass(/\bopen\b/);
    });
});

// Inline 1x1 GIF: gives one card an image so the grid's image-preload idle
// callback (ui.js) also runs, without any network request.
const PIXEL_GIF = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

test.describe('Discovery redesign: browsers without requestIdleCallback', () => {
    test('startup still renders the grid and sorting still works (Safari/WKWebView)', async ({ page }) => {
        // Remove the API before any page script runs, as in WebKit, where a bare
        // call throws "ReferenceError: Can't find variable: requestIdleCallback".
        await page.addInitScript(() => {
            for (const name of ['requestIdleCallback', 'cancelIdleCallback']) {
                delete window[name];
                if (typeof Window !== 'undefined') delete Window.prototype[name];
            }
        });
        const hacks = SYNTHETIC_HACKS.map(h => h.id === EXPECTED_ORDER.recent[0]
            ? { ...h, meta: { ...h.meta, images: { boxArt: PIXEL_GIF } } }
            : h);
        // Registered after beforeEach, so this manifest route takes precedence.
        await page.route(
            url => url.pathname.endsWith('/manifest.json'),
            route => route.fulfill({ json: hacks, headers: { 'cache-control': 'no-store' } })
        );
        const idleErrors = [];
        page.on('pageerror', error => {
            if (/IdleCallback/.test(String(error?.message ?? error))) idleErrors.push(String(error.message));
        });

        await gotoLibrary(page);

        expect(await page.evaluate(() => typeof window.requestIdleCallback), 'API is missing for this test').toBe('undefined');
        await expectGridOrder(page, EXPECTED_ORDER.recent);
        await expect(page.locator(SEL.curated)).toBeVisible();

        await page.locator(SEL.sortSelect).selectOption('title-az');
        await expectGridOrder(page, EXPECTED_ORDER['title-az']);

        expect(idleErrors, 'no errors from a missing idle-callback API').toEqual([]);
    });
});
