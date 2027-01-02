import {test, expect} from '@playwright/test';
import {isolateDiscoveryPage, gotoLibrary, chip} from '../fixtures/discovery-redesign-page.js';
test.use({serviceWorkers:'block'});

test.beforeEach(async ({page})=>{
 await isolateDiscoveryPage(page);
 await gotoLibrary(page);
 await page.evaluate(()=>{
   window.fixtureOpens=[];
   const open=window.app.openDetailPanel.bind(window.app);
   window.app.openDetailPanel=id=>{window.fixtureOpens.push(id);return open(id);};
 });
});

async function enterMainResults(page) {
 await page.locator('#viewToggle').focus();
 await expect(page.locator('#viewToggle')).toBeFocused();
 // The filter-bar chips precede the results in the actual tab order.
 for(let i=0;i<40;i++){
   await page.keyboard.press('Tab');
   if(!await page.evaluate(()=>document.activeElement.closest('#filterBar') !== null)) return;
 }
 throw new Error('The keyboard never left the filter bar');
}

for(const input of ['Enter','Space']) {
 test('main card title is reachable by Tab and opens exactly once with '+input,async({page})=>{
   const card=page.locator('#hackGrid .hack-card').first();
   const title=card.locator('.hack-card-title');
   const id=await card.getAttribute('data-hack-id');
   await enterMainResults(page);
   await expect(title).toBeFocused({timeout:1000});
   await expect(title).toHaveRole('button');
   await expect(title).toHaveCSS('outline-style','solid');
   await expect(title).toHaveCSS('outline-width','2px');
   await page.keyboard.press(input);
   await expect(page.locator('#detailPanel')).toHaveClass(/open/);
   expect(await page.evaluate(()=>window.fixtureOpens)).toEqual([id]);
 });
 test('artwork grid card is reachable by Tab and opens exactly once with '+input,async({page})=>{
   await page.locator('#viewToggle').focus();
   await page.keyboard.press('Enter');
   await expect(page.locator('#hackGrid')).toHaveClass(/grid-view/);
   const card=page.locator('#hackGrid .hack-card').first();
   // View class is applied before the batched card replacement.
   await expect(card).toHaveAttribute('title', /.+/);
   const id=await card.getAttribute('data-hack-id');
   const title=await card.getAttribute('title');
   await enterMainResults(page);
   await expect(card).toBeFocused({timeout:1000});
   await expect(card).toHaveRole('button');
   await expect(card).toHaveAccessibleName(title);
   await expect(card).toHaveCSS('outline-style','solid');
   await expect(card).toHaveCSS('outline-width','2px');
   await page.keyboard.press(input);
   await expect(page.locator('#detailPanel')).toHaveClass(/open/);
   expect(await page.evaluate(()=>window.fixtureOpens)).toEqual([id]);
 });
 test('main badge keyboard filters without opening detail and transfers focus with '+input,async({page})=>{
   const card=page.locator('#hackGrid .hack-card').first();
   const badge=card.locator('.badge-system');
   const label=(await badge.textContent()).trim();
   await enterMainResults(page);
   await page.keyboard.press('Tab');
   await page.keyboard.press('Tab');
   await expect(badge).toBeFocused({timeout:1000});
   await expect(badge).toHaveRole('button');
   await expect(badge).toHaveAccessibleName('Filter by '+label);
   await expect(badge).toHaveCSS('outline-style','solid');
   const version=card.locator('.badge-version');
   await expect(version).not.toHaveAttribute('role','button');
   expect(await version.evaluate(el=>el.tabIndex)).toBe(-1);
   await page.keyboard.press(input);
   const filter=chip(page,'system',label);
   await expect(filter).toHaveAttribute('aria-pressed','true');
   await expect(filter).toBeFocused();
   expect(await page.evaluate(()=>window.fixtureOpens)).toEqual([]);
 });
}

test('pointer or touch opens a main card exactly once',async({page,isMobile})=>{
 const card=page.locator('#hackGrid .hack-card').first();
 const id=await card.getAttribute('data-hack-id');
 const action=isMobile?card.tap({position:{x:15,y:15}}):card.click({position:{x:15,y:15}});
 await action;
 await expect(page.locator('#detailPanel')).toHaveClass(/open/);
 expect(await page.evaluate(()=>window.fixtureOpens)).toEqual([id]);
});


