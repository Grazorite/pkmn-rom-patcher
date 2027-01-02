import {test,expect} from '@playwright/test';
import {isolateDiscoveryPage,gotoLibrary,installAwayPage,gotoAway,historyBack,LIBRARY_URL} from '../fixtures/discovery-redesign-page.js';
test.use({serviceWorkers:'block'});

const panelSelector='#detailPanel';
const titleSelector='#hackGrid .hack-card-title';
const closeSelector='#floatingCloseBtn';

test.beforeEach(async({page})=>{
 await isolateDiscoveryPage(page);
 await gotoLibrary(page);
});

async function openByKeyboard(page, input='Enter', title=page.locator(titleSelector).first()){
 await title.focus();
 await expect(title).toBeFocused();
 await page.keyboard.press(input);
 await expect(page.locator(panelSelector)).toHaveClass(/open/);
 return title;
}

async function expectInside(page){
 await expect.poll(()=>page.evaluate(()=>!!document.activeElement.closest('#detailPanel')||document.activeElement.id==='floatingCloseBtn'),{timeout:1200}).toBe(true);
}

test('closed detail controls cannot receive Tab or programmatic focus',async({page})=>{
 const panel=page.locator(panelSelector);
 const last=page.locator('#hackGrid .hack-card').last().locator('.badge-difficulty');
 await last.focus();
 await expect(last).toBeFocused();
 await page.keyboard.press('Tab');
 const state=await page.evaluate(()=>({active:document.activeElement.id||document.activeElement.className, inPanel:!!document.activeElement.closest('#detailPanel'), rect:document.activeElement.getBoundingClientRect().toJSON(), viewport:[innerWidth,innerHeight]}));
 console.log('CLOSED_FOCUS',JSON.stringify(state));
 expect(state.inPanel).toBe(false);
 await expect(panel.locator('.detail-content')).toHaveAttribute('inert','');
 await expect(panel).toHaveAttribute('aria-hidden','true');
 await panel.locator('[data-tab="info"]').focus();
 expect(await page.evaluate(()=>!!document.activeElement.closest('#detailPanel'))).toBe(false);
});

for(const input of ['Enter','Space']){
 test('keyboard '+input+' opens detail, moves focus inside, Escape restores opener and reopen works',async({page})=>{
   const title=await openByKeyboard(page,input);
   await expectInside(page);
   await expect(page.locator('#detailTitle')).toHaveCSS('outline-style','solid');
   await expect(page.locator('#detailTitle')).toHaveCSS('outline-width','2px');
   await page.keyboard.press('Escape');
   await expect(page.locator(panelSelector)).not.toHaveClass(/open/,{timeout:1200});
   await expect(title).toBeFocused();
   await page.keyboard.press(input);
   await expect(page.locator(panelSelector)).toHaveClass(/open/);
   await expectInside(page);
 });
}

test('keyboard activation of floating Close returns to originating card control',async({page})=>{
 const title=await openByKeyboard(page);
 const close=page.locator(closeSelector);
 await expect(close).toHaveClass(/visible/);
 await close.focus();
 await expect(close).toBeFocused();
 await page.keyboard.press('Enter');
 await expect(page.locator(panelSelector)).not.toHaveClass(/open/);
 await expect(title).toBeFocused({timeout:1200});
});

test('compact detail keyboard path does not expose fully obscured background controls',async({page,isMobile,browserName})=>{
 test.skip(!isMobile,'Full-screen compact keyboard boundary');
 const title=await openByKeyboard(page);
 await expectInside(page);
 const dialog=page.getByRole('dialog',{name:'Cinder Quest'});
 await expect(dialog).toHaveAttribute('aria-modal','true');
 await expect(dialog).toHaveAttribute('aria-owns','floatingCloseBtn');
 const close=page.locator(closeSelector);
 await expect(close).toHaveClass(/visible/);
 if(browserName==='chromium') expect(await dialog.ariaSnapshot()).toContain('button "Close Detail Panel"');
 await close.focus();
 await page.keyboard.press('Tab');
 await expectInside(page);
 await page.keyboard.press('Shift+Tab');
 await expectInside(page);
 // Direct focus on an obscured background control is also refused.
 await page.locator('#sortSelect').focus();
 await expectInside(page);
 await page.keyboard.press('Escape');
 await expect(title).toBeFocused({timeout:1200});
});

