import { test, expect } from '@playwright/test';
import { isolateDiscoveryPage } from '../fixtures/discovery-redesign-page.js';

test.use({ serviceWorkers: 'block' });

async function expectNavigationClearance(page) {
    const nav = page.locator('#navSidebar');
    await expect(nav).toBeInViewport();
    await expect(nav).toHaveCSS('height', '60px');
    // viewport-navigation.css reserves the bar plus a 24px content gap.
    await expect(page.locator('.app-container')).toHaveCSS('padding-top', '84px');
    const bar = await nav.boundingBox();
    const content = await page.locator('.app-container > :first-child').boundingBox();
    expect(content.y).toBeGreaterThanOrEqual(bar.y + bar.height + 24);
}

test.describe('Viewport Navigation', () => {
    test.beforeEach(async ({ page }) => {
        await isolateDiscoveryPage(page);
        await page.setViewportSize({ width: 375, height: 667 }); // iPhone SE
    });

    test('should show viewport navigation bar on narrow screens', async ({ page }) => {
        await page.goto('/library/');
        
        const navSidebar = page.locator('.nav-sidebar');
        await expect(navSidebar).toBeVisible();
        
        // Check positioning and height
        const navBox = await navSidebar.boundingBox();
        expect(navBox.y).toBe(0); // Should be at top
        expect(navBox.height).toBe(60); // Should be 60px height
        expect(navBox.width).toBe(375); // Should be full width
    });

    test('should apply proper padding to app container', async ({ page }) => {
        await page.goto('/library/');
        
        await expectNavigationClearance(page);
    });

    test('should have proper touch targets for navigation icons', async ({ page }) => {
        await page.goto('/library/');
        
        const navIcons = page.locator('.nav-collapsed-icon');
        await expect(navIcons).toHaveCount(4);
        const count = await navIcons.count();
        
        for (let i = 0; i < count; i++) {
            const icon = navIcons.nth(i);
            const box = await icon.boundingBox();
            
            // Touch targets should be at least 44px
            expect(box.width).toBeGreaterThanOrEqual(44);
            expect(box.height).toBeGreaterThanOrEqual(44);
        }
    });

    test('should work across all pages', async ({ page }) => {
        const pages = ['/library/', '/patcher/'];
        
        for (const pagePath of pages) {
            await page.goto(pagePath);
            
            await expectNavigationClearance(page);
        }
    });
});
