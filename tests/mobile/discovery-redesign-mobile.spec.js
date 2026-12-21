// Discovery redesign mobile regression coverage for docs/library/index.html.
// Spec: .kiro/specs/discovery-ux/requirements.md (Req 3.4, 6.6, 8.1, 8.2, 8.5) and .kiro/specs/discovery-ux/design.md.
// Runs in the mobile-chrome (Pixel 5) and mobile-safari (iPhone 12) projects.
// Desktop projects also match this file, so every test skips when !isMobile.
import { test, expect } from '@playwright/test';
import { EXPECTED_ORDER } from '../fixtures/discovery-redesign-data.js';
import {
    SEL,
    isolateDiscoveryPage,
    gotoLibrary,
    curatedIds,
    expectGridOrder,
    chip
} from '../fixtures/discovery-redesign-page.js';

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
