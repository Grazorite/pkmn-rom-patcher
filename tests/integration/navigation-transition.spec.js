import { test, expect } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

const overlay = '.page-loading-overlay';
const destination = 'Synthetic same-origin destination';

test.beforeEach(async ({ page, context }) => {
    // Applies also to popups; no network access outside the synthetic local fixture.
    await context.route(url => !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname), async route => {
        if (/lucide/i.test(route.request().url())) {
            await route.fulfill({ contentType: 'application/javascript', body: 'window.lucide = {createIcons(){}, icons:{}};' });
        } else {
            await route.abort('blockedbyclient');
        }
    });
    // A popup lands on this harmless local page, not any real patch or catalogue.
    await context.route('**/library/', route => route.fulfill({
        contentType: 'text/html', headers:{'cache-control':'no-store'}, body: '<!doctype html><h1>' + destination + '</h1>'
    }));
    await page.goto('/');
    await expect(page.getByRole('heading', {name:'Universal ROM Management'})).toBeVisible();
    await expect(page.locator('.page-transition-container')).toHaveClass(/loaded/);
    await expect(page.locator(overlay)).toHaveCount(0);
    // Wait until the initial reveal's loading cleanup and entrance transition finish.
    await page.evaluate(async () => {
        const container = document.querySelector('.page-transition-container');
        await Promise.all(container.getAnimations().map(animation => animation.finished.catch(() => {})));
        window.fixtureOverlayEverShown = false;
        const record = () => {
            if (document.querySelector('.page-loading-overlay:not(.hidden)')) window.fixtureOverlayEverShown = true;
        };
        new MutationObserver(record).observe(document.body, {childList:true,subtree:true,attributes:true,attributeFilter:['class']});
    });
});

async function assertOriginalUsable(page, neverShown = true) {
    // Let deferred navigation feedback settle before checking absence.
    await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 0)));
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator(overlay)).toHaveCount(0, {timeout:1200});
    if (neverShown) expect(await page.evaluate(() => window.fixtureOverlayEverShown)).toBe(false);
    await expect(page.getByRole('heading',{name:'Universal ROM Management'})).toBeVisible();
}

async function checkPopup(page, action) {
    const created = page.waitForEvent('popup');
    await action();
    const popup = await created;
    try {
        await expect(popup.getByRole('heading',{name:destination})).toBeVisible();
        await assertOriginalUsable(page);
    } finally {
        await popup.close();
    }
}

async function nativeMouseAction(page, action) {
    const original = page.context().pages();
    await page.evaluate(() => {
        window.fixtureLinkInput = null;
        const remember = event => {
            if (event.target.closest?.('.cta-secondary')) {
                window.fixtureLinkInput = { trusted: event.isTrusted, type: event.type, button: event.button,
                    modified: event.ctrlKey || event.metaKey };
            }
        };
        document.addEventListener('click', remember, true);
        document.addEventListener('auxclick', remember, true);
    });
    try {
        await action();
        return await page.evaluate(() => window.fixtureLinkInput);
    } finally {
        // Headless Chromium does not emit popup for every native modifier or
        // auxiliary click. The actual trusted event and origin still matter.
        for (const other of page.context().pages().filter(candidate => !original.includes(candidate))) {
            await other.close();
        }
    }
}

test('modified native mouse action does not obscure the original home', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Desktop modified mouse action');
    const link = page.getByRole('link', {name:'ROM Library'});
    const event = await nativeMouseAction(page, () => link.click({modifiers:['ControlOrMeta']}));
    expect(event).toEqual({trusted:true,type:'click',button:0,modified:true});
    await assertOriginalUsable(page);
});

test('native middle mouse action does not obscure the original home', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Desktop middle mouse action');
    const event = await nativeMouseAction(page, () => page.getByRole('link',{name:'ROM Library'}).click({button:'middle'}));
    expect(event).toEqual({trusted:true,type:'auxclick',button:1,modified:false});
    await assertOriginalUsable(page);
});

