import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createApi } from '../server/app.mjs';
import { Problem, crosswalk } from '../server/crosswalk.mjs';
import { checkTeam, fileStore, memoryStore } from '../server/store.mjs';
import { aloneSince, plan, progress } from '../app/plan.mjs';
import { sampleCrosswalk, sampleTeam } from '../server/sample.mjs';
import { asset, assets } from '../server/assets.mjs';
import { acceptsLoopback } from '../server/loopback.mjs';
import { lanPolicy } from '../server/lan.mjs';

const base = 'http://127.0.0.1:8765';
function setup(options = {}) {
  const sample = sampleCrosswalk(options), api = createApi({store:memoryStore(options.team === undefined ? sampleTeam : options.team, 'fixture'), call:sample.call});
  const ask = async (method, path, body, headers = {}, trust) => {
    const answer = await api(new Request(base + '/api/' + path, {method, headers:{'X-OpenStaff':'1', 'Sec-Fetch-Site':'same-origin', ...(method === 'POST' ? {Origin:base, 'Content-Type':'application/json'} : {}), ...headers}, body:body ? JSON.stringify(body) : undefined}), trust);
    return {status:answer.status, cache:answer.headers.get('cache-control'), ...await answer.json()};
  };
  sample.calls.sample = sample.call;
  return {ask, calls:sample.calls, writes:() => sample.calls.filter(c => c.tool === 'post' || c.tool === 'tasks' && !['list','get'].includes(c.action)), notes:sample.notes};
}
const work = 'crumbwork24';

test('Other sites, other methods and plain links can’t reach the app’s data', async () => {
  const {ask, calls} = setup();
  assert.equal((await ask('GET', 'state', null, {'X-OpenStaff':'0'})).status, 403);
  assert.equal((await ask('GET', 'state', null, {'Sec-Fetch-Site':'cross-site'})).status, 403);
  assert.equal((await ask('POST', 'send', {board:work, text:'Hi'}, {Origin:'http://evil.example'})).status, 403);
  assert.equal((await ask('POST', 'send', {board:work, text:'Hi'}, {'Content-Type':'text/plain'})).status, 403);
  assert.equal((await ask('GET', 'send')).status, 404);
  assert.equal(calls.length, 0);
  assert.match((await ask('GET', 'state')).cache, /no-store/);
});

test('Only boards chosen in setup can be read or written', async () => {
  const {ask, writes} = setup();
  assert.equal((await ask('GET', 'board?name=' + work)).status, 200);
  for (const name of ['lobby','inbox','../x','']) assert.equal((await ask('GET', 'board?name=' + name)).status, 404);
  assert.equal((await ask('POST', 'send', {board:'lobby', text:'Hi'})).status, 404);
  assert.equal(writes().length, 0);
});

test('Sending posts once, in the topic, to the right agent, in your exact words', async () => {
  const {ask, writes} = setup();
  assert.equal((await ask('POST', 'send', {board:work, topic:'website', text:' @Developer please check the hours. ', to:'Developer (Codex)', replyTo:'w2', once:'abcdefgh-1'})).status, 200);
  assert.deepEqual(writes(), [{tool:'post', crosswalk:work + '/website', brief:'@Developer please check the hours.', body:'@Developer please check the hours.', for:'Developer (Codex)', reply_to:'w2', follows_write_rules:true, idempotency_key:'abcdefgh-1'}]);
  const board = await ask('GET', 'board?name=' + work);
  assert.deepEqual([board.posts.at(-1).from, board.posts.at(-1).to, board.posts.at(-1).topic], ['you','Developer','website']);
});

test('A message with no name names every role on that board, so each is told, and still shows as for everyone', async () => {
  const {ask, writes} = setup(), all = ['Chief of staff (Dot)','Researcher (Grok)','Marketing (Duet)','Developer (Codex)'];
  const sent = await ask('POST', 'send', {board:work, text:'Say hello', once:'abcdefgh-2'});
  assert.deepEqual([sent.status, sent.told, sent.missed, sent.over], [200, all, [], []]);
  const [post, ...more] = writes(); assert.equal(more.length, 0, 'one post, not one each');
  assert.equal(post.for.length, 4); assert(post.for.every(x => /^9999-0000-0000-\d{4}$/.test(x)), 'by number');
  const shown = (await ask('GET', 'board?name=' + work)).posts.at(-1);
  assert.deepEqual([shown.from, shown.to, shown.text], ['you', '', 'Say hello']);
  await ask('POST', 'send', {board:'crumbhome24', text:'Hi'}); assert.equal(writes()[1].for.length, 2, 'the other board has its own roles');
});