test('Escape returns to replacement card after a library rerender',async({page})=>{
 const title=await openByKeyboard(page);
 const id=await title.locator('..').locator('..').getAttribute('data-hack-id');
 const node=await title.elementHandle();
 await page.evaluate(()=>window.app.renderHacks());
 await expect.poll(()=>node.evaluate(el=>el.isConnected)).toBe(false);
 await expectInside(page);
 await page.keyboard.press('Escape');
 await expect(page.locator('#hackGrid [data-hack-id="'+id+'"] .hack-card-title')).toBeFocused({timeout:1200});
});

test('desktop outside click preserves its intended focus and collapses details',async({page,isMobile})=>{
 test.skip(isMobile,'Desktop modeless outside interaction');
 const title=await openByKeyboard(page);
 const outside=page.getByRole('button',{name:'System',exact:true});
 await outside.click({position:{x:10,y:10}});
 await expect(page.locator(panelSelector)).toHaveClass(/collapsed/);
 await expect(outside).toBeFocused();
 expect(await page.evaluate(()=>!!document.activeElement.closest('#detailPanel'))).toBe(false);
 const card=page.locator('#hackGrid .hack-card').first();
 await card.click();
 await expect(page.locator(panelSelector)).toHaveClass(/open/);
});

test('pointer/touch opens and closes detail without losing existing scroll behavior',async({page,isMobile})=>{
 const card=page.locator('#hackGrid .hack-card').first();
 await card.scrollIntoViewIfNeeded();
 await page.evaluate(()=>{
   document.addEventListener('click',event=>{
     if(event.isTrusted && event.target.closest('#hackGrid .hack-card')) window.fixtureActivationScroll=scrollY;
   },{capture:true,once:true});
 });
 await (isMobile?card.tap({position:{x:12,y:12}}):card.click({position:{x:12,y:12}}));
 await expect(page.locator(panelSelector)).toHaveClass(/open/);
 const close=page.locator(closeSelector);
 await expect(close).toHaveClass(/visible/);
 if(isMobile) expect(await page.evaluate(()=>scrollY)).toBe(await page.evaluate(()=>window.fixtureActivationScroll));
 await (isMobile?close.tap():close.click());
 await expect(page.locator(panelSelector)).not.toHaveClass(/open/);
 if(isMobile) expect(await page.evaluate(()=>scrollY)).toBe(await page.evaluate(()=>window.fixtureActivationScroll));
});


test('Escape returns to visible sort control when the originating artwork is filtered out',async({page})=>{
 const title=await openByKeyboard(page);
 const cardId=await title.locator('..').locator('..').getAttribute('data-hack-id');
 await page.evaluate(()=>{
   window.app.searchManager.setFilter('system','GBC',true);
   window.app.applyFilters();
 });
 await expect(page.locator('#hackGrid [data-hack-id="'+cardId+'"]')).toHaveCount(0);
 await expectInside(page);
 await page.keyboard.press('Escape');
 await expect(page.locator('#sortSelect')).toBeFocused();
});

test('resizing an open detail keeps compact background inert only at compact width',async({page})=>{
 await page.setViewportSize({width:1280,height:800});
 const title=await openByKeyboard(page);
 await expectInside(page);
 expect(await page.locator('.app-container').evaluate(el=>el.inert)).toBe(false);
 await expect(page.locator(panelSelector)).not.toHaveAttribute('aria-modal','true');
 await page.setViewportSize({width:393,height:727});
 await expect.poll(()=>page.locator('.app-container').evaluate(el=>el.inert)).toBe(true);
 await expect(page.locator(panelSelector)).toHaveAttribute('aria-modal','true');
 await expectInside(page);
 await page.setViewportSize({width:1280,height:800});
 await expect.poll(()=>page.locator('.app-container').evaluate(el=>el.inert)).toBe(false);
 await expect(page.locator(panelSelector)).not.toHaveAttribute('aria-modal','true');
 await expectInside(page);
 await page.keyboard.press('Escape');
 await expect(title).toBeFocused();
});

