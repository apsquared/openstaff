// Clicks through the whole app in a real browser, using the made-up team. Run: npm run test:browser
// Needs Chrome or Chromium. Set CHROME=/path/to/chrome if it isn't found.
// Add words to run only the checks that mention them: npm run test:browser -- phone
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { asset, assets, types } from '../server/assets.mjs';
import { createApi } from '../server/app.mjs';
import { memoryStore } from '../server/store.mjs';
import { sampleCrosswalk, sampleSeen, sampleTeam } from '../server/sample.mjs';
import { openBrowser, nap } from './support/browser.mjs';

const browser = await openBrowser();
if (!browser) { console.log('SKIPPED: no Chrome found. Set CHROME=/path/to/chrome.'); process.exit(2); }
const only = process.argv.slice(2);
let api, sample, down = false, passed = 0, failed = 0;
const server = createServer(async (req, res) => {
  const path = req.url.split('?')[0];
  if (path.startsWith('/api/')) {
    if (down) return req.socket.destroy();
    const parts = []; for await (const p of req) parts.push(p);
    const answer = await api(new Request(`http://${req.headers.host}${req.url}`, {method:req.method, headers:req.headers, body:req.method === 'POST' ? Buffer.concat(parts) : undefined}));
    return res.writeHead(answer.status, Object.fromEntries(answer.headers)).end(await answer.text());
  }
  const name = path === '/' ? 'app/index.html' : path.slice(1);
  if (!assets.has(name)) return res.writeHead(404).end();
  res.writeHead(200, {'Content-Type':types[name.split('.').pop()], 'Cache-Control':'no-store'}).end(await asset(name));
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const home = `http://127.0.0.1:${server.address().port}/`, {js, click, type, key, until, text} = browser;
const wrote = () => sample.calls.filter(c => c.tool === 'post' || c.tool === 'tasks' && ['add','done','update','unblock'].includes(c.action));

async function check(name, run, {team = sampleTeam, key:has = 'fixture', width = 1360, height = 860, at = '', readOnly = false, joined, shared, unlisted, noNumbers, answering, empty} = {}) {
  if (only.length && !only.some(word => word.startsWith('!') ? !name.includes(word.slice(1)) : name.includes(word))) return;
  sample = sampleCrosswalk({readOnly, joined, shared, unlisted, noNumbers, answering, empty}); down = false;
  api = createApi({store:memoryStore(team && structuredClone(team), has), seen:sampleSeen, ...(has ? {call:sample.call} : {request:async (url, o) => { try { return Response.json({text:await sample.call(url.split('/').pop(), JSON.parse(o.body))}); } catch (e) { return new Response(null, {status:e.status}); } }})});
  await browser.size(width, height);
  await browser.cdp('Page.navigate', {url:'about:blank'}); await browser.cdp('Storage.clearDataForOrigin', {origin:home.slice(0, -1), storageTypes:'all'});
  try { await browser.go(home + at); await run(); assert.deepEqual(await browser.layout(), []); passed++; console.log('ok  ', name); }
  catch (error) { failed++; console.log('FAIL', name, '\n    ', error.message); }
}

try {
  await check('a new person sets up a team from nothing and lands in team chat', async () => {
    await until(`document.querySelector('h1').innerText === 'Which agents do you have?'`);
    assert.equal(await js(`document.querySelector('#next').disabled`), true);
    await click('Duet'); await click('Dot');
    await type('#own-agents', 'Hermes'); await click('Add'); await click('Choose roles');
    await click('Chief of staff'); await click('Marketing');
    await type('#own-roles', 'SEO/AEO'); await click('Add'); assert.equal(await js(`document.querySelector('#pick-seo').getAttribute('aria-pressed')`), 'true', 'a typed name with a slash finds the role we have'); assert(!(await text()).includes('SEO/AEO')); await click('SEO and AEO');
    await type('#own-roles', 'Gardener'); await js(`(e => { e.value = 'Personal'; e.dispatchEvent(new Event('change')); })(document.querySelector('#own-group'))`); await click('Add');
    await click('Match roles to agents'); await click('Gardener'); await click('Give Gardener to Hermes');
    assert.match(await text(), /Gardener is matched with Hermes\. You chose this\./);
    await click('Set up your team'); await until(`document.querySelector('.panel h2').innerText === 'Your boards'`); assert.equal(await js(`document.querySelector('.seat').id`), 'seat-openstaff', 'your boards come first');
    await type('#key', 'made-up-key'); await click('Save and set up');
    await until(`document.querySelector('#board-Work')?.value === 'crumbwork24' && document.querySelector('#board-Personal')?.value === 'crumbhome24'`, 'boards found by their descriptions');
    assert(!(await js('document.documentElement.outerHTML')).includes('made-up-key'), 'the key is not left on the page');
    assert.match(await text(), /Work: the bakery/, 'each board shows what it is for'); assert.equal(sample.calls.filter(c => c.tool === 'crosswalks').length, 0, 'boards you have are used, not made again'); await click('Next: set up Duet');
    for (const name of ['Duet','Dot','Hermes']) { assert.match(await js(`document.querySelector('[data-keep=paste-setup]').innerText`), /on my team[\s\S]*board \(crumb/); assert(!/make your board|two private/i.test(await text()), 'no agent is asked to make boards'); await click(name + ' is ready'); }
    await until(`document.querySelector('.panel h2').innerText === 'Final check'`); await until(`document.querySelector('#late')`); assert.match(await text(), /Not on Crosswalk yet: Gardener \(Hermes\)\./); assert.match(await text(), /Your agents are set up/); assert(!/Your team is ready/.test(await text()), 'not before Crosswalk shows it');
    await click('Open team chat'); await until(`document.querySelector('.log .post')`); assert(!/new text/.test(await text()));
  }, {team:null, key:''});

  await check('the page to connect an agent is a link', async () => {
    const links = `[...document.querySelectorAll('.panel li a')].map(a => [a.innerText, a.href, a.target, a.rel].join(' '))`, safe = '_blank noreferrer noopener';
    for (const [name, page] of [['Duet','crosswalk.to/agents/claude-duet'], ['Dot','crosswalk.to/agents/dots'], ['Grok','grok.com/connectors'], ['Codex','crosswalk.to/agents/codex'], ['Muse',''], ['Claude Code','']]) {
      await js(`document.querySelector('#seat-${name === 'Claude Code' ? 'claude' : name.toLowerCase()}').click()`); await until(`document.querySelector('.panel h2').innerText === 'Set up ${name}'`);
      assert.deepEqual(await js(links), page ? [`${page} https://${page} ${safe}`] : [], name);
    }
  }, {team:{...sampleTeam, agents:['duet','dot','grok','codex','muse','claude'], roles:['chief','research','marketing','developer','reviewer','assistant'], match:{chief:'dot', research:'grok', marketing:'duet', developer:'codex', reviewer:'claude', assistant:'muse'}, done:{}}, at:'#/setup/connect'});

  await check('setup is still there after a reload', async () => {
    await click('Chief of staff'); await nap(100); await browser.go('about:blank').catch(() => {}); await browser.go(home + '#/setup/roles');
    assert.equal(await js(`document.querySelector('#pick-chief').getAttribute('aria-pressed')`), 'false');
  }, {at:'#/setup/roles'});

  await check('after a change, agents with old text are flagged until you paste the new one', async () => {
    assert(!/new text/.test(await text())); await click('Reviewer'); await click('Match roles to agents'); await click('Update 5 agents');
    await until(`document.querySelector('h1').innerText.endsWith('need new text')`); assert.equal(await js(`[...document.querySelectorAll('.tick.due circle')].filter(c => c.getBoundingClientRect().width > 15).length`), 5, 'the yellow marks can be seen');
    await browser.go('about:blank').catch(() => {}); await browser.go(home + '#/chat/Work/general'); await click('5 agents need new text');
    for (const [name, who = name] of [['Duet'],['Muse','Calendar assistant'],['Muse','Travel'],['Dot'],['Grok'],['Codex']]) {
      await until(`document.querySelector('.panel h2').innerText === 'Update ${name}' && document.querySelector('#ready').innerText === '${who} has the new text'`); assert.match(await js(`document.querySelector('[data-keep=paste-setup]').innerText`), /^This replaces the setup text[\s\S]*Reviewer/);
      assert.deepEqual(await browser.layout(), []); await click(who + ' has the new text');
    }
    await until(`document.querySelector('h1').innerText === 'Your agents are set up'`); assert.equal(await js(`document.querySelectorAll('.seat:not(#seat-check) .tick.due').length`), 0); await until(`document.querySelector('#late')?.innerText.includes('Reviewer')`);
  }, {at:'#/setup/roles'});

  await check('a key is all it takes: with no boards, openstaff makes them', async () => {
    const made = () => sample.calls.filter(c => c.tool === 'crosswalks');
    await until(`document.querySelector('#key')`); assert.match(await text(), /If you don’t have any, it makes private ones/); assert.equal(made().length, 0);
    await type('#key', 'made-up-key'); await click('Save and set up'); await until(`/^samplework/.test(document.querySelector('#board-Work')?.value) && /^samplepersonal/.test(document.querySelector('#board-Personal')?.value)`);
    assert.deepEqual(made().map(c => c.visibility), ['private','private']); await js(`document.querySelector('#seat-check').click()`); await until(`document.querySelector('#keep-apart')`);
    assert.equal(await js(`[...document.querySelectorAll('.others input')].filter(x => x.checked).length`), 0, 'a new board starts with only your team');
    await click('Keep the boards apart'); await until(`document.querySelector('.panel').innerText.includes('Done. Each board is now limited')`);
    const lists = sample.calls.filter(c => c.rooms?.only).map(c => c.rooms.only); assert.deepEqual(lists.map(x => x.length), [5, 3]); assert(lists.every(x => x.includes('openstaff') && !x.includes('Oven timer')));
  }, {team:{...sampleTeam, boards:{}}, key:'', empty:true, at:'#/setup/openstaff'});

  await check('new boards for a fresh start, as often as you like', async () => {
    const now = () => js(`document.querySelector('#board-Work').value + ' ' + document.querySelector('#board-Personal').value`), made = () => sample.calls.filter(c => c.tool === 'crosswalks').length;
    await click('Use different boards'); await until(`document.querySelector('#new-boards')`); assert.match(await text(), /Your current ones stay on Crosswalk/); let before = await now();
    for (const count of [2, 4]) {
      await click('Make new boards'); await until(`document.querySelector('#new-boards')?.innerText === 'Make new boards' && document.querySelector('#board-Work').value + ' ' + document.querySelector('#board-Personal').value !== '${before}'`);
      const next = await now(); assert.match(next, /^samplework\d{4} samplepersonal\d{4}$/); assert(!next.split(' ').some(x => before.includes(x))); assert.equal(made(), count); before = next;
    }
    assert(await js(`[...document.querySelectorAll('#board-Work option')].some(o => o.value === 'crumbwork24')`), 'you can go back'); await until(`document.querySelector('h1').innerText.endsWith('need new text')`);
  }, {at:'#/setup/openstaff'});

  await check('if new boards can’t be made, you keep the ones you have', async () => {
    await click('Use different boards'); await until(`document.querySelector('#new-boards')`); await click('Make new boards'); await until(`document.querySelector('.panel [role=alert]')`);
    assert.match(await text(), /read-only[\s\S]*still using the same boards/); assert.equal(await js(`document.querySelector('#board-Work').value`), 'crumbwork24'); browser.errors.length = 0;
  }, {readOnly:true, at:'#/setup/openstaff', width:390, height:844});

  await check('on boards you already had, others stay unless you uncheck them', async () => {
    await until(`document.querySelector('#other-Personal-0')`); assert.equal(await js(`document.querySelectorAll('.others input:checked').length`), 2); assert.deepEqual(await browser.layout(), []);
    await js(`document.querySelector('#other-Personal-0').click()`); await click('Keep the boards apart'); await until(`document.querySelector('.panel').innerText.includes('Done. Each board is now limited')`);
    assert.deepEqual(sample.calls.filter(c => c.rooms?.only).map(c => c.rooms.only.includes('Oven timer')), [true, false]);
    await click('Check again'); await until(`document.querySelector('.panel').innerText.includes('Done. Each board is limited')`); assert.equal(await js(`document.querySelector('#keep-apart')`), null);
    await js(`document.querySelector('#other-Work-0').click()`); await click('Remove the unchecked agents'); await until(`document.querySelector('.panel').innerText.includes('is now limited')`); assert(!sample.calls.filter(c => c.rooms?.only).at(-2).rooms.only.includes('Oven timer'));
  }, {at:'#/setup/check'});

  await check('phone: who else can use each board', async () => { await until(`document.querySelector('#other-Work-0')`); }, {width:390, height:844, at:'#/setup/check'});

  await check('a role that shares a number gets its own with the same button', async () => {
    await until(`document.querySelector('#sharing')`); assert.match(await text(), /Travel \(Muse\) doesn’t have its own number yet, and gets one/); assert(!sample.calls.some(c => c.action === 'number' || c.rooms?.only || c.rooms?.agent), 'not before you press it');
    await click('Keep the boards apart'); await until(`document.querySelector('.panel').innerText.includes('Done. Each board is now limited')`); assert.deepEqual(sample.calls.filter(c => c.action === 'number').map(c => c.name), ['Travel (Muse)']);
  }, {shared:{'Travel (Muse)':'Calendar assistant (Muse)'}, at:'#/setup/check'});

  await check('if Crosswalk gives no number, it says so', async () => {
    await until(`document.querySelector('#sharing')`); await click('Keep the boards apart'); await until(`document.querySelector('.panel [role=alert]')?.innerText.includes('Travel (Muse) didn’t get its own number. Crosswalk said: Only its own app can do that.')`);
    assert.equal(sample.calls.filter(c => c.rooms?.agent).length, 5); assert(!sample.calls.some(c => c.rooms?.only));
  }, {shared:{'Travel (Muse)':'Calendar assistant (Muse)'}, noNumbers:true, at:'#/setup/check', width:390, height:844});

  await check('one missing role doesn’t hold up the others', async () => {
    await until(`document.querySelector('#late')`); assert.match(await text(), /Not on Crosswalk yet: Reviewer/); await click('Keep the boards apart'); await until(`document.querySelector('.panel').innerText.includes('Done for the roles that have joined')`);
    assert.equal(sample.calls.filter(c => c.rooms?.agent).length, 6); assert(!sample.calls.some(c => c.rooms?.only));
    assert.match(await js(`document.querySelector('.checks').innerText`), /Hasn’t joined Crosswalk yet[\s\S]*Join Crosswalk as “Reviewer/); await click('Ask 6 roles'); await until(`document.querySelector('.panel').innerText.includes('Asked 6 roles.')`);
  }, {team:{...sampleTeam, roles:[...sampleTeam.roles, 'reviewer']}, at:'#/setup/check', width:390, height:844});

  await check('before anyone joins, the check waits quietly', async () => {
    await until(`document.querySelector('.panel').innerText.includes('None of your roles have joined Crosswalk yet')`); assert.match(await text(), /Come back to it once your agents are set up/); assert.equal(await js(`document.querySelectorAll('.checks, #roll-call, #keep-apart').length`), 0);
  }, {team:{...sampleTeam, roles:['reviewer'], done:{}, boards:{Work:'crumbwork24'}}, at:'#/setup/check'});

  await check('the roll call names who is set up wrong, and what to tell them', async () => {
    const list = () => js(`document.querySelector('.checks').innerText`), done = async wrong => { for (const board of ['crumbwork24','crumbhome24']) { await sample.call('tasks', {action:'list', crosswalk:board}); for (const t of JSON.parse(await sample.call('tasks', {action:'list', crosswalk:board})).open.filter(t => t.title.startsWith('Roll call'))) await sample.call('tasks', {action:'done', id:t.id, note:`Name: ${t.for}\nMission: Help out\nChecks in: Every hour`, agent:t.for === wrong ? 'Claude' : t.for}); await sample.call('tasks', {action:'list', crosswalk:board}); } };
    await until(`document.querySelector('#other-Work-0')`); await js(`document.querySelector('#other-Work-0').click()`);
    await until(`document.querySelector('#roll-call')`); assert.equal(wrote().length, 0, 'nobody is asked before you press it'); await js(`document.querySelector('#roll-call').click()`); await until(`document.querySelector('.panel').innerText.includes('Asked 6 roles.')`);
    assert.equal(wrote().length, 6); assert.match(await list(), /Hasn’t answered yet/); assert.equal(await js(`document.querySelector('#other-Work-0').checked`), false, 'your choice stays');
    await click('Keep the boards apart'); await until(`document.querySelector('.panel').innerText.includes('Done. Each board is now limited')`); assert(!/The button above/.test(await list()));
    await done('Marketing (Duet)'); await click('Look for answers'); await until(`document.querySelector('.checks').innerText.includes('Answered as Claude')`); assert.match(await list(), /Always sign as “Marketing \(Duet\)”/); assert.deepEqual(await browser.layout(), []);
    await click('Ask 1 role'); await until(`document.querySelector('.panel').innerText.includes('Asked 1 role.')`); await done(''); await click('Look for answers'); await until(`document.querySelector('.panel').innerText.includes('Every role has joined with its own name and number')`); assert.equal(await js(`document.querySelectorAll('.checks .tick.on').length`), 6);
    assert.equal(await js(`document.querySelector('h1').innerText`), 'Your team is ready'); assert.match(await js(`document.querySelector('#seat-check').innerText`), /All 6 roles confirmed/);
  }, {at:'#/setup/check'});

  await check('if the boards can’t be limited, it says why and offers text to paste', async () => {
    await until(`document.querySelector('#keep-apart')`); await click('Keep the boards apart'); await until(`document.querySelector('[data-keep=paste-rules]')`); assert.match(await text(), /read-only/); assert.match(await js(`document.querySelector('[data-keep=paste-rules]').innerText`), /wait for my yes/); browser.errors.length = 0;
  }, {readOnly:true, at:'#/setup/check'});

  await check('openstaff makes the boards you don’t have, under Your boards', async () => {
    await until(`document.querySelector('#make-boards')`); assert.equal(await js(`document.querySelector('#make-boards').innerText`), 'Make a private Personal board'); assert.equal(sample.calls.filter(c => c.tool === 'crosswalks').length, 0, 'not before you press it');
    await click('Make a private Personal board'); await until(`/^samplepersonal/.test(document.querySelector('#board-Personal').value)`); await until(`document.querySelector('.panel').innerText.includes('Personal: tasks and messages')`);
    assert.equal(await js(`document.querySelector('.panel h2').innerText`), 'Your boards', 'stays here'); assert.equal(await js(`document.querySelector('#board-Work').value`), 'crumbhome24'); assert.equal(sample.calls.filter(c => c.tool === 'crosswalks').length, 1);
  }, {team:{...sampleTeam, done:{}, boards:{Work:'crumbhome24'}}, at:'#/setup/connect'});

  await check('if a board can’t be made, it says why and offers another way', async () => {
    await until(`document.querySelector('#make-boards')`); await click('Make a private Personal board'); await until(`document.querySelector('[data-keep=paste-request]')`); assert.match(await text(), /read-only/); browser.errors.length = 0;
  }, {team:{...sampleTeam, done:{}, boards:{Work:'crumbhome24'}}, at:'#/setup/connect', readOnly:true, width:390, height:844});

  await check('an agent with separate chats gets each role’s text on its own', async () => {
    const words = () => js(`document.querySelector('[data-keep=paste-setup]').innerText`), marks = () => js(`document.querySelectorAll('.texts .tick.on').length`);
    await click('Set up your team'); await until(`document.querySelector('.panel h2').innerText === 'Set up Duet'`);
    assert.equal(await js(`document.querySelectorAll('.texts button').length`), 2); assert.match(await words(), /Your role: Marketing\n/); assert(!/Your role: SEO/.test(await words())); assert.deepEqual(await browser.layout(), []);
    await js(`document.querySelector('#text-seo').click()`); assert.match(await words(), /Your role: SEO and AEO\n/); await click('SEO and AEO is ready');
    await until(`document.querySelector('#ready').innerText === 'Marketing is ready'`); assert.equal(await marks(), 1); assert.match(await text(), /0 of 2 ready/);
    await browser.go('about:blank').catch(() => {}); await browser.go(home + '#/chat/Work/general'); await click('Finish setting up Duet');
    await until(`document.querySelector('#ready')?.innerText === 'Marketing is ready'`); assert.equal(await marks(), 1, 'what you marked is still there'); await click('Marketing is ready');
    await until(`document.querySelector('.panel h2').innerText === 'Set up Dot'`); assert.equal(await js(`document.querySelector('.texts')`), null); assert.match(await words(), /Your role: Chief of staff/);
    await js(`document.querySelector('#seat-duet').click()`); await click('Set up Marketing again'); await until(`document.querySelector('#ready').innerText === 'Marketing is ready'`); assert.equal(await marks(), 1);
  }, {team:{...sampleTeam, agents:['duet','dot'], roles:['chief','marketing','seo'], match:{seo:'duet'}, done:{}}, at:'#/setup/match'});

  await check('an older setup, with several roles in one chat, is asked to split them', async () => {
    await click('Muse needs new text'); await until(`document.querySelector('.panel h2').innerText === 'Update Muse'`);
    assert.match(await text(), /Each role now gets its own side chat in Muse/); await click('Calendar assistant has the new text'); await until(`document.querySelector('#ready').innerText === 'Travel has the new text'`);
    assert.match(await text(), /a side chat that’s only for Travel/); await click('Travel has the new text'); await until(`document.querySelector('h1').innerText === 'Your agents are set up'`);
  }, {team:{...sampleTeam, done:{duet:true, muse:true, dot:true, grok:true, codex:true}}, at:'#/chat/Work/general'});

  await check('the final check says what is left, from any row', async () => {
    await js(`document.querySelector('#seat-muse').click()`); await until(`/Your boards aren’t limited to your team yet/.test(document.querySelector('#seat-check').innerText)`);
    assert.equal(await js(`document.querySelector('h1').innerText`), 'Your agents are set up'); await js(`document.querySelector('#seat-openstaff').click()`); await click('Next: final check'); await until(`document.querySelector('#keep-apart')`);
  }, {at:'#/setup/connect'});

  await check('phone: what you open shows right under its row, and in view', async () => {
    for (const id of ['openstaff','codex','duet','check']) { await js(`document.querySelector('#seat-${id}').click()`); await nap(50);
      assert(await js(`document.querySelector('#seat-${id}').nextElementSibling.matches('.panel')`)); const top = await js(`document.querySelector('#seat-${id}').getBoundingClientRect().top`); assert(top >= 0 && top < 844 * .75, id + ' at ' + top); assert.deepEqual(await browser.layout(), []); }
  }, {width:390, height:844, at:'#/setup/connect'});

  await check('phone: one text for each role', async () => {
    await js(`document.querySelector('#seat-muse').click()`); await js(`document.querySelector('#text-travel').click()`); await until(`document.querySelector('#text-travel').getAttribute('aria-pressed') === 'true'`);
  }, {width:390, height:844, team:{...sampleTeam, done:{}}, at:'#/setup/connect'});

  await check('change what a role does, then go back to our answers', async () => {
    const words = () => js(`document.querySelector('[data-keep=paste-setup]').innerText`), box = id => js(`document.querySelector('#job-${id}').value`);
    await js(`document.querySelector('#seat-dot').click()`); await until(`document.querySelector('#edit-chief')`); await js(`document.querySelector('#edit-chief').click()`);
    assert.equal(await js(`document.querySelectorAll('.answer textarea').length`), 7); assert.match(await box('mission'), /^Keep track/); assert.deepEqual(await browser.layout(), []);
    await js(`document.querySelector('#job-mission').select()`); await type('#job-mission', 'Run my week.');
    await js(`document.querySelector('#seat-duet').click()`); await js(`document.querySelector('#seat-dot').click()`); assert.match(await text(), /You have unsaved changes/); assert(!/Run my week/.test(await words()));
    await js(`document.querySelector('#edit-chief').click()`); assert.equal(await box('mission'), 'Run my week.'); await click('Save');
    await until(`document.querySelector('h1').innerText === 'Dot needs new text'`); assert.match(await words(), /Mission: Run my week\./); assert.match(await text(), /1 answer changed by you/);
    await browser.go('about:blank').catch(() => {}); await browser.go(home + '#/setup/connect'); assert.match(await words(), /Run my week/);
    await js(`document.querySelector('#edit-chief').click()`); await click('Use our answers'); assert.match(await box('mission'), /^Keep track/); await click('Save');
    await until(`document.querySelector('h1').innerText === 'Your agents are set up'`);
  }, {at:'#/setup/connect'});

  await check('phone: change what a role does', async () => {
    await js(`document.querySelector('#seat-dot').click()`); await js(`document.querySelector('#edit-chief').click()`); await until(`document.querySelector('#job-good')`);
  }, {width:390, height:844, at:'#/setup/connect'});

  await check('phone: the reminder shows under your topics and opens the update', async () => {
    await click('5 agents need new text'); await until(`document.querySelector('.panel h2').innerText === 'Update Duet'`);
  }, {width:390, height:844, team:{...sampleTeam, roles:[...sampleTeam.roles, 'reviewer']}});

  await check('chat: read, name someone with @, and send', async () => {
    await until(`document.querySelector('.log .post')`);
    await type('#message', '@dev'); await until(`!document.querySelector('.picker').hidden`); await key('Enter');
    assert.equal(await js(`document.querySelector('#message').value`), '@Developer ');
    await type('#message', 'can you check the hours?'); assert.match(await js(`document.querySelector('.hint').innerText`), /^Goes to Developer\. Reads it when you open Codex and say “Check Crosswalk”\.$/);
    await key('Enter'); await until(`document.querySelector('.hint').innerText.startsWith('Sent to Developer')`);
    assert.deepEqual(wrote().map(c => [c.crosswalk, c.for, c.brief]), [['crumbwork24/website','Developer (Codex)','@Developer can you check the hours?']]);
    assert.match(await js(`document.querySelector('.log').innerText`), /can you check the hours\?\s+Not read yet\./);
    assert.equal(await js(`document.querySelector('#message').value`), '');
  }, {at:'#/chat/Work/website'});

  await check('a message with no name goes to everyone', async () => {
    const hint = `document.querySelector('.hint').innerText`; await until(`document.querySelector('.log .post')`);
    assert.equal(await js(hint), 'Goes to everyone on your team. Only Chief of staff starts right away. Use @ to pick one agent.'); assert.equal(await js(`document.querySelector('#message').placeholder`), 'Message everyone');
    await type('#message', 'We open at 8 tomorrow'); await key('Enter'); await until(`${hint} === 'Sent to everyone. Chief of staff starts right away. Researcher and Marketing read it when they next check. Developer reads it when you open it and say “Check Crosswalk”.'`);
    assert.deepEqual(wrote().map(c => [c.crosswalk, c.for.length, c.brief]), [['crumbwork24/website', 4, 'We open at 8 tomorrow']]);
    assert.doesNotMatch(await js(`[...document.querySelectorAll('.log .post')].at(-1).innerText`), /@|Not read yet/);
  }, {at:'#/chat/Work/website'});

  await check('phone: a message to everyone says who it couldn’t reach', async () => {
    const hint = `document.querySelector('.hint').innerText`; await until(`document.querySelector('.log .post')`);
    await type('#message', 'Hello all'); await click('Send'); await until(`${hint}.startsWith('Sent to 3 of 4 roles.')`); assert.match(await js(hint), /Marketing hasn’t joined Crosswalk yet\.$/);
  }, {width:390, height:844, unlisted:['Marketing (Duet)'], at:'#/chat/Work/general'});

  await check('Shift+Enter makes a new line instead of sending', async () => {
    await until(`document.querySelector('.log .post')`); await type('#message', 'one'); await key('Enter', {modifiers:8}); await type('#message', 'two');
    assert.equal(await js(`document.querySelector('#message').value`), 'one\ntwo'); assert.equal(wrote().length, 0);
  }, {at:'#/chat/Work/general'});

  await check('Read more opens the whole message', async () => {
    await until(`document.querySelector('#read-g3')`); await js(`document.querySelector('#read-g3').click()`);
    await until(`document.querySelector('.words.more')`); assert.match(await text(), /Developer has the gluten-free order page next/);
  }, {at:'#/chat/Work/general'});

  await check('a quiet refresh leaves the page alone, and new messages show up by themselves', async () => {
    await until(`document.querySelector('.log .post')`); await js(`document.querySelector('.log .post').dataset.same = '1'; Date.now = (n => () => n() + 60000)(Date.now.bind(Date)); document.dispatchEvent(new Event('visibilitychange'))`);
    await nap(400); assert.equal(await js(`document.querySelector('.log .post').dataset.same`), '1');
    await sample.call('post', {crosswalk:'crumbwork24/website', brief:'One more thing', body:'One more thing'}); await sample.call('read', {action:'all', crosswalk:'crumbwork24'}); await nap(8200);   // One look passes before lists catch up.
    await js(`Date.now = (n => () => n() + 60000)(Date.now); document.dispatchEvent(new Event('visibilitychange'))`); await until(`document.querySelector('.log').innerText.includes('One more thing')`);
  }, {at:'#/chat/Work/website'});

  await check('unread topics are bold until you open them', async () => {
    const bold = t => js(`document.querySelector('#topic-${t}').classList.contains('fresh')`);
    await until(`document.querySelector('#topic-website')`); assert.equal(await bold('website'), true); assert.equal(await bold('agents'), false);
    await click('website, new messages'); await until(`location.hash.endsWith('website')`); assert.equal(await bold('website'), false);
    await click('reviews, new messages'); assert.equal(await bold('website'), false);
  }, {at:'#/chat/Work/newsletter'});

  await check('a new topic starts with your first message', async () => {
    await until(`document.querySelector('.log .post')`); await click('New topic'); await type('#topic-name', 'Spring Menu!'); await key('Enter');
    await until(`location.hash === '#/chat/Work/spring-menu' && document.body.innerText.includes('Send the first one to start this topic')`);
    await type('#message', 'Any ideas?'); await click('Send'); await until(`document.querySelector('.log .post')`);
    assert.equal(wrote()[0].crosswalk, 'crumbwork24/spring-menu');
  }, {at:'#/chat/Work/general'});

  await check('approve from the chat link, and the task moves to Done', async () => {
    await click('See it in Tasks'); await until(`document.querySelector('.lane.you article')`); await click('Approve');
    await until(`document.querySelector('.lane.done').innerText.includes('Approve the newsletter draft')`);
    assert.deepEqual(wrote().map(c => [c.id, c.note, c.verdict]), [['t3','Approve','approved']]); assert.match(await text(), /Nothing needs you right now/);
  }, {at:'#/chat/Work/newsletter'});

  await check('ask for changes goes back to the agent with your words', async () => {
    await click('Ask for changes'); await type('#fix', 'Shorter, please'); await click('Send back to Marketing');
    await until(`document.querySelector('.lane.agents').innerText.includes('Write the newsletter draft')`);
    assert.deepEqual(wrote().map(c => [c.action, c.id, c.details.split('\n').at(-1)]), [['update','t2','Changes asked for: Shorter, please']]);
  }, {at:'#/tasks/Work'});

  await check('add a task', async () => {
    await click('Add a task'); await type('#job-title', 'Order more flour'); await js(`(e => { e.value = 'Researcher (Grok)'; e.dispatchEvent(new Event('change')); })(document.querySelector('#job-to'))`); await click('Add');
    await until(`document.querySelector('.lane.agents').innerText.includes('Order more flour')`); assert.deepEqual(wrote().map(c => [c.title, c.for]), [['Order more flour','Researcher (Grok)']]);
  }, {at:'#/tasks/Work'});

  await check('open a card to see its steps, then go to its topic', async () => {
    await until(`document.querySelector('#job-t3')`); await js(`document.querySelector('#job-t3').click()`);
    assert.match(await js(`document.querySelector('.trail').innerText`), /Researcher[\s\S]*Marketing[\s\S]*You/); await click('Open #newsletter'); await until(`location.hash === '#/chat/Work/newsletter'`);
  }, {at:'#/tasks/Work'});

  await check('the roll call page asks every role, then shows who they are, their mission and how often they check in', async () => {
    const card = id => js(`document.querySelector('#roll-${id}').innerText`);
    await click('Roll call'); await until(`document.querySelectorAll('.cards li').length === 6`); assert.match(await card('chief'), /Not asked yet[\s\S]*Crosswalk sees\s+Starts right away/); assert.equal(wrote().length, 0, 'nobody is asked before you press it');
    await click('Take roll call'); await until(`document.querySelector('[role=status]')?.innerText.includes('Asked 6 roles.')`); assert.equal(wrote().length, 6); assert.match(await card('developer'), /Asked, no answer yet[\s\S]*Check Crosswalk and do your roll call task/); assert.equal(await js(`document.querySelector('#take-roll')`), null, 'nobody left to ask');
    await nap(8200); await browser.go('about:blank').catch(() => {}); await browser.go(home + '#/roll'); await until(`document.querySelector('.sheet').innerText.includes('3 of 6 roles have answered in full.')`);
    assert.match(await card('research'), /Answered [\s\S]*Mission\s+Find answers I can rely on\.\s+Checks in\s+Every 10 minutes\s+Crosswalk sees\s+Checks about every 10 minutes\./); assert(!/You gave it/.test(await card('research')));
    assert(!/\nName\n/.test(await card('research'))); assert.equal(await js(`document.querySelector('#take-roll')`), null, 'the rest have been asked');
    assert.match(await card('marketing'), /You gave it: Help the right people hear/, 'a mission that differs shows yours'); assert.match(await card('travel'), /no answer yet/);
  }, {at:'#/chat/Work/general', answering:true});

  await check('a role that only reads when opened shows what to tell it, and copies it without writing anything', async () => {
    const card = id => js(`document.querySelector('#roll-${id}').innerText`);
    await until(`document.querySelectorAll('.cards li').length === 6 && document.querySelectorAll('.gap').length === 3`); assert.match(await text(), /3 of 6 read the board only when you open them\./);
    assert.match(await card('developer'), /Doesn’t check by itself[\s\S]*Set up an automation[\s\S]*“Developer \(Codex\)”, only on my Work board \(crumbwork24\)/); assert.match(await card('travel'), /Muse may ask you to approve each check/);
    for (const id of ['chief','research','marketing']) assert(!/Doesn’t check by itself/.test(await card(id)), id);
    await js(`document.querySelector('#roll-developer-copy-0').click()`); await until(`/Copied|Select the text/.test(document.querySelector('#roll-developer-copy-0').innerText)`); assert.equal(wrote().length, 0);
  }, {at:'#/roll'});

  for (const width of [1360, 390]) await check(`a role you start yourself stops showing that note, also after a reload, and you can bring it back at ${width}`, async () => {
    const card = id => js(`document.querySelector('#roll-${id}').innerText`), gaps = n => until(`document.querySelectorAll('.cards li').length === 6 && document.querySelectorAll('.gap').length === ${n}`), focused = () => js('document.activeElement.id');
    await gaps(3); await js(`document.querySelector('#roll-travel-mine').click()`); await gaps(2);
    assert.match(await card('travel'), /You start this one yourself\.\s+Show the note again/); assert(!/Doesn’t check by itself/.test(await card('travel'))); assert.match(await card('developer'), /Doesn’t check by itself/, 'only that role'); assert.equal(await focused(), 'roll-travel-note'); assert.deepEqual(await browser.layout(), []);
    await browser.go('about:blank').catch(() => {}); await browser.go(home + '#/roll'); await gaps(2); assert.match(await card('travel'), /You start this one yourself/);
    await js(`document.querySelector('#roll-travel-note').click()`); await gaps(3); assert.equal(await focused(), 'roll-travel-mine'); assert.match(await card('travel'), /Doesn’t check by itself/); assert.equal(wrote().length, 0);
  }, {at:'#/roll', width, height:844});

  for (const width of [1360, 390]) await check(`once you’ve pasted that text, the note clears and says what it’s waiting for at ${width}`, async () => {
    const card = id => js(`document.querySelector('#roll-${id}').innerText`), gaps = n => until(`document.querySelectorAll('.cards li').length === 6 && document.querySelectorAll('.gap').length === ${n}`), focused = () => js('document.activeElement.id');
    await gaps(3); await js(`document.querySelector('#roll-travel-told').click()`); await gaps(2);
    assert.match(await card('travel'), /You gave it the text on [A-Z][a-z]{2} \d+\. Crosswalk hasn’t seen it check by itself yet\.\s+Show the text again/); assert.match(await card('developer'), /Doesn’t check by itself/, 'only that role'); assert.equal(await focused(), 'roll-travel-note'); assert.deepEqual(await browser.layout(), []);
    await browser.go('about:blank').catch(() => {}); await browser.go(home + '#/roll'); await gaps(2); assert.match(await card('travel'), /You gave it the text/); assert(!/new text/.test(await js(`document.querySelector('.team > nav').innerText`)), 'its setup text is still fine');
    await js(`document.querySelector('#roll-travel-note').click()`); await gaps(3); assert.equal(await focused(), 'roll-travel-told'); assert.equal(wrote().length, 0);
  }, {at:'#/roll', width, height:844});

  await check('if that choice can’t be saved, it says so and the note stays', async () => {
    await until(`document.querySelector('#roll-travel-mine')`); down = true; await js(`document.querySelector('#roll-travel-mine').click()`); await until(`document.querySelector('.roll [role=alert]')`);
    assert.match(await text(), /openstaff isn’t running/); assert(await js(`Boolean(document.querySelector('#roll-travel-mine'))`)); browser.errors.length = 0;
  }, {at:'#/roll'});

  await check('if a roll call can’t be taken, it says why', async () => {
    await until(`document.querySelector('#take-roll')`); await click('Take roll call'); await until(`document.querySelector('.roll [role=alert]')`); assert.match(await text(), /read-only/); browser.errors.length = 0;
  }, {at:'#/roll', readOnly:true, width:390, height:844});

  await check('a team rule is told to everyone, answered, and taken out again', async () => {
    const sheet = () => js(`document.querySelector('.sheet').innerText`), rule = 'Sharing drafts with teammates never needs my yes.';
    await click('Team rules'); await until(`document.querySelector('#rule')`); assert.match(await sheet(), /No rules yet/); assert.equal(sample.calls.filter(c => 'pinned' in c).length, 0);
    await click('Tell everyone'); assert.equal(wrote().length, 0, 'an empty rule goes nowhere'); await type('#rule', rule); await click('Tell everyone');
    await until(`document.querySelector('[role=status]')?.innerText.includes('Told 6 roles.')`); assert.equal(wrote().length, 6); assert.equal(sample.calls.filter(c => 'pinned' in c).length, 2); assert.equal(await js(`document.querySelector('#rule').value`), '');
    assert.match(await sheet(), /0 of 6 roles have said yes/); assert.equal(await js(`document.querySelector('[id^=tell-]')`), null, 'nobody left to tell');
    await click('Tasks'); assert(!(await sheet()).includes(rule), 'rules don’t crowd the tasks');
    await nap(8200); await browser.go('about:blank').catch(() => {}); await browser.go(home + '#/rules'); await until(`document.querySelector('.sheet').innerText.includes('3 of 6 roles have said yes.')`); assert.match(await sheet(), /Travel \(Muse\)\s+Told, no answer yet/);
    await click('Take out'); assert.match(await sheet(), /keep following it until you announce something else/); await click('Take it out'); await until(`document.querySelector('.sheet').innerText.includes('No rules yet')`); assert.match(await sheet(), /Closed the 3 tasks nobody had answered/); assert.deepEqual([wrote().length, wrote().slice(6).every(c => c.action === 'done')], [9, true]);
  }, {at:'#/chat/Work/general', answering:true});

  await check('if a rule can’t be sent, it says why and stays to try again', async () => {
    await until(`document.querySelector('#rule')`); await type('#rule', 'Be brief.'); await click('Tell everyone'); await until(`document.querySelector('.rules [role=alert]')`); assert.match(await text(), /read-only/); await until(`document.querySelector('#tell-0')`); assert.match(await text(), /Tell the 6 who haven’t been told/); browser.errors.length = 0;
  }, {at:'#/rules', readOnly:true, width:390, height:844});

  await check('Work and Personal stay apart', async () => {
    await click('Personal, something needs you'); await until(`document.querySelector('#topic-march-trip')`); await until(`document.querySelector('.log .post')`);
    assert(!/newsletter|Marketing/.test(await text())); await click('Tasks'); assert.match(await text(), /Stuck\. The train site is down\./);
    assert.match(await js(`document.querySelector('.lane.you').innerText`), /Travel is stuck and may need you/); await click('Answer'); await type('#fix', 'Use last year’s times.'); await click('Send to Travel');
    await until(`document.querySelector('.lane.agents').innerText.includes('Compare the train and the car')`); assert.deepEqual(wrote().map(c => c.action ?? c.for), ['Travel (Muse)','unblock']);
  }, {at:'#/chat/Work/general'});

  await check('if sending fails, your message stays and the reason shows', async () => {
    await until(`document.querySelector('.log .post')`); await type('#message', 'Hello?'); await click('Send');
    await until(`document.querySelector('.hint.bad')`); assert.match(await js(`document.querySelector('.hint').innerText`), /read-only/); assert.equal(await js(`document.querySelector('#message').value`), 'Hello?');
  }, {at:'#/chat/Work/general', readOnly:true});

  await check('if the app stops, it says so and recovers', async () => {
    await until(`document.querySelector('.log .post')`); await type('#message', 'Hello?'); down = true; await click('Send'); await until(`document.querySelector('.hint.bad')`);
    assert.match(await text(), /isn’t running/); down = false; await click('Send'); await until(`document.querySelector('.hint').innerText.startsWith('Sent')`); assert.equal(wrote().length, 1);
    browser.errors.length = 0;   // The dropped connection itself is logged by the browser.
  }, {at:'#/chat/Work/general'});

  await check('a missing board points to Team setup', async () => {
    await until(`document.querySelector('.log .warn')`); assert.match(await text(), /can’t see a board called gone/); await js(`document.querySelector('.log .warn a').click()`); await until(`document.querySelector('#board-Work')`);
    await nap(600); browser.errors.length = 0;   // Setup asks about the missing board too, and that answer can come in late.
  }, {team:{...sampleTeam, boards:{Work:'gone'}}, at:'#/chat/Work/general'});

  await check('the dashboard shows the whole team, replays real messages and writes nothing', async () => {
    await click('Dashboard'); await until(`document.querySelectorAll('.who-card').length === 7`);
    assert.match(await text(), /6 roles, 5 agents and you\s+30 messages since \S+.* 4 tasks to do, 15 done\. 3 need you\. Press a line to read what they said\./); assert.equal(await js('document.title'), 'Dashboard · openstaff');
    assert.equal(await js(`document.querySelectorAll('.arch').length`), 10);
    await until(`/ to /.test(document.querySelector('.readout').innerText)`); await until(`document.querySelector('.mail path')`);
    await click('Pause'); assert.equal(await js(`document.querySelector('.readout').innerText`), ''); assert.match(await text(), /Replay messages/);
    for (const secret of ['gluten', 'dentist', 'newsletter', 'march-trip']) assert(!(await js('document.body.textContent')).toLowerCase().includes(secret), secret);
    await js(`document.querySelector('#at-marketing').click()`); assert.match(await text(), /Marketing \(Duet\)[\s\S]*Messages: 6 with Chief of staff, 3 with you and 1 with Developer\. Checks about every hour\./);
    assert.equal(await js(`document.querySelectorAll('.arch.on').length`), 3); assert.equal(await js(`document.querySelector('#at-marketing').getAttribute('aria-pressed')`), 'true');
    await js(`dispatchEvent(new KeyboardEvent('keydown', {key:'Escape'}))`); assert.match(await text(), /6 roles, 5 agents and you/);
    assert.deepEqual(wrote(), []); await click('3 need you'); await until(`location.hash === '#/tasks/Work' || location.hash === '#/tasks'`); await until(`document.querySelector('.lanes')`);
  });
  const overLine = (a, b) => js(`(() => { const s = document.querySelector('.sky').getBoundingClientRect(), i = [...document.querySelectorAll('.strip ul button')].findIndex(x => x.id === 'line-${a}-${b}'), n = document.querySelector('#line-${a}-${b}').textContent.match(/: (\\d+)/)[1];
    const on = id => { const r = document.querySelector('#at-' + id).getBoundingClientRect(); return innerWidth > 819 ? r.left + r.width / 2 - s.left : r.top + r.height / 2 - s.top; }, mid = (on('${a}') + on('${b}')) / 2;
    const tags = [...document.querySelectorAll('.much')].filter(t => t.textContent === n).map(t => t.getAttribute('transform').match(/[\\d.]+/g).map(Number)), k = innerWidth > 819 ? 0 : 1, [x, y] = tags.sort((p, q) => Math.abs(p[k] - mid) - Math.abs(q[k] - mid))[0]; return [s.left + x, s.top + y]; })()`);
  const press = async ([x, y]) => { for (const type of ['mouseMoved','mousePressed','mouseReleased']) await browser.cdp('Input.dispatchMouseEvent', {type, x, y, button:type === 'mouseMoved' ? 'none' : 'left', clickCount:1}); };
  await check('pressing a line on the dashboard shows what those two wrote, and only that', async () => {
    await until(`document.querySelectorAll('.arch').length === 10`); const at = await overLine('marketing', 'chief');
    await browser.cdp('Input.dispatchMouseEvent', {type:'mouseMoved', x:at[0], y:at[1]}); await until(`document.querySelector('h1').innerText === 'Marketing and Chief of staff'`); assert.match(await text(), /6 messages\. Press the line to read them\./);
    assert.equal(await js(`document.querySelectorAll('.arch.on').length`), 1); assert(!(await js('document.body.textContent')).includes('Saturday'), 'nothing is shown until you press');
    await press(at); await until(`document.querySelectorAll('.peek .said').length === 6`);
    const peek = await js(`document.querySelector('.peek').innerText`); assert.match(peek, /Does anything you have planned[\s\S]*Should I change it or drop it\?[\s\S]*Change it, please\.[\s\S]*we close at 4/); assert(!peek.includes('dentist') && !peek.includes('late cake'));
    assert.deepEqual(await js(`[...document.querySelectorAll('.said')].map(e => e.classList.contains('right'))`), [true, true, false, false, true, false]);
    assert.equal(await js(`document.activeElement.innerText`), 'Marketing and Chief of staff'); assert.equal(await js(`document.querySelectorAll('.peek textarea, .peek input').length`), 0);
    await until(`document.querySelector('.mail path')`);
    await js(`document.querySelector('.said:not(.right) .link').click()`); await until(`/whole message/.test(document.querySelector('.peek').innerText) || document.querySelector('.peek .more')`);
    await key('Escape'); await until(`document.querySelector('.peek').hidden`); assert.equal(await js(`document.activeElement.id`), 'line-marketing-chief'); assert.deepEqual(wrote(), []);
    await press(await overLine('you', 'travel')); await until(`document.querySelector('.peek.left')`); assert.match(await js(`document.querySelector('.peek').innerText`), /train or the car/);
    await js(`document.querySelector('.where a').click()`); await until(`location.hash === '#/chat/Personal/march-trip' && document.querySelector('.log .post')`);
  }, {at:'#/dashboard'});
  await check('a line on the dashboard opens with the keyboard', async () => {
    await until(`document.querySelectorAll('.arch').length === 10`); await js(`document.querySelector('#at-travel').focus()`); await key('Tab'); assert.match(await js(`document.activeElement.id`), /^line-/);
    await until(`document.querySelectorAll('.arch.on').length === 1`); await key('Enter'); await until(`document.querySelector('.peek .said')`); await click('Close'); await until(`document.querySelector('.peek').hidden`);
  }, {at:'#/dashboard'});
  await check('phone: a tap on a line opens what they wrote', async () => {
    await until(`document.querySelectorAll('.arch').length === 10`); const [x, y] = await overLine('marketing', 'chief');
    await press([x + 12, y]); await until(`document.querySelectorAll('.peek .said').length === 6`); await until(`document.querySelector('.peek').getBoundingClientRect().bottom === 844`, 'the panel sits at the bottom of the screen');
    await click('Close'); await until(`document.querySelector('.peek').hidden`);
  }, {width:390, height:844, at:'#/dashboard'});
  await check('the dashboard stays still if you ask for less motion', async () => {
    await browser.cdp('Emulation.setEmulatedMedia', {features:[{name:'prefers-reduced-motion', value:'reduce'}]});
    try { await browser.go(home + '?still#/dashboard'); await until(`document.querySelectorAll('.arch').length === 10`); await nap(1200); assert.equal(await js(`document.querySelector('.player').hidden && !document.querySelector('.mail path') && !document.querySelector('.rise')`), true); }
    finally { await browser.cdp('Emulation.setEmulatedMedia', {features:[]}); }
  });
  await check('if the app stops, the dashboard says so and recovers', async () => {
    await until(`document.querySelector('.home')`); down = true; await js(`location.hash = '#/tasks'`); await until(`document.querySelector('.team')`); await js(`location.hash = '#/dashboard'`);
    await until(`document.querySelector('.trouble')`); down = false; await click('Try again'); await until(`!document.querySelector('.trouble')`); browser.errors.length = 0;
  }, {at:'#/dashboard'});
  await check('Working shows what each role is on and did, and its panel leads to the finished thing', async () => {
    await until(`document.querySelectorAll('.who-card').length === 7`); await click('Working'); await until(`document.querySelectorAll('.w-row').length === 7`); assert.equal(await js('location.hash'), '#/dashboard/working');
    assert.match(await text(), /1 working, 2 waiting, 1 stuck, 2 free/); const row = id => js(`document.querySelector('#row-${id}').innerText`);
    assert.match(await row('research'), /Collect this week’s reviews[\s\S]*Find the top three newsletter topics/); assert.match(await row('travel'), /Stuck\. The train site is down\./); assert.match(await row('developer'), /Starts when you open Codex/); assert.match(await row('marketing'), /Waiting for Researcher/);
    assert.equal(await js(`Boolean(document.querySelector('.sky').getClientRects().length || document.querySelector('.player').getClientRects().length)`), false);
    await js(`document.querySelector('#row-developer').focus()`); await key('Enter'); await until(`!document.querySelector('.w-panel').hidden`); assert.equal(await js(`document.activeElement.innerText`), 'Developer (Codex)');
    assert.match(await js(`document.querySelector('.w-panel').innerText`), /The new hours are live\.[\s\S]*Put the birthday cake page on the website/); await key('Escape'); await until(`document.querySelector('.w-panel').hidden`); assert.equal(await js('document.activeElement.id'), 'row-developer');
    await key('Enter'); await click('A page for birthday cakes'); await until(`location.hash === '#/dashboard/done' && document.querySelector('.w-panel h2')?.innerText === 'A page for birthday cakes'`);
    assert.deepEqual(await js(`[...document.querySelectorAll('.w-person b')].map(e => e.innerText)`), ['Researcher','Marketing','You','Developer']); assert.equal(await js(`document.querySelector('.w-outcome a').href`), 'https://bakery.example/birthday-cakes'); assert.deepEqual(wrote(), []); await nap(450);   // The panel slides in.
  }, {at:'#/dashboard'});
  await check('Done shows finished things with everyone who had a part, and one name picks out its own', async () => {
    await until(`document.querySelectorAll('.w-result').length === 7`); assert.match(await text(), /7 things done in the last 7 days/); assert(!(await js(`document.querySelector('.stage').innerText`)).includes('newsletter draft'), 'a job that still waits on you isn’t done');
    await js(`document.querySelector('#part-travel').click()`); assert.match(await text(), /Travel had a part in 1 of 7/); assert.equal(await js(`document.querySelectorAll('.w-result.apart').length`), 6); await key('Escape'); assert.match(await text(), /7 things done/);
    await js(`document.querySelector('#result-flour1').click()`); await until(`/Your answer: Compare three/.test(document.querySelector('.w-panel').innerText)`); assert.equal(await js(`document.querySelectorAll('.w-panel textarea, .w-panel input').length`), 0);
    await click('Close'); await click('Talking'); await until(`document.querySelectorAll('.arch').length === 10`); assert.equal(await js(`document.querySelector('.stage').hidden && !document.querySelector('.stage').innerText`), true); assert.deepEqual(wrote(), []);
  }, {at:'#/dashboard/done'});
  await check('phone: the dashboard opens from your topics, and a tap shows what a role is for', async () => {
    await until(`document.querySelector('#go-dashboard')`); await js(`document.querySelector('#go-dashboard').click()`); await until(`document.querySelectorAll('.who-card').length === 7`);
    assert.equal(await js(`document.querySelector('.dash').dataset.way`), 'tall'); await js(`document.querySelector('#at-travel').click()`); await until(`document.querySelector('#at-travel .more').offsetHeight > 20`);
    assert.equal(await js(`document.querySelector('.home').getAttribute('href')`), '#/');
  }, {width:390, height:844});

  await check('phone: topics, then a chat, then back, then tasks', async () => {
    const seen = s => js(`document.querySelector('${s}').getClientRects().length > 0`);
    assert.deepEqual([await seen('.team > nav'), await seen('main')], [true, false]); await click('newsletter'); await until(`location.hash.endsWith('newsletter')`);
    assert.deepEqual([await seen('.team > nav'), await seen('main')], [false, true]); await click('Back to topics'); await until(`location.hash.startsWith('#/topics')`);
    await js(`document.querySelector('#tab-tasks').click()`); await until(`document.querySelector('.lane.you article')`);
  }, {width:390, height:844});

  for (const [width, height] of [[390, 844], [900, 700], [1360, 860]]) for (const at of ['setup/agents','setup/roles','setup/match','setup/connect','setup/openstaff','setup/check','dashboard','dashboard/working','dashboard/done','chat/Work/newsletter','tasks/Work','roll/Work','rules/Work'])
    await check(`fits ${width} wide: ${at}`, () => nap(200), {width, height, at:'#/' + at});

  assert.deepEqual(browser.errors, [], 'page errors'); assert.deepEqual(browser.outside, [], 'requests to other sites');
  console.log(`${passed} passed, ${failed} failed. No page errors. No requests to other sites.`);
} finally { await browser.close(); server.close(); server.closeAllConnections(); }
process.exit(failed ? 1 : 0);
