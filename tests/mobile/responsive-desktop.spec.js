import { test, expect } from '@playwright/test';
import { expectCompactControls, expectDesktopControls, expectFullScreenPanel } from '../fixtures/mobile.js';
import { isolateDiscoveryPage, gotoLibrary } from '../fixtures/discovery-redesign-page.js';

test.use({ serviceWorkers: 'block' });

test.describe('Responsive Desktop Mobile Layout', () => {
    test.beforeEach(async ({ page }) => {
        await isolateDiscoveryPage(page);
    });

    test('desktop browser with mobile dimensions shows mobile layout', async ({ page }) => {
        await page.setViewportSize({ width: 1024, height: 768 });
        await gotoLibrary(page);
        await expectDesktopControls(page);
        await page.evaluate(() => scrollTo({ top: 300, behavior: 'instant' }));
        await page.setViewportSize({ width: 375, height: 667 });
        await expectCompactControls(page);
    });

    test('narrow desktop window triggers mobile layout', async ({ page }) => {
        await page.setViewportSize({ width: 600, height: 800 });
        await gotoLibrary(page);
        await expectCompactControls(page);
        await page.evaluate(() => scrollTo({ top: 300, behavior: 'instant' }));
        await page.setViewportSize({ width: 900, height: 800 });
        await expectDesktopControls(page);
    });

    test('detail panel adapts to narrow desktop window', async ({ page }) => {
        await page.setViewportSize({ width: 500, height: 700 });
        await gotoLibrary(page);
        await page.locator('.hack-card-title').first().click();
        await expectFullScreenPanel(page);
        await expect(page.locator('.detail-meta')).toHaveCSS('flex-direction', 'row');
    });

    test('back-to-top button positioning adapts to window size', async ({ page }) => {
        await page.setViewportSize({ width: 400, height: 600 });
        await page.goto('/');
        const back = page.locator('#backToTop');
        for (const top of [300, 480]) {
            await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), top);
            await expect.poll(() => page.evaluate(() => scrollY)).toBe(top);
            await expect(back).toBeInViewport({ ratio: 1 });
            // Home has no navigation bar. Its compact floating controls have a 12px inset.
            const width = await page.evaluate(() => document.documentElement.clientWidth);
            await expect.poll(() => back.boundingBox()).toEqual({ x: width - 12 - 44, y: 544, width: 44, height: 44 });
        }
        await back.click();
        await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
        await expect(back).toBeHidden();
    });
});