test('Roles that haven’t joined are left out of a message to everyone, and you hear which', async () => {
  const {ask, writes} = setup({unlisted:['Marketing (Duet)'], shared:{'Researcher (Grok)':'Oven timer'}}), sent = await ask('POST', 'send', {board:work, text:'Hi'});
  assert.deepEqual([sent.told, sent.missed], [['Chief of staff (Dot)','Researcher (Grok)','Developer (Codex)'], ['Marketing (Duet)']]);
  assert.equal(writes()[0].for[1], 'Researcher (Grok)', 'a role that shares a number goes by its name');
  const alone = setup({unlisted:['Marketing (Duet)','Researcher (Grok)','Developer (Codex)','Chief of staff (Dot)']}), none = await alone.ask('POST', 'send', {board:work, text:'Hi'});
  assert.deepEqual([none.status, none.told.length, none.missed.length, 'for' in alone.writes()[0]], [200, 0, 4, false]);
});

test('The made-up posts are never in the future, whatever the time', async () => {
  for (const hour of [0, 7, 10, 12, 18, 23]) {
    const now = new Date(new Date().setHours(hour, 5, 0, 0)), {posts} = await crosswalk(sampleCrosswalk({clock:() => now}).call, {now:() => +now}).board(work);
    assert(posts.length && posts.every(p => p.at <= +now), `at ${hour}:05`);
  }
});

test('Making a board: private, only Work or Personal, and trying again doesn’t make a second', async () => {
  const {ask, calls} = setup(), made = () => calls.filter(c => c.tool === 'crosswalks');
  for (const group of ['Other', '', 'constructor', undefined]) assert.equal((await ask('POST', 'make', {group})).status, 400);
  assert.equal(made().length, 0);
  const {status, name} = await ask('POST', 'make', {group:'Work'}); assert.equal(status, 200); assert.match(name, /^samplework\d{4}$/);
  const [{action, crosswalk, visibility, tasks, charter, description}] = made(); assert.deepEqual([action, crosswalk, visibility, tasks], ['create', name, 'private', []]);
  assert(/^Work:/.test(description) && !/personal/i.test(description + charter));
  assert.equal((await ask('POST', 'make', {group:'Work'})).name, name); assert.equal(made().length, 1);
  assert((await ask('GET', 'boards')).boards.some(b => b.name === name));
  assert.equal((await setup({readOnly:true}).ask('POST', 'make', {group:'Work'})).status, 403);
});

test('A board openstaff makes doesn’t give tasks to agents outside your team, and a refusal doesn’t stop you', async () => {
  const {ask, calls} = setup(), quiet = () => calls.filter(c => c.tool === 'settings').map(({tool, ...c}) => c);
  await ask('GET', 'boards'); await ask('GET', 'access'); assert(!quiet().some(c => 'rollcall' in c), 'looking changes nothing');
  const from = quiet().length, {name} = await ask('POST', 'make', {group:'Work'});
  assert.deepEqual(quiet().slice(from), [{crosswalk:name, rollcall:false}], 'only the new board, and only this setting');
  await ask('POST', 'make', {group:'Work'}); assert.deepEqual(quiet().slice(from + 1), [{crosswalk:name, rollcall:false}], 'a second try sets it too, in case the first was cut off');
  const sample = sampleCrosswalk(), refuses = (tool, body) => 'rollcall' in body ? Promise.reject(new Problem(403, 'No.')) : sample.call(tool, body);
  assert.match(await crosswalk(refuses, {pause:1}).makeBoard({group:'Work', about:'Work: made up', charter:'Made up.'}), /^samplework\d{4}$/);
});

const limits = calls => calls.filter(c => c.tool === 'settings' && c.rooms.only).map(c => [c.crosswalk, c.rooms.only]);
const workRoles = ['Chief of staff (Dot)','Researcher (Grok)','Marketing (Duet)','Developer (Codex)'], homeRoles = ['Calendar assistant (Muse)','Travel (Muse)'];
test('Keeping the boards apart: each gets its own roles, and only agents you left out lose access', async () => {
  const {ask, calls} = setup(), before = await ask('GET', 'access');
  assert.deepEqual(before.waiting, []); assert.deepEqual(before.boards.map(b => [b.group, b.others, b.apart, b.made]), [['Work',['Oven timer'],false,false],['Personal',['Oven timer'],false,false]]);
  assert.deepEqual(limits(calls), [], 'looking changes nothing');
  assert.equal((await ask('POST', 'apart', {leave:{Personal:['Oven timer', 'openstaff', 'Travel (Muse)']}})).status, 200);
  const [[a, onWork], [b, onHome]] = limits(calls); assert.deepEqual([a, b], [work, 'crumbhome24']);
  assert.deepEqual([...onWork].sort(), ['openstaff', 'Oven timer', ...workRoles].sort()); assert.deepEqual([...onHome].sort(), ['openstaff', ...homeRoles].sort(), 'your own roles and openstaff always stay');
  assert.deepEqual((await ask('GET', 'access')).boards.map(b => [b.apart, b.others]), [[true,['Oven timer']],[true,[]]]);
  await ask('POST', 'apart', {leave:{}}); assert(!limits(calls).at(-1)[1].includes('Oven timer'), 'pressing it again lets nobody back in');
  assert(!calls.some(c => c.pinned !== undefined), 'charters are never touched');
});

