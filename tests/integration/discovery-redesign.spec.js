// Discovery redesign regression coverage for docs/library/index.html.
// Spec: .kiro/specs/discovery-ux/requirements.md (Req 3, 4, 5, 6) and .kiro/specs/discovery-ux/design.md.
// Data: synthetic fixtures only (tests/fixtures/discovery-redesign-data.js).
// Network: external requests are blocked; the service worker is disabled.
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
    corruptPersistedSort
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
