import { test, expect } from '@playwright/test';
import { isolateDiscoveryPage, waitForLibrary, SEL } from '../fixtures/discovery-redesign-page.js';
import { SYNTHETIC_HACKS } from '../fixtures/discovery-redesign-data.js';

test.use({ serviceWorkers: 'block' });

test('failed manifest preserves actionable Retry and reload recovers', async ({ page }) => {
    await isolateDiscoveryPage(page);
    let unavailable = true;
    await page.route('**/manifest.json', route => unavailable
        ? route.fulfill({ status: 503 }) : route.fulfill({ json: SYNTHETIC_HACKS }));
    await page.goto('/library/');
    await expect(page.locator('#hackGrid .error-state')).toBeVisible({ timeout: 10000 });
    // Wait beyond the 1000 ms idle timeout and 100 ms CDN settlement.
    await page.waitForTimeout(1400);
    await expect(page.locator('#hackGrid .error-state')).toBeVisible();
    await expect(page.locator('#hackGrid .no-results')).toHaveCount(0);
    // The floating button's global double-click action bypasses app listeners.
    await page.locator('#floatingFilterBtn').dblclick();
    await expect(page.locator('#hackGrid .error-state')).toBeVisible();
    await expect(page.locator('#hackGrid .no-results')).toHaveCount(0);
    unavailable = false;
    await page.getByRole('button', { name: 'Retry' }).click();
    await waitForLibrary(page);
    await expect(page.locator(SEL.gridCards)).toHaveCount(SYNTHETIC_HACKS.length);
});

test('a non-array manifest is a load failure, not an empty catalogue', async ({ page }) => {
    await isolateDiscoveryPage(page);
    await page.route('**/manifest.json', route => route.fulfill({json: {error: 'temporary'}}));
    await page.goto('/library/');
    await expect(page.locator('#hackGrid .error-state')).toBeVisible({timeout: 10000});
    await expect(page.locator('#hackGrid .no-results')).toHaveCount(0);
});

test('valid empty catalogue is not a failed load', async ({ page }) => {
    await isolateDiscoveryPage(page, []);
    await page.goto('/library/');
    await expect(page.locator('#hackGrid .no-results')).toBeVisible();
    await expect(page.locator('#hackGrid .error-state')).toHaveCount(0);
});


test('global filter clear waits for catalogue readiness and works after load', async ({ page, isMobile }) => {
    await isolateDiscoveryPage(page);
    let release, started;
    const held = new Promise(resolve => { release = resolve; });
    const requested = new Promise(resolve => { started = resolve; });
    await page.route('**/manifest.json', async route => {
        started();
        await held;
        await route.fulfill({ json: SYNTHETIC_HACKS });
    });
    await page.goto('/library/', { waitUntil: 'domcontentloaded' });
    await requested;
    try {
        await expect(page.locator('#hackGrid .skeleton').first()).toBeVisible();
        await page.locator('#floatingFilterBtn').dblclick();
        await expect(page.locator('#hackGrid .skeleton').first()).toBeVisible();
        await expect(page.locator('#hackGrid .no-results')).toHaveCount(0);
    } finally {
        release();
    }
    await waitForLibrary(page);
    // The fixture fits within the grid's first page.
    if (isMobile) {
        await page.locator('#floatingFilterBtn').click();
        await expect(page.getByRole('dialog', { name: 'Filters' })).toBeInViewport();
    }
    await page.locator(SEL.searchInput).fill('Quest');
    await expect(page.locator(SEL.gridCards)).toHaveCount(4);
    if (isMobile) {
        await page.getByRole('button', { name: 'Close filters' }).click();
        await expect(page.getByRole('dialog', { name: 'Filters' })).not.toBeInViewport();
    }
    await page.locator('#floatingFilterBtn').dblclick();
    await expect(page.locator(SEL.searchInput)).toHaveValue('');
    await expect(page.locator(SEL.gridCards)).toHaveCount(SYNTHETIC_HACKS.length);
});
