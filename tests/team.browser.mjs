// Optional browser check of the personal workspace. Resolve Playwright via NODE_PATH.
// Set SHOTS to a folder to save screenshots. Every request is intercepted, so no
// server, network, Crosswalk or personal setup is used. WIDTHS=390 runs one screen size.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {asset} from '../server/assets.mjs';
const {chromium} = createRequire(import.meta.url)('playwright');
const origin = 'http://127.0.0.1:8765';
const shots = process.env.SHOTS;
const legacyRole = (id, name, status = 'ready', template = name) => ({id, name, template, status, answers:['One','Two','Three']});
const legacy = JSON.stringify({selected:'life', agents:[{id:'d',name:'Dot'},{id:'t',name:'Morning coach'}], areas:[
  {id:'life', name:'Life', members:[
    {agentId:'d', roles:[legacyRole('1','Chief of staff'), legacyRole('2','Calendar assistant','paused')]},
    {agentId:'t', roles:[legacyRole('3','Trainer')]}]},
  {id:'work', name:'Work', members:[]}]});

const browser = await chromium.launch({channel:'chrome'});
try {
  for (const width of process.env.WIDTHS?.split(',').map(Number) ?? [390, 1280, 768, 320]) {
    const context = await browser.newContext({viewport:{width, height:900}, permissions:['clipboard-read','clipboard-write']});
    const issues = [];
    const boards = {first:null, boards:[]};
    const live = {'life-b':'Life secret', 'biz-b':'Business secret'};
    let wait = {}, asked = [];
    let mine = null, answer409 = null; // null: a server that can't create boards.
    const sent = [];
    async function visit(storage) {
      const p = await context.newPage();
      p.setDefaultTimeout(2500);
      p.on('pageerror', e => issues.push(e.message));
      p.on('console', m => { if (m.type() === 'error') issues.push(m.text()); });
      await p.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (url.origin !== origin) { issues.push(url.href); return route.abort(); }
        if (url.pathname.startsWith('/api/')) {
          if (url.pathname === '/api/my-boards') {
            if (route.request().method() === 'GET') return mine ? route.fulfill({json:mine}) : route.fulfill({status:404});
            const body = route.request().postDataJSON();
            sent.push(body);
            await wait.create;
            if (answer409) return route.fulfill({status:409, json:{message:answer409}});
            boards.boards.push(body.board);
            live[body.board] = body.board + ' tasks';
            return route.fulfill({json:{board:body.board}});
          }
          assert.equal(route.request().method(), 'GET');
          if (url.pathname === '/api/boards') return route.fulfill({json:boards});
          const name = route.request().headers()['x-openstaff-board'] ?? boards.first;
          if (name) {
            asked.push(name);
            await wait[name];
            if (!live[name]) return route.fulfill({status:404}).catch(() => {});
            // The page may have cancelled a request that was held back.
            return route.fulfill({json:{mode:'live', at:'2027-02-28T21:00:00Z', tasks:[{title:live[name], status:'open'}],
              posts:[{id:'1', author:'Trainer', brief:live[name] + ' post', time:'2027-02-28T21:00:00Z'}]}}).catch(() => {});
          }
          return route.fulfill({json:{mode:'live', at:'2027-02-28T21:00:00Z', tasks:[{title:'Synthetic task', status:'open'}], posts:[{id:'1', author:'Trainer', brief:'Synthetic post', time:'2027-02-28T21:00:00Z'}]}});
        }
        const path = url.pathname === '/' ? 'demo/index.html' : url.pathname.slice(1);
        const contentType = path.endsWith('.mjs') ? 'text/javascript' : path.endsWith('.css') ? 'text/css' : 'text/html';
        await route.fulfill({contentType, body:await asset(path, true)});
      });
      await p.goto(origin);
      await p.evaluate(s => { localStorage.clear(); for (const [k,v] of Object.entries(s)) localStorage.setItem(k,v); }, storage);
      await p.reload();
      const ui = {
        p,
        click:name => p.getByRole('button', {name, exact:true}).last().click(),
        shot:name => shots && p.screenshot({path:`${shots}/${width}-${name}.png`, fullPage:true}),
        fits:async () => assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
          ['dialog', '#content'].every(s => document.querySelector(s).scrollWidth <= document.querySelector(s).clientWidth) &&
          // Every visible part of a panel stays inside it, and its buttons stay in view.
          [...document.querySelectorAll('#content *')].every(e => !e.offsetWidth || e.getBoundingClientRect().right <= innerWidth) &&
          [...document.querySelectorAll('#content>.actions:last-child,#content>form>.actions:last-child')].every(e => Math.abs(e.getBoundingClientRect().bottom - document.querySelector('#content').getBoundingClientRect().bottom) < 2)), 'overflow ' + width),
        answer:async (...values) => { for (const [i, v] of values.entries()) await p.locator('[name=answer]').nth(i).fill(v); },
        saved:key => p.evaluate(k => localStorage.getItem(k), key)
      };
      return ui;
    }

    // First run, stopping halfway.
    let {p, click, shot, fits, answer, saved} = await visit({});
    await p.getByText('Synthetic task').waitFor();
    const top = s => p.locator(s).evaluate(e => e.getBoundingClientRect().top);
    assert(await top('.steps') < 900 && (width > 740 || await top('.steps') < await top('.activity')));
    await fits(); await shot('1-first-run');
    // One screen: assistants, jobs, who does what. Nothing to answer.
    await click('Set up your team');
    await click('Add to my team');
    assert.match(await p.innerText('#error'), /at least one assistant/);
    await click('Duet');
    assert.equal(await p.getByRole('button', {name:'Duet', exact:true}).getAttribute('aria-pressed'), 'true');
    await click('Add to my team');
    assert.match(await p.innerText('#error'), /at least one job/);
    await p.getByRole('checkbox', {name:/^Trainer/}).check();
    assert.equal(await p.innerText('#error'), '');
    assert.equal(await p.locator('[data-host]:visible').count(), 0);
    assert.equal(await p.innerText('#summary'), '1 new teammate on Duet');
    // Typed names join the choices. Repeats and matches pick what is already there.
    await p.fill('[name=assistants]', 'muse, duet, <i>Hermes</i>');
    await p.press('[name=assistants]', 'Enter');
    assert.equal(await p.inputValue('[name=assistants]'), '');
    assert.deepEqual(await p.locator('.chip[aria-pressed=true]').allInnerTexts(), ['Duet', 'Muse', '<i>Hermes</i>']);
    await click('<i>Hermes</i>');
    await p.fill('[name=custom]', 'x'.repeat(65));
    await click('Add another job');
    assert.match(await p.innerText('#error'), /under 65/);
    await p.fill('[name=custom]', 'health, Garden <b>helper</b>');
    await click('Add another job');
    assert.equal(await p.evaluate(() => document.activeElement.name), 'custom');
    assert(await p.getByRole('checkbox', {name:/^Health/}).isChecked());
    assert.deepEqual(await p.locator('[data-host]:visible').evaluateAll(all => all.map(s => s.dataset.host)), ['Trainer', 'Health', 'Garden <b>helper</b>']);
    assert.match(await p.innerText('#host-notes'), /share one memory.*Trainer/s);
    await p.getByLabel('Assistant for Health').selectOption('Muse');
    await p.getByLabel('Assistant for Garden <b>helper</b>').selectOption('Muse');
    assert.match(await p.innerText('#host-notes'), /Garden/);
    assert.equal(await p.innerText('#summary'), '3 new teammates on 2 assistants');
    await fits(); await shot('2-choose-team');
    await p.locator('#content').evaluate(e => { e.scrollTop = 0; });
    await fits(); await shot('2-choose-assistants');
    await click('Add to my team');
    // Both sheets open together. A shared assistant can be split into separate chats there.
    assert.equal(await p.locator('dialog textarea').count(), 2);
    assert.match(await p.innerText('#content'), /Muse can keep separate side chats/);
    await click('Yes, split them up');
    assert.equal(await p.locator('dialog textarea').count(), 3);
    assert.match(await p.locator('dialog textarea').nth(1).inputValue(), /you are Health, and nobody else[\s\S]*Ask me these before taking any work as Health/);
    assert.match(await p.innerText('#content'), /A side chat named “Life · Health”/);
    await fits(); await shot('3-sheets');
    // Stopping here is safe. Reopening offers the sheets again.
    await p.reload();
    await click('Open setup sheets');
    assert.equal(await p.locator('dialog textarea').count(), 3);
    await click('Done');
    // Continue with one teammate, answering its questions here instead.
    for (const name of ['Health', 'Garden <b>helper</b>']) {
      await p.locator('.agent', {hasText:name}).click();
      await click('Remove teammate…');
      await click('Remove ' + name);
    }
    await p.locator('.agent').click();
    await answer('Three workouts', 'Fridays', '<b>Ask</b> Calendar');
    assert(!await p.locator('#chat').isVisible());
    await click('Save & review');
    await fits(); await shot('3-sheet');
    const text = await p.locator('dialog textarea').inputValue();
    assert.match(text, /<b>Ask<\/b> Calendar/);
    assert.match(await p.innerText('#content'), /Check that it worked/);
    assert.equal(await p.innerText('#summary'), '0 of 1 copied');
    await click('Copy for Duet');
    await p.getByText('Copied ✓').waitFor();
    assert.equal(await p.innerText('#summary'), '1 of 1 copied');
    assert.equal(await p.evaluate(() => navigator.clipboard.readText()), text);
    await click('Done');
    // A post signed with a teammate's name shows that teammate's portrait.
    await p.click('#talk');
    await p.getByText('Synthetic post').waitFor();
    assert.equal(await p.locator('.speaker svg').count(), 1);
    await p.click('#tasks');
    await p.getByText('Synthetic task').waitFor();
    assert.match(await p.locator('.role').innerText(), /Copied/);
    assert.equal(await p.locator('.steps').count(), 0);

    // Health on the same assistant warns. A shared assistant changes the copied sheet.
    await click('+ Add teammates');
    assert.equal(await p.getByRole('checkbox', {name:/^Trainer/}).count(), 0);
    await p.getByRole('checkbox', {name:/^Health/}).check();
    assert.match(await p.innerText('#host-notes'), /share one memory.*Trainer/s);
    await fits(); await shot('4-health');
    await click('Add to my team');
    await click('Done');
    await p.locator('.agent', {hasText:'Health'}).click();
    await answer('A checkup', 'My notes', 'No');
    await click('Save & review');
    await click('Done');
    assert.match(await p.locator('.role').innerText(), /Needs copying again/);
    await p.locator('.role').click();
    await click('Copy for Duet');
    await p.getByText('Copied ✓').waitFor();
    await click('Done');
    await p.locator('.agent', {hasText:'Trainer'}).click();
    // Move Trainer to Muse. Both sheets change and answers stay.
    await p.selectOption('[name=assistant]', {label:'Muse'});
    assert.match(await p.innerText('#host-notes'), /Moving keeps/);
    assert(await p.locator('#chat').isVisible());
    await click('Save & review');
    assert.match(await p.locator('dialog textarea').inputValue(), /you are Trainer, and nobody else/);
    await click('Done');
    assert.deepEqual((await p.locator('.role small').allInnerTexts()).map(t => t.replace(/\s→/,'')), ['Needs copying again', 'Ready to copy']);
    await p.locator('.agent').first().click();
    assert.equal(await p.locator('[name=answer]').nth(1).inputValue(), 'Fridays');
    await click('Pause');
    assert.match(await p.locator('.agent').first().innerText(), /paused/);
    assert.equal(await p.locator('.steps').count(), 0);
    await fits(); await shot('5-team');
    // Focus returns to the row that opened the panel.
    await p.locator('.agent').first().press('Enter');
    await p.keyboard.press('Escape');
    assert.match(await p.evaluate(() => document.activeElement.innerText), /Trainer/);
    // A second area is separate but shares assistants.
    await click('+ Add area');
    await p.fill('[name=name]', 'Business');
    await p.locator('dialog .primary').click();
    // Assistants are offered again, teammates are not.
    assert.deepEqual(await p.locator('.chip.have').allInnerTexts(), ['Duet', 'Muse']);
    // An assistant already working in Life says so when it gets a job here.
    assert.equal(await p.innerText('#area-notes'), '');
    await p.getByRole('checkbox', {name:/^Marketing/}).check();
    assert.match(await p.innerText('#area-notes'), /share one memory.*Duet also works in Life/s);
    await fits(); await shot('5-two-areas');
    await p.keyboard.press('Escape');
    assert.equal(await p.locator('.agent').count(), 0);
    assert.match(await p.innerText('#sync'), /No Crosswalk connected/);
    await click('Assistants');
    // One screen lists, adds, renames and describes assistants.
    const card = name => p.locator('.card', {has:p.getByRole('heading', {name, exact:true})});
    assert.match(await card('Duet').innerText(), /Life Health/);
    assert.match(await card('Muse').innerText(), /Life Trainer/);
    assert.match(await card('Duet').innerText(), /choose Yes. It calls them channels/);
    await click('+ Gemini');
    assert.match(await card('Gemini').innerText(), /No teammates yet/);
    await p.fill('#add-assistant input', 'gemini');
    await click('Add assistant');
    assert.match(await p.innerText('#error'), /already exists/);
    await click('Rename Gemini');
    await p.locator('.card form input').fill('<b>Own</b> agent');
    await p.keyboard.press('Enter');
    assert.equal(await p.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Rename <b>Own</b> agent');
    await card('<b>Own</b> agent').getByLabel('No', {exact:true}).check();
    assert.equal(await p.evaluate(() => document.activeElement.value), 'no');
    assert.equal(JSON.parse(await saved('openstaff.team.v2')).assistants[2].separateChats, 'no');
    await fits(); await shot('5-assistants');
    await click('Remove <b>Own</b> agent…');
    await click('Remove <b>Own</b> agent');
    await click('Assistants');
    assert.equal(await p.locator('.card').count(), 2);
    await p.keyboard.press('Escape');
    await p.reload();
    assert.equal(await p.innerText('#title'), 'Business');
    // Plain HTTP on a LAN has no clipboard API. If copying fails, the owner confirms it.
    await p.selectOption('#areas', {label:'Life'});
    await p.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', {value:undefined, configurable:true});
      document.execCommand = () => false;
    });
    await p.locator('.role').first().click();
    await p.locator('dialog [data-part]').first().click();
    assert.match(await p.innerText('#error'), /Copying is blocked/);
    assert.match(await p.locator('.role small').first().innerText(), /Needs copying again/);
    await click('I copied it');
    await p.getByText('Copied ✓').waitFor();
    await click('Done');
    // Removal lists what is affected, can be cancelled, and never strands a chat silently.
    await p.locator('.agent').last().click();
    await click('Remove teammate…');
    assert.equal(await p.evaluate(() => document.activeElement.id), 'cancel');
    await fits(); await shot('8-remove-teammate');
    await click('Cancel');
    assert.equal(await p.locator('[name=answer]').first().inputValue(), 'A checkup');
    await click('Remove teammate…');
    await click('Remove Health');
    assert.match(await p.locator('dialog textarea').inputValue(), /Stop taking new work for Life in this chat as/);
    await click('Done');
    assert.equal(await p.locator('.agent').count(), 1);
    // Trainer is ready on Duet again, copied, then Duet is removed.
    await p.locator('.agent').click();
    await p.selectOption('[name=assistant]', {label:'Duet'});
    await click('Save & resume');
    await p.evaluate(() => { document.execCommand = () => true; });
    await click('Copy for Duet');
    await p.getByText('Copied ✓').waitFor();
    await click('Done');
    await click('Assistants');
    await click('Remove Duet…');
    assert.match(await p.innerText('#content'), /Trainer · Life[\s\S]*Tell the old chats to stop/);
    await fits(); await shot('9-remove-assistant');
    await click('Copy');
    await p.getByText('Copied ✓').waitFor();
    await click('Remove Duet');
    assert.match(await p.locator('.agent').innerText(), /Choose an assistant/);
    await p.locator('.agent').click();
    await click('Save & review');
    assert(await p.locator('[name=assistant]').isVisible());
    await p.selectOption('[name=assistant]', {label:'Muse'});
    await click('Save & review');
    await click('Done');
    assert.match(await p.locator('.agent').innerText(), /Runs on Muse/);
    // Any area can be removed while another one stays.
    await click('Area settings');
    assert.equal(await p.locator('#remove').count(), 1);
    await p.keyboard.press('Escape');
    await p.selectOption('#areas', {label:'Business'});
    await click('Area settings');
    await click('Remove area…');
    await click('Remove Business');
    assert.equal(await p.innerText('#title'), 'Life');
    assert.equal(await p.locator('#areas option').count(), 1);
    await p.getByText('Synthetic task').waitFor();
    // Another tab's edit is never overwritten.
    await click('+ Add area');
    await p.fill('[name=name]', 'Lost');
    await p.evaluate(() => localStorage.setItem('openstaff.team.v2', localStorage.getItem('openstaff.team.v2') + ' '));
    await p.locator('dialog .primary').click();
    assert.match(await p.innerText('#error'), /another tab/);
    await p.close();

    // Save to a file, then load it in a browser that has nothing.
    const download = async (p, button) => {
      const [file] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', {name:button, exact:true}).click()]);
      return {name:file.suggestedFilename(), buffer:await readFile(await file.path())};
    };
    const load = (p, buffer) => p.setInputFiles('#load-file', {name:'setup.json', mimeType:'application/json', buffer:Buffer.from(buffer)});
    // Claude Code keeps one folder per teammate, and the sheet is a file to save there.
    ({p, click, shot, fits, answer, saved} = await visit({}));
    await click('Set up your team');
    await click('Claude Code');
    for (const name of [/^Trainer/, /^Health/]) await p.getByRole('checkbox', {name}).check();
    await click('Add to my team');
    assert.match(await p.innerText('#content'), /Claude Code can keep separate folders/);
    await click('Yes, split them up');
    assert.match(await p.innerText('#content'), /CLAUDE.md in a folder named “life-trainer”/);
    await fits(); await shot('13-folders');
    const sheet = await download(p, 'Download CLAUDE.md for Trainer');
    assert.equal(sheet.name, 'CLAUDE.md');
    assert.match(sheet.buffer.toString(), /In this folder you are Trainer, and nobody else/);
    assert.equal(await p.innerText('#summary'), '1 of 2 copied');
    await p.close();

    ({p, click, shot, fits, answer, saved} = await visit({}));
    await click('Set up your team');
    await click('Duet');
    await p.getByRole('checkbox', {name:/^Trainer/}).check();
    await p.fill('[name=custom]', 'Garden <b>helper</b>');
    await click('Add to my team');
    await click('Copy for Duet');
    await p.getByText('Copied ✓').waitFor();
    await click('Done');
    assert.equal(await p.locator('.load').count(), 0);
    await click('Back up or move');
    await fits(); await shot('10-back-up');
    const file = await download(p, 'Save to a file');
    assert.match(file.name, /^openstaff-setup-\d{4}-\d\d-\d\d\.json$/);
    const original = JSON.parse(await saved('openstaff.team.v2'));
    await p.close();
    ({p, click, shot, fits, answer, saved} = await visit({}));
    await shot('10-first-run-load');
    await click('Set up in another browser? Load it from a file');
    // Bad files say so and change nothing.
    await load(p, 'not a setup');
    await p.getByText('This isn’t an OpenStaff setup file.').waitFor();
    await load(p, file.buffer.toString().replace('"duet"', '"x"').replace('"areaId": "life"', '"areaId": "gone"'));
    await p.getByText(/damaged or incomplete/).waitFor();
    await load(p, ' '.repeat(2_000_001));
    await p.getByText(/too large/).waitFor();
    assert.equal(await saved('openstaff.team.v2'), null);
    await load(p, file.buffer);
    await p.getByText('Use this setup?').waitFor();
    assert.match(await p.innerText('#content'), /Garden <b>helper<\/b> · runs on Duet/);
    assert.equal(await p.locator('#save-first').count(), 0);
    await click('Use this setup');
    assert.deepEqual(JSON.parse(await saved('openstaff.team.v2')), original);
    assert.match(await p.locator('.role').innerText(), /Copied/);
    await p.reload();
    assert.equal(await p.locator('.agent').count(), 2);
    // Replacing a setup says what goes, offers a copy first and can be cancelled.
    await p.locator('.agent').first().click();
    await click('Remove teammate…');
    await click('Remove Trainer');
    await click('Done');
    const before = await saved('openstaff.team.v2');
    await click('Back up or move');
    await load(p, file.buffer);
    await p.getByText('Use this setup?').waitFor();
    assert.match(await p.innerText('#content'), /replaces everything.*1 area, 1 assistant and 1 teammate\./s);
    assert.equal(await p.evaluate(() => document.activeElement.id), 'cancel');
    await fits(); await shot('11-replace');
    assert.equal(JSON.parse((await download(p, 'Save the current setup first')).buffer).teammates.length, 1);
    await click('Cancel');
    assert.equal(await saved('openstaff.team.v2'), before);
    await load(p, file.buffer);
    // Another tab's edit is not replaced unseen.
    await p.getByText('Use this setup?').waitFor();
    await p.evaluate(() => localStorage.setItem('openstaff.team.v2', localStorage.getItem('openstaff.team.v2') + ' '));
    await click('Replace my setup');
    assert.match(await p.innerText('#error'), /another tab/);
    await p.evaluate(() => localStorage.setItem('openstaff.team.v2', localStorage.getItem('openstaff.team.v2').trim()));
    await click('Replace my setup');
    assert.equal(await p.locator('.agent').count(), 2);
    await p.keyboard.press('Escape');
    await p.close();

    // Each area has its own board.
    Object.assign(boards, {first:'life-b', boards:['life-b','biz-b']});
    ({p, click, shot, fits, answer, saved} = await visit({}));
    const areas = async () => JSON.parse(await saved('openstaff.team.v2')).areas.map(a => a.board);
    const page = () => p.locator('.activity').innerText();
    await p.getByText('Life secret').waitFor();
    // The first team pins the board, so its sheet can name it.
    await Promise.all([p.waitForResponse(/api\/boards/), click('Set up your team')]);
    await click('Duet');
    await p.getByRole('checkbox', {name:/^Trainer/}).check();
    await click('Add to my team');
    assert.match(await p.locator('dialog textarea').inputValue(), /Ours is “life-b”[\s\S]*“Life \(Claude Duet\)”/);
    assert.match(await p.innerText('details.connect summary'), /connect Crosswalk to Duet/);
    await p.click('details.connect summary');
    await fits(); await shot('12-crosswalk-sheet');
    await click('Done');
    // One teammate can stay off the board, and be put back.
    for (const [value, expected] of [['off', /Do not use Crosswalk in this chat/], ['on', /Ours is “life-b”/]]) {
      await p.locator('.agent').click();
      await p.selectOption('[name=board]', value);
      if (value === 'off') { await fits(); await shot('12-off-board'); }
      await click('Save & review');
      assert.match(await p.locator('dialog textarea').inputValue(), expected);
      assert.equal(await p.locator('details.connect').count(), value === 'off' ? 0 : 1);
      await click('Done');
    }
    // A new area offers only boards nobody else has.
    await click('+ Add area');
    await p.fill('[name=name]', 'Business');
    await p.locator('[name=board]').waitFor();
    assert.deepEqual(await p.locator('[name=board] option').allInnerTexts(), ['No board', 'biz-b']);
    await p.selectOption('[name=board]', 'biz-b');
    await fits(); await shot('12-area-board');
    await p.locator('dialog .primary').click();
    await p.keyboard.press('Escape');
    await p.getByText('Business secret').waitFor();
    assert.deepEqual(await areas(), ['life-b', 'biz-b']);
    assert.doesNotMatch(await page(), /Life secret/);
    assert.match(await p.innerText('#sync'), /biz-b/);
    await p.click('#talk');
    await p.getByText('Business secret post').waitFor();
    await shot('13-business');
    // A slow reply for the area just left never appears in the next one.
    await p.click('#tasks');
    await p.getByText('Business secret', {exact:true}).waitFor();
    let release;
    wait = {'life-b':new Promise(done => { release = done; })};
    await p.selectOption('#areas', {label:'Life'});
    assert.doesNotMatch(await page(), /secret/);
    await p.selectOption('#areas', {label:'Business'});
    await p.getByText('Business secret').waitFor();
    release();
    await p.waitForTimeout(150);
    assert.doesNotMatch(await page(), /Life secret/);
    wait = {};
    // A board the server no longer has shows a message, not another board's tasks.
    boards.boards = ['life-b'];
    delete live['biz-b'];
    asked = [];
    await p.reload();
    await p.getByText(/board “biz-b” isn’t set up/).waitFor();
    assert.deepEqual([...new Set(asked)], ['biz-b']);
    assert.doesNotMatch(await page(), /secret/);
    assert(await p.locator('#refresh').isVisible());
    await click('Area settings');
    await p.locator('[name=board]').waitFor();
    assert.deepEqual(await p.locator('[name=board] option').allInnerTexts(), ['No board', 'biz-b (not set up on this server)']);
    await p.selectOption('[name=board]', '');
    await click('Save area');
    await p.getByText(/No Crosswalk connected/).waitFor();
    assert.deepEqual(await areas(), ['life-b', undefined]);
    // The original area can be disconnected and stays that way.
    await p.selectOption('#areas', {label:'Life'});
    await click('Area settings');
    await p.locator('[name=board]').waitFor();
    await p.selectOption('[name=board]', '');
    await click('Save area');
    await p.reload();
    await p.getByText(/No Crosswalk connected/).waitFor();
    assert.doesNotMatch(await page(), /secret/);
    // Create a board without leaving the app.
    mine = {refused:false, boards:['old<b>'.slice(0,3), 'life-b']};
    await click('+ Add area');
    await p.fill('[name=name]', 'Side <b>Work</b>');
    await p.locator('[name=board]').waitFor();
    assert(!await p.locator('#new-board').isVisible());
    await p.selectOption('[name=board]', {label:'+ Create a new board'});
    const suggested = await p.inputValue('[name=newBoard]');
    assert.match(suggested, /^sidebworkb\d{4}$/);
    assert.match(await p.innerText('#new-board'), /private board[\s\S]*my Side <b>Work<\/b> team/);
    await fits(); await shot('14-create-board');
    // Problems are caught here before anything is sent.
    await p.fill('[name=newBoard]', 'Not ok');
    await click('Create board');
    assert.match(await p.innerText('#error'), /lowercase letters and digits/);
    await p.fill('[name=newBoard]', 'old');
    await click('Create board');
    assert.match(await p.innerText('#error'), /already have a board/);
    await p.fill('[name=newBoard]', 'side1');
    await p.fill('[name=name]', 'life');
    await click('Create board');
    assert.match(await p.innerText('#error'), /area already exists/);
    assert.deepEqual(sent, []);
    // A refusal keeps the form. Then it is created once, however often it is clicked.
    await p.fill('[name=name]', 'Side work');
    answer409 = 'Crosswalk didn’t accept that name. <b>Try</b> another one.';
    await click('Create board');
    await p.getByText('<b>Try</b> another one.').waitFor();
    assert.equal((await areas()).length, 2);
    answer409 = null;
    wait.create = new Promise(done => { release = done; });
    sent.length = 0;
    await click('Create board');
    assert(await p.getByRole('button', {name:'Creating board…'}).isDisabled());
    await p.press('[name=newBoard]', 'Enter');
    release();
    await p.getByText('Set up Side work').waitFor();
    wait = {};
    assert.deepEqual(sent, [{action:'create', board:'side1', area:'Side work'}]);
    await p.keyboard.press('Escape');
    await p.getByText('side1 tasks').waitFor();
    assert.equal((await areas())[2], 'side1');
    // An existing board from the account needs no file edit either.
    await p.selectOption('#areas', {label:'Business'});
    await click('Area settings');
    await p.locator('[name=board]').waitFor();
    assert.deepEqual(await p.locator('[name=board] option').allInnerTexts(), ['No board', 'life-b', 'old', '+ Create a new board']);
    await p.selectOption('[name=board]', 'old');
    await click('Save area');
    await p.getByText('old tasks').waitFor();
    assert.deepEqual(sent[1], {action:'use', board:'old', area:'Business'});
    // A key that can't create says why, and existing choices still work.
    mine = {refused:true, boards:[]};
    await click('+ Add area');
    await p.locator('#board').getByText(/may be read-only/).waitFor();
    assert.doesNotMatch(await p.innerText('#board'), /Create a new/);
    mine = null;
    await p.keyboard.press('Escape');
    // Without the original area, the others still change boards.
    await p.selectOption('#areas', {label:'Life'});
    await click('Area settings');
    await click('Remove area…');
    await click('Remove Life');
    assert.deepEqual(await p.locator('#areas option').allInnerTexts(), ['Business', 'Side work']);
    await p.selectOption('#areas', {label:'Side work'});
    await click('Area settings');
    await p.locator('[name=board]').waitFor();
    await p.selectOption('[name=board]', 'life-b');
    await click('Save area');
    await p.getByText('Life secret').waitFor();
    assert.deepEqual(await areas(), ['old', 'life-b']);
    await p.close();
    // Expected 404s for the missing board are logged by the browser.
    issues.splice(0, issues.length, ...issues.filter(i => !/40[49]/.test(i)));

    // Converting a saved setup.
    ({p, click, shot, fits, answer, saved} = await visit({'openstaff.areas.v1':legacy}));
    await fits(); await shot('6-convert-banner');
    assert(await p.locator('#add-agent').isDisabled() && await p.locator('#move').isDisabled());
    await click('Review my setup');
    assert.match(await p.innerText('#preview'), /Trainer · runs on Morning coach/);
    await click('Not now');
    assert.equal(await saved('openstaff.team.v2'), null);
    await click('Review my setup');
    await p.selectOption('[name=type0]', 'teammate');
    assert.match(await p.innerText('#preview'), /Morning coach · needs an assistant/);
    await p.fill('[name=host0]', 'dot');
    assert.match(await p.innerText('#preview'), /Morning coach · runs on Dot/);
    await fits(); await shot('7-convert');
    await click('Use this setup');
    assert.equal(await p.locator('.agent').count(), 3);
    assert.equal(await saved('openstaff.areas.v1'), legacy);
    await p.reload();
    assert.equal(await p.locator('.agent').count(), 3);
    await p.close();

    // Damaged data is left alone.
    ({p, click, shot, fits, answer, saved} = await visit({'openstaff.team.v2':'{'}));
    assert.match(await p.innerText('#warning'), /not been overwritten/);
    assert(await p.locator('#move').isDisabled());
    assert.equal(await saved('openstaff.team.v2'), '{');
    await p.close();
    assert.deepEqual(issues, []);
    console.log('Passed', width);
    await context.close();
  }
} finally { await browser.close(); }
