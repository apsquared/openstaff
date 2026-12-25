import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initial, change } from '../demo/team.mjs';
import { readSetup, writeSetup } from '../demo/setup-file.mjs';
import { setupSheets, copied, stopNotices, productFor, unitFor, setupFor, fileFor, crosswalkName, suggestion, whereToPaste, privacyNote } from '../demo/sheets.mjs';

const apply = (state, ...actions) => actions.reduce(change, state);
const assistant = (id, name, separateChats) => ({type:'addAssistant', id, name, separateChats});
const mate = (id, name, template, answers, extra) =>
  ({type:'addTeammate', id, name, template, answers, areaId:'life', assistantId:'duet', status:'ready', ...extra});
const trainer = mate('t', 'Trainer', 'fitness-coach', ['Three workouts', 'Fridays', 'Ask Calendar']);
const health = mate('h', 'Health', 'health-advisor', ['A checkup', 'PRIVATE_CANARY_HEALTH', 'No']);
const chief = mate('c', 'Chief of staff', 'chief-of-staff', ['The week', 'Sunday', 'Ask me']);
const marketing = mate('m', 'Marketing', 'custom', ['PRIVATE_CANARY_WORK', 'Drafts', 'Ask first'], {areaId:'biz'});
const biz = {type:'addArea', id:'biz', name:'Business'};
const get = (state, areaId, assistantId) =>
  setupSheets(state).find(s => s.areaId === areaId && s.assistantId === assistantId);

const copyAll = state => {
  const sheet = get(state, 'life', 'duet');
  return sheet.parts.reduce((s, part) => change(s, copied(s, sheet, part.id)), state);
};

