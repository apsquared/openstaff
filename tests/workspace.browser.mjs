// Optional browser check. Resolve an existing Playwright install via NODE_PATH.
import {createRequire} from 'node:module';
import {asset} from '../server/assets.mjs';
const {chromium} = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome'});
try {
for(const width of process.env.WIDTHS?.split(',').map(Number) ?? [390,1280,768,320]){
 const p=await browser.newPage({viewport:{width,height:900},reducedMotion:width===390?'reduce':'no-preference'});
 p.setDefaultTimeout(2200);
 const issues=[];
 p.on('pageerror',e=>{issues.push(e.message);console.log(e.message)});
 p.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:8765/')||r.url().includes('/api/'))issues.push(r.url())});
 await p.addInitScript(()=>{for(const k of ['openstaff.areas.v1','openstaff.team.v2','openstaff.demo.v1'])localStorage.setItem(k,'sentinel')});
 // Intercept every request. No network, running server or personal account is needed.
 await p.route('**/*',async route=>{
   const url = new URL(route.request().url());
   if (url.origin !== 'http://127.0.0.1:8765' || url.pathname.startsWith('/api/')) return route.abort();
   const path = url.pathname === '/' ? 'demo/index.html' : url.pathname.slice(1);
   const contentType = path.endsWith('.mjs') ? 'text/javascript' : path.endsWith('.css') ? 'text/css' : 'text/html';
   await route.fulfill({contentType,body:await asset(path)});
 });
 await p.goto('http://127.0.0.1:8765/');
 await p.waitForSelector('.entry');
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const shot=async name=>process.env.SHOTS&&p.screenshot({path:`${process.env.SHOTS}/demo-${width}-${name}.png`,fullPage:true});
 const fits=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&['dialog','#content'].every(s=>document.querySelector(s).scrollWidth<=document.querySelector(s).clientWidth)),'overflow');
 assert.equal(await p.locator('.agent').count(),4);assert.equal(await p.locator('.steps').count(),0);
 // The demo has nothing worth keeping, so it offers no setup file.
 assert.equal(await p.locator('#move,.load').count(),0);
 assert.match(await p.innerText('#agents'),/Trainer\s+Runs on Duet/);
 assert.equal(await p.locator('.speaker .initials').count(),0);assert.equal(await p.locator('.speaker svg').count(),4);
 await shot('start');
 const click=async name=>p.getByRole('button',{name,exact:true}).last().click();
 const enter=async text=>p.locator('dialog textarea').fill(text);
 await p.locator('.play').press('Enter');
 assert.equal(await p.locator('.entry:visible').count(),1);
 await p.click('.all');
 await click('Request changes');await enter('Later please');await click('Request changes');
 await click('Propose result');await enter('Tuesday at noon');await click('Propose result');
 await click('Approve plan');await p.reload();await p.waitForSelector('.decision');
 assert.match(await p.innerText('.decision'),/Completed/);
 await p.click('#tasks');await p.locator('.linked').first().click();
 await p.locator('.agent',{hasText:'Trainer'}).click();await fits();await shot('teammate');
 await click('Choose a lunchtime walking route →');
 await click('Hand off');await p.selectOption('[name=target]','calendar');await click('Offer task');await click('Simulate missed pickup');
 assert.match(await p.innerText('.owner'),/Trainer · on Duet/);
 await click('Simulate pickup');assert.match(await p.innerText('.owner'),/Calendar · on Muse/);
 // A review on the same assistant is a self-check. One on another assistant is not.
 await click('+ New task');await p.fill('[name=title]','Plan picnic');
 await p.selectOption('[name=owner]','trainer');await p.selectOption('[name=partner]','calendar');
 assert.equal(await p.innerText('#review-note'),'');
 await p.selectOption('[name=partner]','chief');assert.match(await p.innerText('#review-note'),/self-check/);
 await fits();await shot('self-check');await click('Create demo task');
 await click('Simulate pickup');assert.match(await p.innerText('.decision'),/Waiting for self-check/);
 await click('Simulate reply');await enter('Bring a blanket');await click('Simulate reply');
 // Setup sheets are marked as fictional, on screen and when copied.
 await p.locator('.role',{hasText:'Hermes'}).click();
 assert.match(await p.locator('dialog textarea').inputValue(),/^FICTIONAL EXAMPLE/);
 await fits();await shot('sheet');await click('Done');
 // Removing the owner lists its work first and leaves the task recoverable.
 await p.locator('.agent',{hasText:'Trainer'}).click();await click('Remove teammate…');
 assert.match(await p.innerText('#content'),/Plan picnic/);await fits();await shot('remove');
 await click('Remove Trainer');await p.keyboard.press('Escape');
 assert.match(await p.innerText('.owner'),/Trainer \(removed\)/);assert.match(await p.innerText('.decision'),/unavailable/);
 assert.match((await p.locator('.initials').allInnerTexts()).join(),/^Y,T,T$/);
 await shot('removed');
 await click('Hand off');await p.selectOption('[name=target]','chief');await click('Offer task');await click('Simulate pickup');
 assert.match(await p.innerText('.owner'),/Chief of staff/);
 // A new area starts with the same guide as the owner's workspace and shares the assistants.
 await click('+ Add area');await p.fill('[name=name]','Weekend');await p.click('dialog .primary');
 assert.deepEqual(await p.locator('.chip.have').allInnerTexts(),['Duet','Muse','Hermes']);await fits();await shot('add-team');await p.keyboard.press('Escape');
 assert.equal(await p.locator('.steps').count(),1);await fits();await shot('new-area');
 await click('Add first teammate');await p.getByRole('checkbox', {name:/^Trainer/}).check();await click('Add to my team');await click('Done');
 await click('+ New task');await p.fill('[name=title]','Go outside');await click('Create demo task');
 await click('Simulate pickup');await p.reload();await p.waitForSelector('.entry');
 assert.equal(await p.innerText('#title'),'Weekend');
 await click('Area settings');await click('Remove area…');assert.match(await p.innerText('#content'),/Go outside/);await click('Remove Weekend');
 assert.equal(await p.innerText('#title'),'Life');
 await click('Reset demo');await click('Cancel');await click('Reset demo');await click('Reset demo');
 assert.equal(await p.innerText('#title'),'Life');
 for(const k of ['openstaff.areas.v1','openstaff.team.v2','openstaff.demo.v1'])assert.equal(await p.evaluate(k=>localStorage.getItem(k),k),'sentinel');
 assert.deepEqual(issues,[]);console.log('Passed',width);await p.close();
}
}finally{await browser.close()}