const own = calls => calls.filter(c => c.rooms?.agent).map(c => c.rooms.crosswalks.join());
test('Before everyone has joined, each role that has is kept to its own board, and no board is limited', async () => {
  const late = setup({team:{...sampleTeam, roles:[...sampleTeam.roles, 'reviewer']}}), done = await late.ask('POST', 'apart', {});
  assert.equal(done.status, 200); assert.equal(done.waiting.length, 1); assert.match(done.waiting[0].label, /^Reviewer/);
  assert.deepEqual(own(late.calls), [...Array(4).fill('to/' + work), ...Array(2).fill('to/crumbhome24')]); assert.deepEqual(limits(late.calls), [], 'a limit now would shut the Reviewer out');
  const {roles} = await late.ask('GET', 'access'); assert(roles.every(r => r.wrong.length === 0)); assert.deepEqual(roles.filter(r => !r.here).map(r => r.label), [done.waiting[0].label]);
  const nobody = setup({team:{...sampleTeam, roles:['reviewer'], boards:{Work:work}}}); assert.equal((await nobody.ask('POST', 'apart', {})).status, 409); assert.deepEqual([own(nobody.calls), limits(nobody.calls)], [[], []]);
});

test('A role that shares a number gets its own, then the boards are limited', async () => {
  const {ask, calls} = setup({shared:{'Travel (Muse)':'Calendar assistant (Muse)'}}), numbers = () => calls.filter(c => c.action === 'number');
  assert.deepEqual((await ask('GET', 'access')).waiting, [{label:'Travel (Muse)', shares:'Calendar assistant (Muse)'}]); assert.equal(numbers().length, 0, 'looking changes nothing');
  assert.deepEqual((await ask('POST', 'apart', {})).waiting, []); assert.deepEqual(numbers().map(c => [c.do, c.name]), [['own','Travel (Muse)']]);
  assert.equal(limits(calls).length, 2); assert(limits(calls)[1][1].includes('Travel (Muse)'));
});

test('A role Crosswalk doesn’t list gets a number once it has answered, and a refusal is passed on', async () => {
  const calendar = 'Calendar assistant (Muse)', {ask, calls} = setup({unlisted:[calendar]}), find = async () => (await ask('GET', 'access')).roles.find(r => r.label === calendar), numbers = () => calls.filter(c => c.action === 'number').map(c => c.name);
  assert.deepEqual((await ask('POST', 'apart', {})).refused, []); assert.deepEqual(numbers(), [], 'nothing shows it has joined yet'); assert.deepEqual(limits(calls), []);
  await calls.sample('tasks', {action:'add', crosswalk:'crumbhome24', title:'Roll call: confirm your setup', for:calendar}); const id = JSON.parse(await calls.sample('tasks', {action:'list', crosswalk:'crumbhome24'})) && JSON.parse(await calls.sample('tasks', {action:'list', crosswalk:'crumbhome24'})).open.at(-1).id;
  await calls.sample('tasks', {action:'done', id, note:'Here', agent:calendar}); await calls.sample('tasks', {action:'list', crosswalk:'crumbhome24'}); assert.equal((await find()).joined, false);
  const done = await ask('POST', 'apart', {}); assert.deepEqual([done.waiting, done.refused, numbers()], [[], [], [calendar]]); assert.equal((await find()).joined, true); assert.equal(limits(calls).length, 2);
  const no = await setup({shared:{'Travel (Muse)':calendar}, noNumbers:true}).ask('POST', 'apart', {}); assert.deepEqual(no.refused, [{label:'Travel (Muse)', said:'Only its own app can do that.'}]);
});

