import { test, expect } from '@playwright/test';
import { expectCompactControls, expectDesktopControls, expectFullScreenPanel } from '../fixtures/mobile.js';
import { isolateDiscoveryPage, gotoLibrary } from '../fixtures/discovery-redesign-page.js';

test.use({ serviceWorkers: 'block', viewport: { width: 375, height: 667 } });

test.describe('Mobile Integration Tests', () => {
    test.beforeEach(async ({ page }) => {
        await isolateDiscoveryPage(page);
    });

    test('mobile components work together correctly', async ({ page }) => {
        await gotoLibrary(page);
        await expectCompactControls(page);
        await page.locator('#floatingFilterBtn').click();
        await expect(page.getByRole('dialog', { name: 'Filters' })).toBeInViewport();
        await expect(page.locator('#navSidebar')).toBeInViewport();
        await expect(page.locator('#navSidebar')).toHaveAttribute('inert', '');
        await page.locator('.mobile-filter-backdrop').click({ position: { x: 12, y: 240 } });
        await expect(page.locator('#navSidebar')).not.toHaveAttribute('inert', '');
        await page.locator('.hack-card-title').first().click();
        await expectFullScreenPanel(page);
    });

    test('z-index layering is correct', async ({ page }) => {
        await gotoLibrary(page);
        await page.evaluate(() => scrollTo({ top: 300, behavior: 'instant' }));
        const back = page.locator('#backToTop');
        await expect(back).toBeInViewport();
        const box = await back.boundingBox();
        const zIndex = locator => locator.evaluate(el => Number(getComputedStyle(el).zIndex));
        const nav = await zIndex(page.locator('#navSidebar'));
        expect(await zIndex(page.locator('#floatingButtons'))).toBeGreaterThan(nav);
        await page.locator('#floatingFilterBtn').click();
        const sheet = page.locator('.mobile-filter-sheet');
        await expect(sheet).toHaveCSS('right', '0px');
        expect(await zIndex(sheet)).toBeGreaterThan(nav);
        // The modal removes floating controls from painting. Hit-test both former targets.
        await expect(back).toBeHidden();
        expect(await sheet.evaluate((el, { x, y }) => el.contains(document.elementFromPoint(x, y)), {
            x: box.x + box.width / 2, y: box.y + box.height / 2
        })).toBe(true);
        await expect(page.locator('.mobile-filter-backdrop')).toBeVisible();
        expect(await page.evaluate(() => document.elementFromPoint(12, 30).className)).toContain('mobile-filter-backdrop');
    });

    test('touch targets meet accessibility standards', async ({ page }) => {
        await gotoLibrary(page);
        const icons = page.locator('#navSidebar .nav-collapsed-icon');
        const trigger = page.locator('#floatingFilterBtn');
        await expect(icons).toHaveCount(4);
        async function expectTouchTarget(control) {
            await expect(control).toBeInViewport({ ratio: 1 });
            const box = await control.boundingBox();
            expect(box.width).toBeGreaterThanOrEqual(44);
            expect(box.height).toBeGreaterThanOrEqual(44);
        }
        await expectTouchTarget(trigger);
        for (const icon of await icons.all()) await expectTouchTarget(icon);
        await trigger.click();
        await expectTouchTarget(page.locator('.mobile-filter-close'));
    });

    test('responsive breakpoint transitions work', async ({ page }) => {
        await page.setViewportSize({ width: 1024, height: 768 });
        await gotoLibrary(page);
        await expectDesktopControls(page);
        await page.setViewportSize({ width: 375, height: 667 });
        await expectCompactControls(page);
        await page.locator('#floatingFilterBtn').click();
        await expect(page.locator('.mobile-filter-sheet #searchInput')).toBeInViewport();
    });
});