test('reduced motion keeps rapid keyboard close and reopen focus synchronous',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 const title=await openByKeyboard(page);
 await expectInside(page);
 await page.keyboard.press('Escape');
 await expect(title).toBeFocused();
 await page.keyboard.press('Enter');
 await expectInside(page);
 await expect(page.locator(panelSelector)).toHaveClass(/open/);
 await expect(page.locator(closeSelector)).toHaveClass(/visible/);
 await page.keyboard.press('Escape');
 await expect(title).toBeFocused();
 await expect(page.locator(panelSelector+' .detail-content')).toHaveAttribute('inert','');
 expect(await page.locator('.app-container').evaluate(el=>el.inert)).toBe(false);
});

test('actual history return keeps restored open detail keyboard-accessible when BFCache is used',async({page})=>{
 await installAwayPage(page);
 await page.evaluate(()=>{
   window.fixtureRestored=null;
   window.addEventListener('pageshow',event=>{window.fixtureRestored=event.persisted;});
 });
 await page.addInitScript(()=>{
   window.fixtureRestored=null;
   window.addEventListener('pageshow',event=>{window.fixtureRestored=event.persisted;});
 });
 await openByKeyboard(page);
 await expectInside(page);
 await gotoAway(page);
 await page.goBack({waitUntil:'commit'});
 await expect(page).toHaveURL(LIBRARY_URL);
 await page.waitForFunction(()=>window.fixtureRestored!==null);
 const persisted=await page.evaluate(()=>window.fixtureRestored);
 if(!persisted){
   await expect(page.locator(panelSelector+' .detail-content')).toHaveAttribute('inert','');
   test.skip(true,'Browser did not restore the actual document from BFCache');
 }
 await expect(page.locator(panelSelector)).toHaveClass(/open/);
 await expectInside(page);
 await page.keyboard.press('Escape');
 await expect(page.locator(titleSelector).first()).toBeFocused();
});


test('desktop keyboard Tab-out collapses modeless detail without replacing intended background focus',async({page,isMobile})=>{
 test.skip(isMobile,'Desktop modeless keyboard boundary');
 await openByKeyboard(page);
 await expectInside(page);
 await page.evaluate(async()=>{await Promise.all(document.querySelector('#detailPanel').getAnimations().map(a=>a.finished.catch(()=>{})));});
 await page.keyboard.press('Shift+Tab');
 const target=page.locator('#hackGrid .hack-card').last().locator('.badge-difficulty');
 await expect(target).toBeFocused();
 await expect(page.locator(panelSelector)).toHaveClass(/collapsed/);
 await expect(page.locator(panelSelector)).not.toHaveClass(/open/);
 await expect(page.locator(panelSelector+' .detail-content')).toHaveAttribute('inert','');
 await page.evaluate(async()=>{await Promise.all(document.querySelector('#detailPanel').getAnimations().map(a=>a.finished.catch(()=>{})));});
 const covered=await target.evaluate(el=>{
   const r=el.getBoundingClientRect();
   const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
   return !!hit?.closest('#detailPanel');
 });
 expect(covered).toBe(false);
 await expect(target).toBeFocused();
 // Native continuation must skip collapsed detail controls.
 await page.keyboard.press('Tab');
 expect(await page.evaluate(()=>!!document.activeElement.closest('#detailPanel'))).toBe(false);
});