test('The roll call asks each role once, and shows who answered under the wrong name', async () => {
  const {ask, calls} = setup(), added = () => calls.filter(c => c.tool === 'tasks' && c.action === 'add'), roles = async () => (await ask('GET', 'access')).roles;
  assert((await roles()).every(r => r.asked === '')); assert.equal(added().length, 0, 'looking asks nobody');
  assert.deepEqual(await ask('POST', 'check', {}).then(({asked, missed}) => [asked, missed]), [6, []]);
  assert.deepEqual(added().map(c => [c.crosswalk, c.for]), [...workRoles.map(r => [work, r]), ...homeRoles.map(r => ['crumbhome24', r])]);
  assert.equal((await ask('POST', 'check', {})).status, 409, 'not again while they wait'); assert.equal(added().length, 6);
  const sample = calls.sample, tasks = JSON.parse(await sample('tasks', {action:'list', crosswalk:work})).open.filter(t => t.title.startsWith('Roll call'));
  for (const t of tasks) await sample('tasks', {action:'done', id:t.id, note:`Name: ${t.for}\nMission: Help out\nChecks in: Every hour`, agent:t.for === 'Marketing (Duet)' ? 'Claude' : t.for});
  await sample('tasks', {action:'list', crosswalk:work});
  const now = Object.fromEntries((await roles()).map(r => [r.label, [r.asked, r.signed]]));
  assert.deepEqual(now['Marketing (Duet)'], ['done','Claude']); assert.deepEqual(now['Developer (Codex)'], ['done','Developer (Codex)']); assert.deepEqual(now['Travel (Muse)'], ['open','']);
  assert.deepEqual((await roles()).find(r => r.label === 'Developer (Codex)').said.every, 'Every hour');
  assert.equal((await ask('POST', 'check', {})).asked, 1); assert.equal(added().at(-1).for, 'Marketing (Duet)', 'only the one that got it wrong');
  const readOnly = setup({readOnly:true}); assert.equal((await readOnly.ask('POST', 'check', {})).status, 403);
});

test('Asking whoever’s missing never asks the others again', async () => {
  const {ask, calls} = setup({team:{...sampleTeam, roles:[...sampleTeam.roles, 'reviewer']}}), sample = calls.sample, added = () => calls.filter(c => c.tool === 'tasks' && c.action === 'add').length;
  assert.equal((await ask('POST', 'check', {})).asked, 6);
  for (const board of [work, 'crumbhome24']) { for (const t of JSON.parse(await sample('tasks', {action:'list', crosswalk:board})).open.filter(t => t.title.startsWith('Roll call'))) await sample('tasks', {action:'done', id:t.id, note:`Name: ${t.for}\nMission: Help out\nChecks in: Every hour`, agent:t.for}); await sample('tasks', {action:'list', crosswalk:board}); }
  const refused = await ask('POST', 'check', {missing:true}); assert.equal(refused.status, 409); assert.match(refused.message, /^Nobody was asked\. Reviewer \(\w+\) hasn’t joined Crosswalk yet/); assert.equal(added(), 6);
  assert.equal((await ask('POST', 'check', {})).asked, 6, 'unless you ask everyone again');
});

test('Boards aren’t changed if they’re the same, missing, too full, or the key is read-only', async () => {
  for (const boards of [{Work:work, Personal:work}, {Work:work}]) { const {ask, calls} = setup({team:{...sampleTeam, boards}}); assert.equal((await ask('GET', 'access')).status, 409); assert.equal((await ask('POST', 'apart', {})).status, 409); assert.equal(calls.length, 0); }
  const joined = Array.from({length:16}, (_, i) => 'Extra ' + i), full = setup({joined}), refused = await full.ask('POST', 'apart', {});
  assert.equal(refused.status, 400); assert.match(refused.message, /Work would have 22\. Uncheck 2 more/); assert.deepEqual(limits(full.calls), []);
  assert.equal((await full.ask('POST', 'apart', {leave:{Work:joined}})).status, 200);
  assert.match((await setup({readOnly:true}).ask('POST', 'apart', {})).message, /read-only/);
});

test('New boards are really new, and trying again after a lost answer finds the one already made', async () => {
  const {ask, calls} = setup(), made = () => calls.filter(c => c.tool === 'crosswalks').length, make = old => ask('POST', 'make', {group:'Work', old});
  const first = (await make()).name, second = (await make([first])).name;
  assert.notEqual(second, first); assert.equal(made(), 2);
  assert.equal((await make([first])).name, second, 'the same request again'); assert.equal(made(), 2);
  assert.equal((await make('not a list')).status, 200); assert.equal(made(), 2);
  const names = (await ask('GET', 'boards')).boards.map(b => b.name); assert(names.includes(first) && names.includes(second), 'the old one is still there');
});

