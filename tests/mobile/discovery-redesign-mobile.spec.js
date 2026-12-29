// Discovery redesign mobile regression coverage for docs/library/index.html.
// Spec: .kiro/specs/discovery-ux/requirements.md (Req 3.4, 6.6, 8.1, 8.2, 8.5) and .kiro/specs/discovery-ux/design.md.
// Runs in the mobile-chrome (Pixel 5) and mobile-safari (iPhone 12) projects.
// Desktop projects also match this file, so every test skips when !isMobile.
import { test, expect } from '@playwright/test';
import { EXPECTED_ORDER, EXPECTED_RESULTS, SEARCH_TERM, SYSTEM_BY_ID } from '../fixtures/discovery-redesign-data.js';
import {
    SEL,
    isolateDiscoveryPage,
    gotoLibrary,
    waitForLibrary,
    curatedIds,
    expectGridExactly,
    expectGridOrder,
    chip,
    installAwayPage,
    gotoAway,
    historyBack,
    historyForward,
    AWAY_URL,
    LIBRARY_URL
} from '../fixtures/discovery-redesign-page.js';

// GBC chip, sorted A-Z: syn-bravo, syn-echo, syn-india.
const GBC_TITLE_AZ = EXPECTED_ORDER['title-az'].filter(id => SYSTEM_BY_ID[id] === 'GBC');

test.use({ serviceWorkers: 'block' });

test.beforeEach(async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Mobile projects only (mobile-chrome, mobile-safari)');
    await isolateDiscoveryPage(page);
});

async function expectWithinViewportWidth(page, locator, label) {
    const box = await locator.boundingBox();
    const viewport = page.viewportSize();
    expect(box, `${label} has a layout box`).not.toBeNull();
    expect(box.x, `${label} starts inside the viewport`).toBeGreaterThanOrEqual(-1);
    expect(box.x + box.width, `${label} ends inside the viewport`).toBeLessThanOrEqual(viewport.width + 1);
}

test.describe('Discovery redesign on mobile', () => {
    test('sidebar filters are replaced by the mobile filter entry point (Req 6.6)', async ({ page }) => {
        await gotoLibrary(page);

        await expect(page.locator('.sidebar')).toBeHidden();
        await expect(page.locator('#floatingFilterBtn')).toBeVisible();
    });

    test('the filter sheet keeps one working search and checkbox set across reopen and resize', async ({ page }) => {
        await gotoLibrary(page);
        const trigger = page.locator('#floatingFilterBtn');
        const sheet = page.locator('.mobile-filter-sheet');
        const search = sheet.locator(SEL.searchInput);
        const gba = sheet.locator('#system-GBA');

        await page.locator(SEL.sortSelect).scrollIntoViewIfNeeded();
        await expect(trigger).toBeInViewport();
        await expect(page.locator('#navSidebar .nav-collapsed-icon.active')).toBeInViewport();
        await trigger.tap();
        await expect(search).toBeInViewport();
        await expect(page.locator(SEL.searchInput)).toHaveCount(1);
        await search.fill(SEARCH_TERM);
        await expectGridExactly(page, EXPECTED_RESULTS.quest);

        await sheet.locator('.filter-group').filter({ has: page.locator('#systemFilters') }).locator('h4').tap();
        await sheet.locator('label[for="system-GBA"]').tap();
        await expect(gba).toBeChecked();
        await expectGridExactly(page, EXPECTED_RESULTS.questGba);
        await sheet.locator('.mobile-filter-close').tap();
        await expect(sheet).not.toHaveClass(/\bopen\b/);
        await expect(chip(page, 'system', 'GBA')).toHaveClass(/\bactive\b/);

        await trigger.tap();
        await expect(search).toHaveValue(SEARCH_TERM);
        await expect(gba).toBeChecked();
        await page.setViewportSize({ width: 1024, height: 768 });
        await expect(sheet).not.toHaveClass(/\bopen\b/);
        await expect(page.locator('.sidebar #searchInput')).toHaveValue(SEARCH_TERM);
        await expect(page.locator('.sidebar #system-GBA')).toBeChecked();
        await expectGridExactly(page, EXPECTED_RESULTS.questGba);
    });

    test('mobile nav exposes the library link', async ({ page }) => {
        await gotoLibrary(page);

        const libraryLink = page.locator('#navSidebar a.nav-collapsed-icon[href="../library/"]');
        await expect(libraryLink).toBeVisible();
        await expect(libraryLink).toBeInViewport();
        await expect(libraryLink).toHaveClass(/\bactive\b/);
    });

    test('sort control is a native dropdown that fits the screen and reorders the grid (Req 8.5, 5.3)', async ({ page }) => {
        await gotoLibrary(page);

        const select = page.locator(SEL.sortSelect);
        expect(await select.evaluate(el => el.tagName)).toBe('SELECT');
        await select.scrollIntoViewIfNeeded();
        await expect(select).toBeVisible();
        await expectWithinViewportWidth(page, select, 'sort select');

        await select.selectOption('title-az');
        await expectGridOrder(page, EXPECTED_ORDER['title-az']);
    });

    test('filter bar stays on one horizontally scrollable row (Req 3.4, 8.2)', async ({ page }) => {
        await gotoLibrary(page);

        const bar = page.locator(SEL.filterBar);
        const chips = page.locator(`${SEL.filterBar} .filter-bar-chips .tag-chip`);
        await expect(chips.first()).toBeAttached();
        expect(await chips.count()).toBeGreaterThan(1);

        const chipTops = await chips.evaluateAll(els => els.map(el => el.offsetTop));
        expect(new Set(chipTops).size, 'all chips share one row').toBe(1);

        const overflowX = await page.evaluate(() => {
            const bar = document.getElementById('filterBar');
            const inner = bar?.querySelector('.filter-bar-chips');
            return [bar, inner].filter(Boolean).map(el => getComputedStyle(el).overflowX);
        });
        expect(overflowX.some(v => v === 'auto' || v === 'scroll'), `overflow-x values: ${overflowX.join(', ')}`).toBe(true);

        await expectWithinViewportWidth(page, bar, 'filter bar');
    });

    test('curated rows scroll horizontally with snap and stay inside the screen (Req 4.3, 8.1)', async ({ page }) => {
        await gotoLibrary(page);

        const scroller = page.locator(`${SEL.curated} .curated-section[data-section-key="recent"] .curated-scroll`);
        await expect(scroller).toBeVisible();

        const style = await scroller.evaluate(el => {
            const cs = getComputedStyle(el);
            return {
                overflowX: cs.overflowX,
                snap: cs.scrollSnapType || cs.webkitScrollSnapType || '',
                scrollable: el.scrollWidth > el.clientWidth
            };
        });
        expect(['auto', 'scroll']).toContain(style.overflowX);
        expect(style.snap).toMatch(/\bx\b/);
        expect(style.scrollable, 'eight cards overflow a phone-width row').toBe(true);

        await expectWithinViewportWidth(page, scroller, 'curated row');
        expect((await curatedIds(page, 'recent')).length).toBeLessThanOrEqual(8);
    });

    test('tapping a chip filters the grid and hides curated rows', async ({ page }) => {
        await gotoLibrary(page);

        const gbc = chip(page, 'system', 'GBC');
        await gbc.scrollIntoViewIfNeeded();
        await gbc.click();

        await expect(page.locator(SEL.curated)).toBeHidden();
        await expectGridOrder(page, ['syn-echo', 'syn-india', 'syn-bravo'], 3);
        await expect(gbc).toHaveClass(/\bactive\b/);
    });
});