test('sort and view rerenders retain a single reachable card action',async({page})=>{
 await page.locator('#sortSelect').selectOption('title-za');
 const card=page.locator('#hackGrid .hack-card').first();
 await expect(card.locator('.hack-card-title')).toHaveText('Jade Realm');
 await enterMainResults(page);
 await expect(card.locator('.hack-card-title')).toBeFocused();
 await page.locator('#viewToggle').focus();
 await page.keyboard.press('Enter');
 await expect(page.locator('#hackGrid')).toHaveClass(/grid-view/);
 await enterMainResults(page);
 await expect(card).toBeFocused();
 await expect(card).toHaveRole('button');
 await page.locator('#viewToggle').focus();
 await page.keyboard.press('Space');
 await expect(page.locator('#hackGrid')).not.toHaveClass(/grid-view/);
 await enterMainResults(page);
 await expect(card.locator('.hack-card-title')).toBeFocused();
 await page.keyboard.down('Enter');
 await page.keyboard.down('Enter'); // Repeated keydown must not reopen details.
 await page.keyboard.up('Enter');
 await expect(page.locator('#detailPanel')).toHaveClass(/open/);
 expect(await page.evaluate(()=>window.fixtureOpens)).toEqual([await card.getAttribute('data-hack-id')]);
});


test('pointer or touch badge filtering does not transfer keyboard focus',async({page,isMobile})=>{
 const badge=page.locator('#hackGrid .hack-card').first().locator('.badge-system');
 const label=(await badge.textContent()).trim();
 await (isMobile ? badge.tap() : badge.click());
 const filter=chip(page,'system',label);
 await expect(filter).toHaveAttribute('aria-pressed','true');
 await expect(filter).not.toBeFocused();
 expect(await page.evaluate(()=>window.fixtureOpens)).toEqual([]);
});

test('main full cards expose only title and the three actionable badge controls',async({page})=>{
 const cards=page.locator('#hackGrid .hack-card');
 await expect(cards).toHaveCount(10);
 for(const card of await cards.all()){
   await expect(card).not.toHaveAttribute('role','button');
   const buttons=card.getByRole('button');
   await expect(buttons).toHaveCount(4);
   for(const kind of ['rom','system','difficulty']){
     const badge=card.locator('.badge-'+kind);
     await expect(badge).toHaveAccessibleName('Filter by '+(await badge.textContent()).trim());
   }
 }
});


for (const input of ['Enter','Space']) {
 test('holding '+input+' on a badge keeps its filter active after focus transfer',async({page})=>{
   const badge=page.locator('#hackGrid .hack-card').first().locator('.badge-system');
   const label=(await badge.textContent()).trim();
   await enterMainResults(page);
   await page.keyboard.press('Tab');
   await page.keyboard.press('Tab');
   await expect(badge).toBeFocused();
   await page.keyboard.down(input);
   const filter=chip(page,'system',label);
   await expect(filter).toBeFocused();
   await expect(filter).toHaveAttribute('aria-pressed','true');
   await page.keyboard.down(input);
   await page.keyboard.up(input);
   await expect(filter).toHaveAttribute('aria-pressed','true');
   // A subsequent deliberate key press still toggles the chip normally.
   await page.keyboard.press(input);
   await expect(filter).toHaveAttribute('aria-pressed','false');
   expect(await page.evaluate(()=>window.fixtureOpens)).toEqual([]);
 });
}


for (const input of ['Enter','Space']) {
 test('holding '+input+' directly on a filter chip toggles once',async({page})=>{
   const filter=chip(page,'system','GBA');
   await filter.focus();
   await expect(filter).toHaveAttribute('aria-pressed','false');
   await page.keyboard.down(input);
   await page.keyboard.down(input);
   await page.keyboard.up(input);
   await expect(filter).toHaveAttribute('aria-pressed','true');
   await page.keyboard.press(input);
   await expect(filter).toHaveAttribute('aria-pressed','false');
 });
}

test('pointer or touch opens an artwork-only card exactly once',async({page,isMobile})=>{
 await page.locator('#viewToggle').focus();
 await page.keyboard.press('Enter');
 const card=page.locator('#hackGrid .hack-card').first();
 await expect(card).toHaveAttribute('title',/.+/);
 const id=await card.getAttribute('data-hack-id');
 await (isMobile ? card.tap() : card.click());
 await expect(page.locator('#detailPanel')).toHaveClass(/open/);
 expect(await page.evaluate(()=>window.fixtureOpens)).toEqual([id]);
});