test('A team rule reaches every role once, and is kept in the notes and the setup', async () => {
  const {ask, writes, notes} = setup(), text = 'Sharing drafts with teammates never needs my yes.', before = notes.get(work);
  const first = await ask('POST', 'rule', {text:'  Sharing drafts with\nteammates never needs my yes. '}); assert.deepEqual([first.status, first.asked, first.missed, first.left], [200, 6, [], []]);
  assert.deepEqual(first.team.rules, [text]); assert.deepEqual((await ask('GET', 'state')).team.rules, [text]);
  const sent = writes(); assert.equal(sent.length, 6); assert(sent.every(c => c.tool === 'tasks' && c.action === 'add' && c.title === 'Team rule: ' + text && /pinned note/.test(c.details)));
  assert.deepEqual(sent.map(c => [c.crosswalk, c.for]).sort(), [[work,'Chief of staff (Dot)'],[work,'Developer (Codex)'],[work,'Marketing (Duet)'],[work,'Researcher (Grok)'],['crumbhome24','Calendar assistant (Muse)'],['crumbhome24','Travel (Muse)']].sort());
  for (const name of [work,'crumbhome24']) assert(notes.get(name).endsWith('\n\nTeam rules, kept by openstaff:\n• ' + text)); assert(notes.get(work).startsWith(before));
  assert.equal((await ask('POST', 'rule', {text})).asked, 0, 'again tells nobody twice'); assert.equal(writes().length, 6);
  const out = await ask('POST', 'unrule', {text}); assert.deepEqual([out.status, out.team.rules], [200, []]); assert.equal(notes.get(work), before);
  const closed = writes().slice(6); assert.equal(out.closed, 6); assert(closed.length === 6 && closed.every(c => c.action === 'done' && c.if_updated && /Don’t follow it/.test(c.note)));
  assert.equal((await ask('POST', 'unrule', {text})).status, 404); assert.equal((await ask('POST', 'unrule', {})).status, 404); assert.equal(writes().length, 12);
  assert.equal((await ask('POST', 'rule', {text})).asked, 6, 'if it comes back, everyone is told again');
});

test('Taking a rule out keeps the answers, and only closes that rule’s own tasks', async () => {
  const {ask, calls} = setup(), rule = 'Be brief.'; await ask('POST', 'rule', {text:rule}); await ask('POST', 'rule', {text:'Be kind.'});
  const list = async () => (await ask('GET', 'board?name=' + work)).tasks, find = (all, title, who) => all.find(t => t.title === 'Team rule: ' + title && t.forLabel === who);
  await calls.sample('tasks', {action:'done', id:find(await list(), rule, 'Marketing (Duet)').id, note:'Yes.', agent:'Marketing (Duet)'});
  const out = await ask('POST', 'unrule', {text:rule}); assert.deepEqual([out.closed, out.team.rules], [5, ['Be kind.']]);
  const after = JSON.parse(await calls.sample('tasks', {action:'list', crosswalk:work, status:'all'})), all = Object.values(after).filter(Array.isArray).flat();
  assert.equal(all.find(t => t.title === 'Team rule: ' + rule && t.for === 'Marketing (Duet)').done_note, 'Yes.'); assert(all.filter(t => t.title === 'Team rule: Be kind.').every(t => t.status === 'open'));
});

test('An answer that comes in while a rule is taken out is kept, and a failure leaves the rule listed', async () => {
  const sample = sampleCrosswalk(), store = memoryStore(sampleTeam, 'fixture'); let trouble = '';
  const api = createApi({store, call:async (tool, body) => {
    if (body.action === 'done' && trouble === 'answer') { trouble = ''; await sample.call('tasks', {action:'done', id:body.id, note:'Yes.', agent:'an agent'}); throw new Problem(409, 'That task changed.'); }
    if (body.action === 'done' && trouble === 'down') throw new Problem(502, 'Crosswalk had a problem.');
    return sample.call(tool, body);
  }});
  const ask = async (path, body) => { const r = await api(new Request(base + '/api/' + path, {method:'POST', headers:{'X-OpenStaff':'1', 'Sec-Fetch-Site':'same-origin', Origin:base, 'Content-Type':'application/json'}, body:JSON.stringify(body)})); return {status:r.status, ...await r.json()}; };
  await ask('rule', {text:'Be brief.'}); trouble = 'down'; const before = sample.notes.get(work);
  assert.equal((await ask('unrule', {text:'Be brief.'})).status, 502); assert.deepEqual((await store.team()).rules, ['Be brief.']); assert.equal(sample.notes.get(work), before);
  trouble = 'answer'; const out = await ask('unrule', {text:'Be brief.'}); assert.deepEqual([out.status, out.closed, out.team.rules], [200, 5, []]);
});

test('A role that isn’t on Crosswalk yet is named, and told once it has joined', async () => {
  const team = {...sampleTeam, roles:[...sampleTeam.roles, 'reviewer']}, {ask, writes} = setup({team}), first = await ask('POST', 'rule', {text:'Be brief.'});
  assert.equal(first.asked, 6); assert.deepEqual(first.missed, ['Reviewer (Dot)']);
  const later = setup({team:{...team, rules:['Be brief.']}, joined:['Reviewer (Dot)']}); assert.equal((await later.ask('POST', 'rule', {text:'Be brief.'})).asked, 7); assert.equal(later.writes().length, 7); assert.equal(writes().filter(c => c.for === 'Reviewer (Dot)').length, 1);
});