async function applyGbcTitleAz(page) {
    const gbc = chip(page, 'system', 'GBC');
    await gbc.scrollIntoViewIfNeeded();
    await gbc.click();
    await expectGridOrder(page, ['syn-echo', 'syn-india', 'syn-bravo'], 3);

    const select = page.locator(SEL.sortSelect);
    await select.scrollIntoViewIfNeeded();
    await select.selectOption('title-az');
    await expectGridExactly(page, GBC_TITLE_AZ);
}

async function expectGbcTitleAz(page) {
    await waitForLibrary(page);
    await expect(page.locator(SEL.sortSelect)).toHaveValue('title-az');
    await expect(chip(page, 'system', 'GBC')).toHaveClass(/\bactive\b/);
    await expect(page.locator(SEL.curated)).toBeHidden();
    await expect(page.locator('#floatingFilterBtn')).toBeVisible();
    await expectGridExactly(page, GBC_TITLE_AZ);
}

test.describe('Discovery redesign on mobile: browser history', () => {
    test.beforeEach(async ({ page }) => {
        await installAwayPage(page);
    });

    test('Back restores the sheet controls and reload clears them', async ({ page }) => {
        await gotoLibrary(page);
        const trigger = page.locator('#floatingFilterBtn');
        const sheet = page.locator('.mobile-filter-sheet');
        const search = sheet.locator(SEL.searchInput);
        const gba = sheet.locator('#system-GBA');
        const close = sheet.locator('.mobile-filter-close');

        await chip(page, 'system', 'GBA').tap();
        await trigger.tap();
        await expect(gba).toBeChecked();
        await search.fill(SEARCH_TERM);
        await expectGridExactly(page, EXPECTED_RESULTS.questGba);
        await close.tap();
        await gotoAway(page);

        await historyBack(page, LIBRARY_URL);
        await expectGridExactly(page, EXPECTED_RESULTS.questGba);
        await trigger.tap();
        await expect(search).toHaveValue(SEARCH_TERM);
        await expect(gba).toBeChecked();
        await close.tap();

        await page.reload();
        await expectGridExactly(page, EXPECTED_ORDER.recent);
        await trigger.tap();
        await expect(search).toHaveValue('');
        await expect(gba).not.toBeChecked();
    });

    test('Back and Forward keep the chip filter, sort and exact results', async ({ page }) => {
        // History: [away, library, away].
        await gotoAway(page);
        await gotoLibrary(page);
        await applyGbcTitleAz(page);
        await gotoAway(page);

        await historyBack(page, LIBRARY_URL);
        await expectGbcTitleAz(page);

        await historyBack(page, AWAY_URL);
        await historyForward(page, LIBRARY_URL);
        await expectGbcTitleAz(page);
    });

    // The established refresh rule covers sort and search, so no chip is applied here.
    test('refresh after returning resets the sort', async ({ page }) => {
        await gotoAway(page);
        await gotoLibrary(page);
        const select = page.locator(SEL.sortSelect);
        await select.scrollIntoViewIfNeeded();
        await select.selectOption('title-az');
        await expectGridOrder(page, EXPECTED_ORDER['title-az']);
        await gotoAway(page);

        await historyBack(page, LIBRARY_URL);
        await waitForLibrary(page);
        await expect(page.locator(SEL.sortSelect)).toHaveValue('title-az');
        await expectGridOrder(page, EXPECTED_ORDER['title-az']);

        await page.reload();
        await waitForLibrary(page);
        await expect(page.locator(SEL.sortSelect)).toHaveValue('recent');
        await expect(page.locator(SEL.curated)).toBeVisible();
        await expectGridOrder(page, EXPECTED_ORDER.recent);
    });
});