test('keyboard activation of a new-tab link preserves the original page', async ({ page }) => {
    // Real home link, with a fixture attribute representing a native new-tab target.
    const link = page.getByRole('link', {name:'ROM Library'});
    await link.evaluate(el => el.setAttribute('target','_blank'));
    await link.focus();
    await checkPopup(page, () => link.press('Enter'));
});

test('cancelled same-origin link keeps the existing page visible', async ({ page }) => {
    const link = page.getByRole('link', {name:'ROM Library'});
    await link.evaluate(el => el.addEventListener('click', event => event.preventDefault(), {once:true}));
    await link.click();
    await assertOriginalUsable(page);
});

test('same-document fragment link scrolls normally without a loading overlay', async ({ page }) => {
    const link = page.getByRole('link', {name:'ROM Library'});
    await page.evaluate(() => {
        const target = document.createElement('h2');
        target.id = 'synthetic-fragment';
        target.textContent = 'Synthetic fragment';
        target.style.marginTop = '200vh';
        document.body.appendChild(target);
        document.querySelector('.cta-secondary').setAttribute('href', '#synthetic-fragment');
    });
    await link.click();
    await expect(page).toHaveURL(/#synthetic-fragment$/);
    await expect(page.getByRole('heading',{name:'Synthetic fragment'})).toBeInViewport();
    await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 0)));
    await expect(page.locator(overlay)).toHaveCount(0,{timeout:1200});
    expect(await page.evaluate(() => window.fixtureOverlayEverShown)).toBe(false);
});

async function checkNormalNavigation(page, activate) {
    let release, started;
    const gate = new Promise(resolve => { release = resolve; });
    const requested = new Promise(resolve => { started = resolve; });
    await page.route('**/library/', async route => {
        if (route.request().isNavigationRequest()) {
            started();
            await gate;
        }
        await route.fulfill({
            contentType:'text/html', body:'<!doctype html><h1>' + destination + '</h1>'
        });
    });
    const link = page.getByRole('link',{name:'ROM Library'});
    let loadingShown = false;
    await page.exposeFunction('fixtureLoadingShown', () => { loadingShown = true; });
    await page.evaluate(() => {
        const observer = new MutationObserver(() => {
            const spinner = document.querySelector('.page-loading-overlay:not(.hidden)');
            if (spinner) {
                observer.disconnect();
                window.fixtureLoadingShown();
            }
        });
        observer.observe(document.body, {childList:true,subtree:true,attributes:true});
    });
    const click = activate(link);
    try {
        await requested;
        // The browser can block normal locator queries once navigation is pending.
        // Observe the actual source-page DOM before the held response commits.
        await expect.poll(() => loadingShown).toBe(true);
    } finally {
        release();
    }
    await click;
    await expect(page.getByRole('heading',{name:destination})).toBeVisible();
}

test('ordinary same-tab navigation still displays loading feedback while response is pending', async ({ page, isMobile }) => {
    await checkNormalNavigation(page, link => isMobile ? link.tap({noWaitAfter:true}) : link.click({noWaitAfter:true}));
});

test('ordinary keyboard Enter keeps same-tab loading feedback', async ({page}) => {
    await checkNormalNavigation(page, link => link.press('Enter'));
});

test('top-level native _top link still shows same-tab feedback', async ({page}) => {
    await page.getByRole('link',{name:'ROM Library'}).evaluate(el => el.target='_top');
    await checkNormalNavigation(page, link => link.click({noWaitAfter:true}));
});

test('native explicit empty target follows a default new-tab base without obscuring original', async ({page}) => {
    await page.evaluate(() => {
        const base=document.createElement('base'); base.target='_blank'; document.head.appendChild(base);
        document.querySelector('.cta-secondary').setAttribute('target','');
    });
    await checkPopup(page, () => page.getByRole('link',{name:'ROM Library'}).click());
});