test('A pinned note that can’t be read is never written over, and the roles are still told', async () => {
  const {ask, calls, notes} = setup({noNotes:true}), before = notes.get(work), said = await ask('POST', 'rule', {text:'Be brief.'});
  assert.deepEqual([said.asked, said.left], [6, ['Work','Personal']]); assert.equal(calls.filter(c => 'pinned' in c).length, 0); assert.equal(notes.get(work), before); assert(calls.filter(c => c.action === 'add').every(c => !/pinned note/.test(c.details)));
});

test('Bad rules, missing boards and read-only keys send nothing', async () => {
  const {ask, calls} = setup();
  for (const text of ['', '  ', 5, 'x'.repeat(401)]) assert.equal((await ask('POST', 'rule', {text})).status, 400);
  assert.equal(calls.length, 0);
  const full = setup({team:{...sampleTeam, rules:Array.from({length:20}, (_, i) => 'Rule ' + i)}}); assert.equal((await full.ask('POST', 'rule', {text:'One more'})).status, 400); assert.equal(full.calls.length, 0);
  for (const boards of [{}, {Work:work, Personal:work}]) { const none = setup({team:{...sampleTeam, boards}}); assert.equal((await none.ask('POST', 'rule', {text:'Be brief.'})).status, 409); assert.equal(none.calls.length, 0); }
  const locked = setup({readOnly:true}), said = await locked.ask('POST', 'rule', {text:'Be brief.'}); assert.equal(said.status, 403); assert.match(said.message, /read-only/); assert.deepEqual((await locked.ask('GET', 'state')).team.rules, ['Be brief.'], 'it stays, so you can try again');
});

test('Bad messages are refused before anything is sent', async () => {
  const {ask, writes} = setup();
  for (const body of [{text:''}, {text:'x'.repeat(2001)}, {text:'Hi', topic:'Not Valid'}, {text:'Hi', topic:'a/b'}, {text:'Hi', to:'someone@example.com'}, {text:'Hi', to:'@stranger'}])
    assert.equal((await ask('POST', 'send', {board:work, ...body})).status, 400, JSON.stringify(body).slice(0, 60));
  assert.equal((await ask('POST', 'task', {board:work, title:'Do it', to:'someone@example.com'})).status, 400);
  assert.equal(writes().length, 0);
});

test('The first message makes a topic', async () => {
  const {ask} = setup();
  await ask('POST', 'send', {board:work, topic:'spring-menu', text:'Ideas?', to:'Marketing (Duet)'});
  assert((await ask('GET', 'board?name=' + work)).topics.includes('spring-menu'));
});

test('Approving finishes your step and nothing else', async () => {
  const {ask, writes} = setup();
  assert.equal((await ask('POST', 'answer', {board:work, id:'t3', choice:'Approve'})).status, 200);
  const [sent] = writes();
  assert.deepEqual([sent.action, sent.id, sent.note, sent.verdict, Boolean(sent.if_updated)], ['done','t3','Approve','approved',true]);
  assert.equal((await ask('POST', 'answer', {board:work, id:'t3', choice:'Approve'})).status, 409, 'not twice');
  assert.equal((await ask('POST', 'answer', {board:work, id:'t6', choice:'Approve'})).status, 409, 'not an agent’s task');
  assert.equal((await ask('POST', 'answer', {board:work, id:'t11', choice:'Approve'})).status, 409, 'not a task on another board');
  assert.equal(writes().length, 1);
});

test('A task that changed after you read it can’t be approved by accident', async () => {
  const {ask, writes} = setup();
  assert.equal((await ask('POST', 'answer', {board:work, id:'t3', choice:'Approve', updated:'an older version'})).status, 409);
  assert.equal(writes().length, 0);
});

test('Answering a stuck agent tells it, then clears the block', async () => {
  const {ask, writes} = setup(), home = 'crumbhome24', send = more => ask('POST', 'answer', {board:home, id:'t12', reply:'Use last year’s times.', topic:'march-trip', ...more});
  assert.equal((await send({updated:'an older version'})).status, 409); assert.equal((await send({id:'t11'})).status, 409, 'a task for you takes an answer, not a reply');
  assert.equal((await ask('POST', 'answer', {board:work, id:'t6', reply:'Hi'})).status, 409, 'not stuck'); assert.equal((await send({reply:undefined, choice:'Done'})).status, 409, 'never finishes it'); assert.equal(writes().length, 0);
  assert.equal((await send()).status, 200);
  const [post, clear, ...rest] = writes();
  assert.deepEqual([post.tool, post.crosswalk, post.for, post.task, post.brief], ['post', home + '/march-trip', 'Travel (Muse)', 't12', '@Travel, about “Compare the train and the car for March”: Use last year’s times.']);
  assert.deepEqual([clear.action, clear.id, rest.length], ['unblock','t12',0]);
  const b = await ask('GET', 'board?name=' + home); assert.equal(b.tasks.find(t => t.id === 't12').status, 'open'); assert.equal(b.posts.find(p => p.text === post.brief).to, 'Travel');
  assert.equal((await send()).status, 409, 'not twice');
});

