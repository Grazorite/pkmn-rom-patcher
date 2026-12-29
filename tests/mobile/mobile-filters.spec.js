import { isolateDiscoveryPage, gotoLibrary } from '../fixtures/discovery-redesign-page.js';
import { expect } from '@playwright/test';
import { mobileTest as test, waitForMobileElement, waitForResponsiveLayout } from '../fixtures/mobile.js';

test.describe('Mobile Filters', () => {
    test.beforeEach(async ({ page }) => {
        // Mobile viewport already set by fixture
    });

    test('should show filter trigger button on library page', async ({ page }) => {
        await page.goto('/library/');
        await waitForResponsiveLayout(page);
        
        await waitForMobileElement(page, '#floatingFilterBtn');
        const filterTrigger = page.locator('#floatingFilterBtn');
        await expect(filterTrigger).toBeVisible();
        
        // Check positioning
        const triggerBox = await filterTrigger.boundingBox();
        expect(triggerBox.width).toBeGreaterThan(0);
        expect(triggerBox.height).toBeGreaterThan(0);
    });

    test('should hide desktop sidebar on mobile', async ({ page }) => {
        await page.goto('/library/');
        
        const sidebar = page.locator('.sidebar');
        await expect(sidebar).toBeHidden();
    });

    test('should open filter sheet when trigger is clicked', async ({ page }) => {
        await isolateDiscoveryPage(page);
        await gotoLibrary(page);
        const filterTrigger = page.locator('#floatingFilterBtn');
        const filterSheet = page.locator('.mobile-filter-sheet');
        const backdrop = page.locator('.mobile-filter-backdrop');
        
        await page.evaluate(() => window.scrollTo({ top: 846, behavior: 'instant' }));
        expect(await page.evaluate(() => scrollY)).toBe(846);
        await filterTrigger.click();
        
        await expect(filterSheet).toHaveClass(/open/);
        await expect(backdrop).toHaveClass(/open/);
        
        await expect(filterSheet).toHaveCSS('right', '0px');
        await page.mouse.move(12, 320);
        await page.mouse.wheel(0, 300);
        await page.waitForTimeout(350); // Wheel input is processed asynchronously.
        expect(await page.evaluate(() => scrollY)).toBe(846);
        await page.mouse.move(240, 320);
        await page.mouse.wheel(0, 300);
        const content = page.locator('.mobile-filter-content');
        await expect.poll(() => content.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
        expect(await page.evaluate(() => scrollY)).toBe(846);
        await page.locator('.mobile-filter-close').click();
        expect(await page.evaluate(() => scrollY)).toBe(846);
        await page.mouse.move(12, 320);
        await page.mouse.wheel(0, 300);
        await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(846);
    });

    test('should close filter sheet when backdrop is clicked', async ({ page }) => {
        await page.goto('/library/');
        await page.waitForTimeout(1000);
        
        const filterTrigger = page.locator('#floatingFilterBtn');
        const filterSheet = page.locator('.mobile-filter-sheet');
        const backdrop = page.locator('.mobile-filter-backdrop');
        
        await filterTrigger.click();
        await backdrop.click({ position: { x: 12, y: 240 } });
        
        await expect(filterSheet).not.toHaveClass(/open/);
        await expect(backdrop).not.toHaveClass(/open/);
    });

    test('should close filter sheet when close button is clicked', async ({ page }) => {
        await page.goto('/library/');
        await page.waitForTimeout(1000);
        
        const filterTrigger = page.locator('#floatingFilterBtn');
        const filterSheet = page.locator('.mobile-filter-sheet');
        const closeBtn = page.locator('.mobile-filter-close');
        
        await filterTrigger.click();
        await closeBtn.click();
        
        await expect(filterSheet).not.toHaveClass(/open/, { timeout: 5000 });
    });
});