test('desktop pointer close preserves document scroll after scrolling outside panel',async({page,isMobile})=>{
 test.skip(isMobile,'Desktop modeless pointer/keyboard boundary');
 await page.setViewportSize({width:1280,height:720});
 const card=page.locator('#hackGrid .hack-card').first();
 await card.click({position:{x:12,y:12}});
 await expect(page.locator('#detailPanel')).toHaveClass(/open/);
 await page.mouse.move(220,400);await page.mouse.wheel(0,1100);
 await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(1000);
 // Record at actual activation, not before locator auto-scroll or wheel settling.
 await page.evaluate(()=>{
   window.fixtureCloseTrace=[];
   document.addEventListener('click',event=>{
     if(event.isTrusted&&event.target.closest('#floatingCloseBtn')){
       window.fixtureCloseTrace.push({event:'activation',scroll:scrollY,focus:document.activeElement.id});
     }
   },true);
   document.addEventListener('focusin',event=>window.fixtureCloseTrace.push({event:'focus',scroll:scrollY,focus:event.target.id||event.target.className}));
 });
 await page.locator('#floatingCloseBtn').click();
 await expect(page.locator('#detailPanel')).not.toHaveClass(/open/);
 await page.waitForTimeout(250);
 const trace=await page.evaluate(()=>({events:window.fixtureCloseTrace,after:scrollY}));
 console.log('POINTER_CLOSE_TRACE',JSON.stringify(trace));
 expect(trace.after).toBe(trace.events.find(e=>e.event==='activation').scroll);
});
test('keyboard switching directly to a second desktop card opens and restores that card',async({page,isMobile})=>{
 test.skip(isMobile,'Desktop modeless pointer/keyboard boundary');
 await page.setViewportSize({width:1280,height:720});
 const first=page.locator('#hackGrid .hack-card-title').first();
 const second=page.locator('#hackGrid .hack-card-title').nth(1);
 await first.focus();await page.keyboard.press('Enter');
 await expect(page.locator('#detailTitle')).toBeFocused();
 // Represents a screen-reader or other focusable-control jump rather than Tab exit.
 await second.focus();await page.keyboard.press('Enter');
 await expect(page.locator('#detailTitle')).toHaveText(await second.textContent());
 await expect(page.locator('#detailTitle')).toBeFocused();
 await page.keyboard.press('Escape');
 await expect(second).toBeFocused();
});
test('compact modal has no other visible enabled background focus stops',async({page})=>{
 await page.setViewportSize({width:393,height:727});
 await page.locator('#hackGrid .hack-card-title').first().focus();await page.keyboard.press('Enter');
 await expect(page.locator('#detailPanel')).toHaveAttribute('aria-modal','true');
 const outside=await page.evaluate(()=>[...document.querySelectorAll('button,input,select,textarea,a[href],[tabindex]')].filter(el=>el.tabIndex>=0&&!el.disabled&&!el.closest('[inert]')&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden'&&!el.closest('#detailPanel')&&el.id!=='floatingCloseBtn').map(el=>el.outerHTML.slice(0,180)));
 console.log('COMPACT_OUTSIDE',JSON.stringify(outside));
 expect(outside).toEqual([]);
});
test('ordinary rapid close/reopen keeps floating Filter hidden while panel open',async({page})=>{
 const card=page.locator('#hackGrid .hack-card-title').first();
 await card.focus();await page.keyboard.press('Enter');await expect(page.locator('#detailTitle')).toBeFocused();
 await page.keyboard.press('Escape');await expect(card).toBeFocused();
 await page.keyboard.press('Enter');await expect(page.locator('#detailTitle')).toBeFocused();
 await expect(page.locator('#floatingCloseBtn')).toHaveClass(/visible/);
 await expect(page.locator('#floatingFilterBtn')).not.toHaveClass(/visible/);
});
test('curated opener restores its own copy after rerender, not duplicate main result',async({page})=>{
 const card=page.locator('#curatedSections .hack-card-title').first();const old=await card.elementHandle();
 await card.focus();await page.keyboard.press('Enter');await expect(page.locator('#detailTitle')).toBeFocused();
 await page.evaluate(()=>window.app.renderCuratedSections());
 await expect.poll(()=>old.evaluate(el=>el.isConnected)).toBe(false);
 await page.keyboard.press('Escape');
 await expect(card).toBeFocused();
});