test('Asking for changes sends the step back with your words', async () => {
  const {ask, writes} = setup();
  assert.equal((await ask('POST', 'answer', {board:work, id:'t3', changes:'Shorter, please'})).status, 200);
  assert.deepEqual(writes().map(w => [w.action, w.id, w.status]), [['update','t2','open']], 'reopens the agent’s step and leaves yours alone');
  assert.match(writes()[0].details, /^Step 2 of 3 of: [\s\S]*Changes asked for: Shorter, please$/);
  assert.equal((await ask('POST', 'answer', {board:'crumbhome24', id:'t11', changes:'No'})).status, 409, 'nothing before it to send back to');
  const {tasks} = await ask('GET', 'board?name=' + work);
  assert.deepEqual([tasks.find(t => t.id === 't2').status, tasks.find(t => t.id === 't3').status], ['open','waiting']);
});

test('A read-only key says so', async () => {
  const {ask} = setup({readOnly:true}), answer = await ask('POST', 'send', {board:work, text:'Hi', to:'Marketing (Duet)'});
  assert.equal(answer.status, 403);
  assert.match(answer.message, /read-only/);
});

test('A key is kept only if it works, and never over an unencrypted connection', async () => {
  const store = memoryStore(null, ''), requests = [];
  const api = createApi({store, request:async (url, o) => { requests.push(o.headers.Authorization); return o.headers.Authorization.endsWith('good') ? Response.json({text:JSON.stringify({username:'sample', crosswalks:[]})}) : new Response(null, {status:401}); }});
  const send = (key, trust) => api(new Request(base + '/api/key', {method:'POST', headers:{'X-OpenStaff':'1', 'Sec-Fetch-Site':'same-origin', Origin:base, 'Content-Type':'application/json'}, body:JSON.stringify({key})}), trust);
  assert.equal((await send('bad')).status, 502); assert.equal(await store.key(), '');
  assert.equal((await send('two words')).status, 400);
  assert.equal((await send('good', {trusted:true})).status, 403); assert.equal(await store.key(), '');
  const ok = await send('good'); assert.equal(ok.status, 200); assert(!(await ok.text()).includes('good'));
  assert.equal(await store.key(), 'good');
});

test('Setup and key files stay on this computer, readable only by you', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'openstaff-')), folder = pathToFileURL(dir + '/');
  t.after(() => rm(dir, {recursive:true}));
  const store = fileStore(folder, {});
  assert.equal(await store.team(), null); assert.equal(await store.key(), '');
  await writeFile(join(dir, '.env.local'), 'OTHER=kept\nCROSSWALK_KEY=old\n');
  await store.saveKey('new'); assert.equal(await store.key(), 'new');
  assert.equal(await readFile(join(dir, '.env.local'), 'utf8'), 'OTHER=kept\nCROSSWALK_KEY=new\n');
  await store.saveTeam(checkTeam(sampleTeam)); assert.deepEqual(await store.team(), checkTeam(sampleTeam));
  for (const f of ['.env.local','team.json']) assert.equal((await stat(join(dir, f))).mode & 0o777, 0o600);
  await writeFile(join(dir, 'team.json'), '{damaged'); assert.equal(await store.team(), null);
});

test('Text you gave a role to check by itself is remembered with the day, until that text changes', async () => {
  const {ask, calls} = setup(), saved = async () => (await ask('GET', 'state')).team, travel = t => plan(t).team('Personal').find(r => r.id === 'travel');
  assert.equal(aloneSince(sampleTeam, travel(sampleTeam)), '');
  const {team} = await ask('POST', 'alone', {role:'travel', on:true}); assert.match(aloneSince(team, travel(team)), /^\d{4}-\d\d-\d\d$/); assert.deepEqual(progress(team), progress(sampleTeam), 'the setup is as ready as before');
  const again = (await ask('POST', 'team', await saved())).team; assert.equal(aloneSince(again, travel(again)), aloneSince(team, travel(team)), 'changing the setup keeps it');
  const moved = {...again, boards:{...again.boards, Personal:'another-board'}}; assert.equal(aloneSince(moved, travel(moved)), '', 'the text names the board, so it has to be given again');
  await ask('POST', 'alone', {role:'travel', on:false}); assert.deepEqual((await saved()).done, checkTeam(sampleTeam).done);
  for (const role of ['reviewer', '', undefined, {}]) assert.equal((await ask('POST', 'alone', {role, on:true})).status, 404);
  assert.equal((await setup({team:null}).ask('POST', 'alone', {role:'travel', on:true})).status, 404); assert.equal(calls.length, 0);
});

