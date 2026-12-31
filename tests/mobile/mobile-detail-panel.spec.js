import { expect } from '@playwright/test';
import { mobileTest as test, expectFullScreenPanel } from '../fixtures/mobile.js';
import { isolateDiscoveryPage, gotoLibrary } from '../fixtures/discovery-redesign-page.js';

test.use({ serviceWorkers: 'block' });

test.describe('Mobile Detail Panel', () => {
    test.beforeEach(async ({ page }) => {
        await isolateDiscoveryPage(page);
        await gotoLibrary(page);
    });

    // A locator action can scroll again after trial mode passes. Record the
    // real card activation, before the app's delegated click opens the panel.
    async function armActivationScroll(page) {
        await page.evaluate(() => {
            window.__detailActivationScroll = null;
            document.addEventListener('click', event => {
                if (event.isTrusted && event.target.closest?.('#hackGrid .hack-card-title')) {
                    window.__detailActivationScroll = window.scrollY;
                }
            }, { capture: true, once: true });
        });
    }

    async function activationScroll(page) {
        const position = await page.evaluate(() => window.__detailActivationScroll);
        expect(typeof position).toBe('number');
        expect(position).toBeGreaterThan(200);
        return position;
    }

    async function openCard(page) {
        // Use a grid card below the fold so losing the document position is observable.
        const title = page.locator('#hackGrid .hack-card-title').first();
        await title.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await title.click({ trial: true });
        await expect(title).toBeInViewport();
        expect(await page.evaluate(() => scrollY)).toBeGreaterThan(200);
        await armActivationScroll(page);
        await title.click();
        const start = await activationScroll(page);
        await expectFullScreenPanel(page);
        expect(await page.evaluate(() => scrollY)).toBe(start);
        return start;
    }

    test('should be full screen on mobile when open', async ({ page }) => {
        await openCard(page);
        await expect(page.locator('#detailTitle')).toHaveText('Cinder Quest');
    });

    test('should lock background scroll when panel is open', async ({ page }) => {
        const start = await openCard(page);
        const panel = page.locator('#detailPanel');
        await page.mouse.move(180, 300);
        await page.mouse.wheel(0, 600);
        await expect.poll(() => panel.evaluate(el => el.scrollTop + el.clientHeight)).toBe(
            await panel.evaluate(el => el.scrollHeight)
        );
        expect(await panel.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
        await page.mouse.wheel(0, 300);
        await expect(page.locator('body')).toHaveClass(/detail-panel-open/);
        await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');
        await expect(page.locator('html')).toHaveCSS('overflow-y', 'hidden');
        await expect(page.locator('#backToTop')).toBeHidden();
        expect(await page.evaluate(() => scrollY)).toBe(start);
        await page.locator('#floatingCloseBtn').click();
        await expect(page.locator('#detailPanel')).not.toBeInViewport();
        expect(await page.evaluate(() => scrollY)).toBe(start);
        await page.mouse.wheel(0, 300);
        await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(start);
    });

    test('locks at actual card activation after the user changes scroll position', async ({ page, isMobile }) => {
        const title = page.locator('#hackGrid .hack-card-title').first();
        await title.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await title.click({ trial: true });
        await expect(title).toBeInViewport();
        const earlier = await page.evaluate(() => scrollY);
        expect(earlier).toBeGreaterThan(200);

        // Intentionally scroll after the earlier actionability check, as a user
        // might before selecting a card. The old pre-click sample is obsolete.
        const delta = await title.evaluate(el => {
            const rect = el.getBoundingClientRect();
            return rect.top + rect.height / 2 > innerHeight / 2 ? 100 : -100;
        });
        await page.evaluate(delta => window.scrollBy({ top: delta, behavior: 'instant' }), delta);
        await expect.poll(() => page.evaluate(() => scrollY)).not.toBe(earlier);
        await expect(title).toBeInViewport({ ratio: 1 });
        const position = await page.evaluate(() => scrollY);
        await armActivationScroll(page);
        const box = await title.boundingBox();
        const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
        expect(await title.evaluate((el, {x, y}) => el.contains(document.elementFromPoint(x, y)), point)).toBe(true);
        // Direct input has no locator auto-scroll. Use touch on the mobile project.
        if (isMobile) await page.touchscreen.tap(point.x, point.y);
        else await page.mouse.click(point.x, point.y);

        const start = await activationScroll(page);
        expect(start).toBe(position);
        expect(start).not.toBe(earlier);
        await expectFullScreenPanel(page);
        expect(await page.evaluate(() => scrollY)).toBe(start);
        await page.locator('#floatingCloseBtn').click();
        await expect(page.locator('#detailPanel')).not.toBeInViewport();
        expect(await page.evaluate(() => scrollY)).toBe(start);
    });

    test('should have proper metadata layout on mobile', async ({ page }) => {
        await openCard(page);
        const meta = page.locator('.detail-meta');
        await expect(meta).toBeVisible();
        await expect(meta).toHaveCSS('flex-direction', 'row');
        await expect(meta).toHaveCSS('flex-wrap', 'wrap');
    });

    test('should have close button with proper touch target', async ({ page }) => {
        await openCard(page);
        const close = page.getByRole('button', { name: 'Close Detail Panel' });
        await expect(close).toBeInViewport({ ratio: 1 });
        const box = await close.boundingBox();
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
    });

    test('should close panel when close button is clicked', async ({ page }) => {
        const start = await openCard(page);
        await page.getByRole('button', { name: 'Close Detail Panel' }).click();
        await expect(page.locator('#detailPanel')).not.toHaveClass(/open/);
        await expect(page.locator('#detailOverlay')).not.toHaveClass(/active/);
        await expect(page.locator('body')).not.toHaveClass(/detail-panel-open/);
        await expect(page.locator('#floatingFilterBtn')).toBeInViewport();
        expect(await page.evaluate(() => scrollY)).toBe(start);
    });

    test('Close leaves the Links tab reachable on a compact screen without icons', async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 568 });
        await page.locator('.curated-section .hack-card-title').first().click();
        await expectFullScreenPanel(page);
        const links = page.locator('#detailPanel [data-tab="links"]');
        // Hit-test before Playwright can scroll the tab away from the floating control.
        const { x, y, width, height } = await links.boundingBox();
        expect(x).toBeGreaterThanOrEqual(0);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(x + width).toBeLessThanOrEqual(320);
        expect(y + height).toBeLessThanOrEqual(568);
        await page.mouse.click(x + width / 2, y + height / 2);
        await expect(page.locator('#linksTab')).toBeVisible();
        await expect(page.locator('#floatingCloseBtn')).toBeInViewport({ ratio: 1 });
    });

    test('scrolled panel keeps its tabs reachable in landscape', async ({ page }) => {
        await page.setViewportSize({ width: 568, height: 320 });
        await openCard(page);
        const tab = page.locator('#detailPanel [data-tab="links"]');
        await tab.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await expect(tab).toBeInViewport();
        await tab.click();
        await expect(page.locator('#linksTab')).toBeVisible();
    });

    test('rapidly reopening a different card keeps the floating Close control visible', async ({ page }) => {
        await openCard(page);
        await expect(page.locator('#floatingCloseBtn')).toHaveClass(/visible/);
        await page.clock.install();
        await page.clock.pauseAt(new Date(Date.now() + 1000));
        const panel = page.locator('#detailPanel');
        const close = page.locator('#floatingCloseBtn');
        const filter = page.locator('#floatingFilterBtn');
        await close.evaluate(el => el.click());
        await expect(panel).not.toHaveClass(/open/);
        await page.clock.runFor(40);
        const next = page.locator('#hackGrid .hack-card-title').nth(1);
        const nextTitle = await next.textContent();
        await next.evaluate(el => el.click());
        await expect(panel).toHaveClass(/open/);
        await expect(page.locator('#detailTitle')).toHaveText(nextTitle.trim());
        await page.clock.runFor(350);
        await expect(close).toHaveClass(/visible/);
        await expect(close).toBeVisible();
        await expect(filter).not.toHaveClass(/visible/);
        await expect(page.locator('html')).toHaveClass(/detail-panel-open/);
        await close.evaluate(el => el.click());
        await page.clock.runFor(350);
        await expect(close).toBeHidden();
        await expect(filter).toHaveClass(/visible/);
        await expect(page.locator('html')).not.toHaveClass(/detail-panel-open/);
        // The reverse race must not leave an invisible button with a stale visible class.
        await next.evaluate(el => el.click());
        await page.clock.runFor(40);
        await close.evaluate(el => el.click());
        await page.clock.runFor(350);
        await expect(close).toBeHidden();
        await expect(close).not.toHaveClass(/visible/);
        await expect(filter).toHaveClass(/visible/);
        await expect(page.locator('html')).not.toHaveClass(/detail-panel-open/);
    });

    test('resizing an open panel unlocks desktop scrolling and relocks on return', async ({ page }) => {
        await openCard(page);
        await page.setViewportSize({ width: 900, height: 667 });
        const close = page.locator('#floatingCloseBtn');
        await expect(close).toBeInViewport();
        const y = await page.evaluate(() => scrollY);
        await page.mouse.move(140, 300);
        await page.mouse.wheel(0, 200);
        await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(y);
        await page.setViewportSize({ width: 375, height: 667 });
        await expectFullScreenPanel(page);
        await expect(page.locator('html')).toHaveCSS('overflow-y', 'hidden');
        await close.click();
        await expect(page.locator('#floatingFilterBtn')).toBeInViewport();
    });
});