test('a later document click cancellation cannot strand the overlay', async ({ page }) => {
    await page.evaluate(() => {
        document.addEventListener('click', event => {
            if (event.target.closest('.cta-secondary')) event.preventDefault();
        }, {once:true});
    });
    await page.getByRole('link',{name:'ROM Library'}).click();
    await assertOriginalUsable(page);
});

test('native local download does not obscure the original page', async ({ page, context }) => {
    await context.route('**/synthetic-note.txt', route => route.fulfill({
        contentType:'text/plain', headers:{'cache-control':'no-store'}, body:'Invented text only'
    }));
    const link = page.getByRole('link',{name:'ROM Library'});
    await link.evaluate(el => {el.href='synthetic-note.txt'; el.setAttribute('download','synthetic-note.txt');});
    const pending = page.waitForEvent('download');
    await link.click();
    const download = await pending;
    expect(download.suggestedFilename()).toBe('synthetic-note.txt');
    await assertOriginalUsable(page);
});


test('native default new-tab base target preserves the original page', async ({page}) => {
    await page.evaluate(() => {const base=document.createElement('base'); base.target='_blank'; document.head.appendChild(base);});
    const link=page.getByRole('link',{name:'ROM Library'});
    await checkPopup(page,()=>link.click());
});

test('a later document listener removing href cannot strand the overlay', async ({page}) => {
    await page.evaluate(() => {
        document.addEventListener('click', event => event.target.closest('.cta-secondary')?.removeAttribute('href'), {once:true});
    });
    await page.getByRole('link',{name:'ROM Library'}).click();
    await assertOriginalUsable(page);
});

test('hover prefetch keeps exact same-origin links but rejects an origin-prefix lookalike', async ({page,isMobile}) => {
    test.skip(isMobile,'Desktop hover action');
    const valid=page.getByRole('link',{name:'ROM Library'});
    await valid.hover();
    const validURL=await valid.evaluate(el=>el.href);
    await expect(page.locator('link[rel="prefetch"][href="'+validURL+'"]')).toHaveCount(1);
    const lookalike=page.getByRole('link',{name:'Submit Patch'});
    const href=await lookalike.evaluate(el=>{el.href=location.origin+'@example.invalid/fixture'; return el.href;});
    await lookalike.hover();
    await expect(page.locator('link[rel="prefetch"][href="'+href+'"]')).toHaveCount(0);
});


test('history restoration clears the departure spinner when BFCache is available', async ({page}) => {
    await page.evaluate(() => {
        window.fixtureRestored = null;
        window.fixtureDepartureOverlay = false;
        window.addEventListener('pagehide', () => {
            window.fixtureDepartureOverlay = !!document.querySelector('.page-loading-overlay:not(.hidden)');
        });
        window.addEventListener('pageshow', event => { window.fixtureRestored = event.persisted; });
    });
    await page.addInitScript(() => {
        window.fixtureRestored = null;
        window.addEventListener('pageshow', event => { window.fixtureRestored = event.persisted; });
    });
    await page.route('**/library/', async route => {
        if (route.request().isNavigationRequest()) await new Promise(resolve => setTimeout(resolve,500));
        await route.fulfill({contentType:'text/html', headers:{'cache-control':'no-store'}, body:'<!doctype html><h1>'+destination+'</h1>'});
    });
    await page.getByRole('link',{name:'ROM Library'}).click();
    await expect(page.getByRole('heading',{name:destination})).toBeVisible();
    await page.goBack({waitUntil:'commit'});
    await expect(page.getByRole('heading',{name:'Universal ROM Management'})).toBeVisible();
    await page.waitForFunction(() => window.fixtureRestored !== null);
    const persisted = await page.evaluate(() => window.fixtureRestored);
    test.skip(!persisted,'Browser did not restore the document from BFCache');
    expect(await page.evaluate(() => window.fixtureDepartureOverlay)).toBe(true);
    await assertOriginalUsable(page, false);
});

test('persisted pageshow immediately clears the restored departure spinner', async ({page}) => {
    await page.evaluate(() => {
        window.PageTransitions.showLoading();
        window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
        window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
    });
    await assertOriginalUsable(page, false);
});