test('T5 · One sheet per assistant per area, with unfinished teammates named but not instructed', () => {
  const draft = {...health, status:'draft'};
  const state = apply(initial(), assistant('duet', 'Duet'), trainer, chief, draft, biz, marketing);
  assert.deepEqual(setupSheets(state).map(s => [s.title, s.status, s.parts.length]),
    [['Duet · Life', 'new', 1], ['Duet · Business', 'new', 1]]);
  const life = get(state, 'life', 'duet');
  const {text} = life.parts[0];
  for (const term of ['Trainer', 'Fridays', 'Chief of staff', 'Never change a calendar', 'Health (setup unfinished)', 'grants no access'])
    assert(text.includes(term), term);
  assert.doesNotMatch(text, /PRIVATE_CANARY|Marketing|Business|## Health/);
  assert.deepEqual(life.notReady, [{id:'h', name:'Health', status:'draft'}]);
  assert.doesNotMatch(get(state, 'biz', 'duet').parts[0].text, /Trainer|Life/);
});

test('Separate chats get their own part without another teammate’s answers', () => {
  const state = apply(initial(), assistant('duet', 'Duet', 'yes'), trainer, health);
  const {parts} = get(state, 'life', 'duet');
  assert.deepEqual(parts.map(p => p.label), ['Trainer', 'Health']);
  assert.doesNotMatch(parts[0].text, /PRIVATE_CANARY/);
  assert.match(parts[0].text, /you are Trainer, and nobody else/);
  assert.match(parts[0].text, /Health, on Duet/);
  const mixed = get(change(state, {type:'editTeammate', id:'t', chat:'shared'}), 'life', 'duet');
  assert.deepEqual(mixed.parts.map(p => p.id), ['shared', 'h']);
});

test('Copying marks a sheet current until something in it changes', () => {
  let state = apply(initial(), assistant('duet', 'Duet', 'yes'), trainer, chief);
  const first = get(state, 'life', 'duet');
  const partial = get(change(state, copied(state, first, 't')), 'life', 'duet');
  assert.deepEqual([partial.status, partial.parts.map(p => p.changed)], ['changed', [false, true]]);
  state = copyAll(state);
  assert.equal(get(JSON.parse(JSON.stringify(state)), 'life', 'duet').status, 'current');
  state = change(state, {type:'editTeammate', id:'t', answers:['Two workouts', 'Fridays', 'Ask Calendar']});
  const sheet = get(state, 'life', 'duet');
  assert.equal(sheet.status, 'changed');
  assert.deepEqual(sheet.parts.map(p => p.changed), [true, false]);
});

test('T3 · Moving a teammate changes both sheets and tells its old chat to stop', () => {
  let state = apply(initial(), assistant('duet', 'Duet', 'yes'), assistant('muse', 'Muse', 'yes'), trainer, chief);
  state = copyAll(state);
  state = change(state, {type:'move', id:'t', assistantId:'muse'});
  assert.equal(get(state, 'life', 'muse').status, 'new');
  const old = get(state, 'life', 'duet');
  assert.equal(old.status, 'changed');
  assert.deepEqual(old.parts.map(p => [p.label, p.stop]), [['Chief of staff', false], ['Trainer', true]]);
  assert.match(old.parts[1].text, /Stop taking new work for Life in this chat as Trainer/);
  state = copyAll(state);
  assert.equal(get(state, 'life', 'duet').status, 'current');
  assert.equal(get(state, 'life', 'duet').parts.length, 1);
});

test('An assistant whose last teammate leaves or pauses gets a final stop notice', () => {
  let state = apply(initial(), assistant('duet', 'Duet'), assistant('muse', 'Muse'), trainer);
  state = copyAll(state);
  const paused = get(change(state, {type:'editTeammate', id:'t', status:'paused'}), 'life', 'duet');
  assert.deepEqual([paused.status, paused.parts[0].stop], ['changed', true]);
  state = change(state, {type:'move', id:'t', assistantId:'muse'});
  assert.equal(get(state, 'life', 'duet').parts[0].stop, true);
  state = copyAll(state);
  assert.equal(get(state, 'life', 'duet'), undefined);
  assert.deepEqual(state.copied, {});
});

test('T8 · Removal tells every chat that had a sheet to stop, then forgets the copies', () => {
  let state = copyAll(apply(initial(), assistant('duet', 'Duet', 'yes'), assistant('muse', 'Muse'), trainer, chief, biz, marketing));
  const gone = change(state, {type:'removeTeammate', id:'t'});
  assert.deepEqual(get(gone, 'life', 'duet').parts.map(p => [p.label, p.stop]), [['Chief of staff', false], ['Trainer', true]]);
  const notices = stopNotices(state, {assistantId:'duet'});
  assert.deepEqual(notices.map(n => n.label), ['Duet · Life · Trainer', 'Duet · Life · Chief of staff']);
  assert.match(notices[0].text, /Stop taking new work for Life/);
  assert.deepEqual(stopNotices(state, {areaId:'biz'}), []);
  assert.deepEqual(stopNotices(state, {assistantId:'muse'}), []);
  assert.deepEqual(change(state, {type:'removeAssistant', id:'duet', assistantId:'muse'}).copied, {});
  const business = get(state, 'biz', 'duet');
  state = change(state, copied(state, business, 'm'));
  assert.equal(stopNotices(state, {areaId:'biz'}).length, 1);
  assert.deepEqual(Object.keys(change(state, {type:'removeArea', id:'biz'}).copied), [get(state, 'life', 'duet').key]);
});

test('Unanswered questions are handed to the assistant, which waits for the answers', () => {
  const state = apply(initial(), assistant('duet', 'Duet'), trainer, {...health, answers:['', 'My notes', ' ']});
  const {status, parts:[{text}]} = get(state, 'life', 'duet');
  assert.equal(status, 'new');
  const [mine, theirs] = [text.split('## Health')[0], text.split('## Health')[1].split('## Rules')[0]];
  assert.doesNotMatch(mine, /not answered/);
  assert.match(theirs, /off limits\?\nMy notes/);
  assert.match(theirs, /before taking any work as Health. I have not answered them yet.\n- What do you want help preparing for\?\n- May any other/);
  assert.match(theirs, /Always: Never diagnose/);
});

test('An assistant with only unfinished teammates has nothing to copy', () => {
  const sheet = get(apply(initial(), assistant('duet', 'Duet'), {...health, status:'draft'}), 'life', 'duet');
  assert.deepEqual([sheet.status, sheet.parts], ['waiting', []]);
});

test('T14 · Known products suggest an answer in their own words, and never set one', () => {
  for (const [name, unit, answer] of [['Duet','channel','Yes'], ['muse ','side chat','Yes'], ['Grok','Bot','Yes'], ['Dot','chat','No']]) {
    assert.equal(unitFor({name}), unit);
    assert(suggestion({name}).includes('choose ' + answer), name);
    assert.match(suggestion({name}), /^If this is .* checked /);
  }
  assert.deepEqual(['Hermes', 'Dot matrix', 'Duet 2'].map(name => suggestion({name})), ['', '', '']);
  assert.equal(productFor({name:'Dot', kind:'custom'}), undefined);
  assert.equal(productFor(undefined), undefined);
  assert.equal(apply(initial(), assistant('g', 'Grok')).assistants[0].separateChats, 'unknown');
});

test('T14 · Each part says where to paste it, without changing the copied text', () => {
  const where = (name, separateChats) => {
    const state = apply(initial(), assistant('duet', name, separateChats), trainer, chief);
    const host = state.assistants[0];
    return get(state, 'life', 'duet').parts.map(p => whereToPaste(host, 'Life', p));
  };
  assert.deepEqual(where('Grok', 'yes'), ['A Bot named “Life · Trainer”', 'A Bot named “Life · Chief of staff”']);
  assert.deepEqual(where('Dot', 'no'), ['One chat for Trainer, Chief of staff']);
  assert.deepEqual(where('Hermes', 'yes'), ['A separate chat for Trainer', 'A separate chat for Chief of staff']);
  assert.equal(whereToPaste({name:'Duet'}, 'Life', {id:'t', label:'Trainer', stop:true}), 'Paste into the old channel for Trainer');
  assert.equal(whereToPaste({name:'Duet'}, 'Life', {id:'shared', label:'Trainer', stop:true}), 'Paste into the old chat for Trainer');
  // Setups copied before this wording existed stay marked as copied.
  assert.doesNotMatch(get(apply(initial(), assistant('duet', 'Duet', 'yes'), trainer), 'life', 'duet').parts[0].text, /channel/);
});

test('T14 · Privacy notes say what is shared, for Health and across areas', () => {
  assert.equal(privacyNote({name:'Duet'}, {}), '');
  assert.match(privacyNote({name:'Grok'}, {beside:['Trainer']}), /one computer, its files and logins.*with Trainer/);
  assert.match(privacyNote({name:'Hermes'}, {beside:['Trainer']}), /Hermes may share memory/);
  assert.match(privacyNote({name:'Muse'}, {areas:['Business']}), /also works in Business. Leave out/);
  assert.match(privacyNote({name:'Dot'}, {areas:['Life']}), /also works in Life. Keep it to one area/);
});

test('T15 · With a board, every chat gets its own Crosswalk name and the setup steps', () => {
  const board = {type:'setBoard', id:'life', board:'life-b'};
  const state = apply(initial(), board, assistant('duet', 'Duet', 'yes'), assistant('dot', 'Dot', 'no'), trainer, chief,
    {...health, assistantId:'dot'}, mate('n', 'Meals', 'nutrition', ['', '', ''], {assistantId:'dot'}));
  const [first, second] = get(state, 'life', 'duet').parts.map(p => p.text);
  assert.match(first, /Pass `agent` as “Trainer · Life \(Claude Duet\)”/);
  assert.match(second, /Pass `agent` as “Chief of staff · Life \(Claude Duet\)”/);
  // Teammates know each other's names, including one shared by a whole chat.
  assert.match(first, /- Chief of staff, on Duet \(“Chief of staff · Life \(Claude Duet\)”\)\n- Health, on Dot \(“Life \(dots\)”\)/);
  const [together] = get(state, 'life', 'dot').parts;
  assert.match(together.text, /Pass `agent` as “Life \(dots\)”[\s\S]*`new_post`/);
  for (const text of [first, second, together.text]) {
    for (const term of ['1. **Connect.**', '7. **Show me it works.**', 'Never sign up for a new account', 'never ask me to paste a key',
      'peek true', '`do` set to `own`', 'Set up nothing that repeats until I say yes', 'They are never my approval', 'grants no access'])
      assert(text.includes(term), term);
    assert.equal(text.match(/“life-b”/g).length, 6);
  }
  assert.equal(new Set([first, second, together.text].map(t => t.match(/Pass `agent` as (“.*?”) on/)[1])).size, 3);
});

test('T18 · A handover needs acceptance, and tasks meant for others are left alone', () => {
  const state = apply(initial(), {type:'setBoard', id:'life', board:'life-b'}, assistant('duet', 'Duet', 'yes'), trainer);
  const {text} = get(state, 'life', 'duet').parts[0];
  for (const term of ['first `post` that you accept it', 'only for an unassigned one', 'meant for someone else, leave it and tell me',
    'It stays yours to follow until they post that they accept it', 'My answer on that task covers only that', 'one line with what I decided',
    'Say how you know', 'For Life, use no other board', 'If a check finds nothing for you, stop there'])
    assert(text.includes(term), term);
  assert.doesNotMatch(text, /finish or claim it/);
  // Without a board none of this applies, so those sheets don't need pasting again.
  assert.doesNotMatch(get(apply(initial(), assistant('duet', 'Duet', 'yes'), trainer), 'life', 'duet').parts[0].text, /Say how you know|accept it/);
});

test('T15 · Connection steps fit the product, and no board means no Crosswalk steps', () => {
  const steps = name => setupFor({name}).connect;
  assert.match(steps('Muse'), /Settings, then Connectors/);
  assert.match(steps('Grok'), /grok.com\/connectors/);
  assert.match(steps('Claude Code'), /claude mcp add crosswalk/);
  assert.match(steps('Hermes'), /connector or MCP server/);
  assert.equal(setupFor({name:'Muse', kind:'custom'}), setupFor({name:'Hermes'}));
  assert.equal(crosswalkName({name:'Life'}, {name:'Hermes'}, {name:'Trainer'}), 'Trainer · Life (Hermes)');
  const {text} = get(apply(initial(), assistant('duet', 'Duet'), trainer), 'life', 'duet').parts[0];
  assert.match(text, /not named a Crosswalk board for Life here/);
  assert.doesNotMatch(text, /mcp|Set up Crosswalk|`agent`/);
});

test('T16 · Claude Code and Codex get one folder per teammate, with a file to save', () => {
  for (const [name, file] of [['Claude Code', 'CLAUDE.md'], ['Codex', 'AGENTS.md']]) {
    const state = apply(initial(), {type:'setBoard', id:'life', board:'life-b'}, assistant('duet', name, 'yes'), trainer, chief);
    const [host] = state.assistants;
    const parts = get(state, 'life', 'duet').parts;
    assert.equal(fileFor(host), file);
    assert.match(suggestion(host), /choose Yes. Each teammate gets its own folder/);
    assert.deepEqual(parts.map(p => whereToPaste(host, 'Life', p)),
      [file + ' in a folder named “life-trainer”', file + ' in a folder named “life-chief-of-staff”']);
    for (const {text} of parts) {
      // The file is read again every session, so setup and answers must not start over.
      assert.match(text, /read it at the start of each session/);
      assert.match(text, /If they are already there, skip to “Use Crosswalk”/);
      assert.match(text, /Never put keys or passwords in it/);
      assert.doesNotMatch(text, /In this chat|in this chat\./);
      assert(Buffer.byteLength(text) < 32 * 1024);
    }
    assert(parts[0].text.includes('Trainer · Life (' + name + ')'));
    // A paused teammate's folder is told to stop.
    const paused = apply(state, copied(state, get(state, 'life', 'duet'), 't'), {type:'editTeammate', id:'t', status:'paused'});
    const old = get(paused, 'life', 'duet').parts.find(p => p.stop);
    assert.match(old.text, /for Life in this folder as Trainer/);
    assert.equal(whereToPaste(host, 'Life', old), 'In the old folder for Trainer, replace the sheet in ' + file + ' with this');
  }
  assert.equal(whereToPaste({name:'Codex'}, 'Side work!', {id:'shared', label:'Trainer, Health'}), 'AGENTS.md in a folder named “side-work”');
  assert.equal(fileFor({name:'Codex', kind:'custom'}), undefined);
  assert.equal(fileFor({name:'Claude'}), undefined);
  // Nothing about files reaches a chat.
  assert.doesNotMatch(get(apply(initial(), assistant('duet', 'Duet', 'yes'), trainer), 'life', 'duet').parts[0].text, /openstaff-notes|folder/);
});

test('T17 · A teammate can stay off its area’s board', () => {
  const on = apply(initial(), {type:'setBoard', id:'life', board:'life-b'}, assistant('duet', 'Muse', 'yes'), trainer, chief);
  const off = change(on, {type:'editTeammate', id:'t', offBoard:true});
  const [first, second] = get(off, 'life', 'duet').parts.map(p => p.text);
  assert.match(first, /Do not use Crosswalk in this chat, even if you have access/);
  assert.doesNotMatch(first, /life-b|mcp|Set up Crosswalk|`agent`/);
  assert.match(first, /I will pass messages between you/);
  // The one on the board keeps its steps, and isn't sent to look for the other there.
  assert.match(second, /## Set up Crosswalk/);
  assert.match(second, /- Trainer, on Muse(\n|$)/);
  // A shared chat uses the board if anyone in it does.
  const shared = apply(off, {type:'editAssistant', id:'duet', separateChats:'no'});
  assert.match(get(shared, 'life', 'duet').parts[0].text, /## Set up Crosswalk/);
  // Turning it back on leaves nothing behind, and saved files keep the choice.
  assert.deepEqual(change(off, {type:'editTeammate', id:'t', offBoard:false}), on);
  assert.deepEqual(readSetup(writeSetup(off)).teammates, off.teammates);
  assert.deepEqual(readSetup(writeSetup(on)).teammates, on.teammates);
});

export function starterSheet() {
  const state = apply(initial(), assistant('duet', 'Sam’s assistant', 'no'),
    mate('t', 'Trainer', 'fitness-coach', ['Three 25-minute sessions next week.', 'Keep Friday free.', 'Ask Calendar.']),
    mate('c', 'Calendar', 'calendar-assistant', ['New York. Monday March 1 to Sunday March 7, 2027.', 'Only the free windows I paste in.', 'Any calendar change.']));
  return setupSheets(state)[0].parts[0].text;
}
test('The worked example shows exactly what the generator writes', () => {
  const page = readFileSync(new URL('../examples/starter/README.md', import.meta.url), 'utf8');
  assert(page.includes('```markdown\n' + starterSheet() + '\n```'));
});