test('A role you start yourself is remembered with your team, and nothing goes to Crosswalk', async () => {
  const {ask, calls} = setup(), saved = async () => (await ask('GET', 'state')).team;
  assert.deepEqual((await ask('POST', 'hand', {role:'travel', on:true})).team.byHand, ['travel']);
  await ask('POST', 'hand', {role:'travel', on:true}); await ask('POST', 'hand', {role:'developer', on:true}); assert.deepEqual((await saved()).byHand, ['travel','developer'], 'pressing it twice counts once');
  assert.deepEqual((await ask('POST', 'team', await saved())).team.byHand, ['travel','developer'], 'changing the setup keeps it');
  await ask('POST', 'hand', {role:'travel', on:false}); const {byHand, ...rest} = await saved(); assert.deepEqual(byHand, ['developer']);
  assert.deepEqual([rest.roles, rest.boards], [sampleTeam.roles, sampleTeam.boards], 'the rest of the setup stays');
  for (const role of ['reviewer', '', undefined, {}]) assert.equal((await ask('POST', 'hand', {role, on:true})).status, 404);
  assert.equal((await setup({team:null}).ask('POST', 'hand', {role:'travel', on:true})).status, 404); assert.equal(calls.length, 0);
});

test('A damaged setup is refused or cleaned', () => {
  for (const bad of [null, [], {agents:'x', roles:[]}, {agents:[1], roles:[]}]) assert.equal(checkTeam(bad), null);
  const clean = checkTeam({agents:['dot'], roles:['chief'], boards:{Work:'ok-board', Personal:'../x', Other:'x'}, match:{chief:5}, jobs:{chief:{mission:'Run my week.', ok:5, other:'x', good:'x'.repeat(601)}, travel:{}, meals:'x'}, done:{dot:'yes', duet:'1ab2c:ok-board:', muse:true, grok:'x:<b>:'}, rules:['Be  brief.\n','Be brief.',5,'x'.repeat(401)], byHand:['chief','chief',5,''], secret:'x'});
  assert.deepEqual(clean, {version:1, agents:['dot'], roles:['chief'], moreAgents:[], moreRoles:[], match:{}, jobs:{chief:{mission:'Run my week.'}}, rules:['Be brief.'], byHand:['chief'], done:{duet:'1ab2c:ok-board:', muse:true}, boards:{Work:'ok-board'}});
});

test('On your network the page works without the headers browsers leave out there', async () => {
  const sample = sampleCrosswalk(), api = createApi({store:memoryStore(sampleTeam, 'fixture'), call:sample.call});
  const req = () => new Request('http://mini.local:8765/api/state', {headers:{'X-OpenStaff':'1'}});
  assert.equal((await api(req())).status, 403); assert.equal((await api(req(), {trusted:true})).status, 200);
  const cross = req(); cross.headers.set('Sec-Fetch-Site', 'cross-site'); assert.equal((await api(cross, {trusted:true})).status, 403);
});

test('Only the app’s own files are served', async () => {
  for (const name of ['.env.local','team.json','server/app.mjs','app/../package.json','README.md']) await assert.rejects(asset(name));
  for (const name of assets) assert((await asset(name)).length, name);
});

test('The app answers only to this computer', () => {
  for (const host of ['localhost:52607','127.0.0.1:8765','[::1]:9876']) { assert(acceptsLoopback(host)); assert(acceptsLoopback(host, 'http://' + host)); assert(!acceptsLoopback(host, 'http://localhost:9999')); assert(!acceptsLoopback(host, 'null')); }
  for (const host of [undefined,'localhost.example.org:8765','localhost:65536','192.168.1.1:8765','localhost:80@example.org']) assert(!acceptsLoopback(host));
});

test('Your network needs the password, the same subnet and the right address', () => {
  const password = 'synthetic-password-for-testing', policy = lanPolicy({address:'192.168.1.8', cidr:'192.168.1.8/24'}, 'mini', 8765, password);
  const headers = {host:'mini.local:8765', authorization:'Basic ' + Buffer.from('openstaff:' + password).toString('base64')}, client = '192.168.1.30';
  assert.equal(policy(client, headers), 200);
  assert.equal(policy(client, {host:headers.host}), 401);
  assert.equal(policy('192.168.2.30', headers), 403);
  assert.equal(policy(client, {...headers, host:'localhost:8765'}), 403);
  assert.equal(policy(client, {...headers, origin:'http://example.invalid'}), 403);
  assert.throws(() => lanPolicy({address:'0.0.0.0', cidr:'0.0.0.0/0'}, 'mini', 8765, password));
});
