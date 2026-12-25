import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, change } from '../demo/team.mjs';
import { setupSheets, copied } from '../demo/sheets.mjs';
import { writeSetup, readSetup } from '../demo/setup-file.mjs';

const apply = (state, ...actions) => actions.reduce(change, state);
function example() {
  let state = apply(initial(),
    {type:'addAssistant', id:'d', name:'Duet', kind:'subscription'}, {type:'addAssistant', id:'m', name:'Muse', separateChats:'yes'},
    {type:'addAssistant', id:'x', name:'Old'},
    {type:'addTeammate', id:'t', areaId:'life', assistantId:'d', name:'Trainer', template:'fitness-coach', answers:['Three <b>workouts</b>', '', 'Naïve 🙂\nline'], status:'ready'},
    {type:'addTeammate', id:'h', areaId:'life', assistantId:'m', name:'Health', template:'health-advisor', status:'paused', chat:'shared'},
    {type:'addArea', id:'b', name:'Business'},
    {type:'addTeammate', id:'o', areaId:'b', assistantId:'x', name:'Books', template:'custom'},
    {type:'removeAssistant', id:'x'});
  const sheet = setupSheets(state).find(s => s.parts.length);
  return change(state, copied(state, sheet, sheet.parts[0].id));
}
const edited = fn => { const file = JSON.parse(writeSetup(example())); fn(file); return JSON.stringify(file); };

test('A saved file loads as the same setup, with nothing to copy again', () => {
  for (const state of [initial(), example()]) assert.deepEqual(readSetup(writeSetup(state)), state);
  const loaded = readSetup(writeSetup(example()));
  assert.equal(loaded.teammates.find(t => t.id === 'o').assistantId, null);
  assert.equal(setupSheets(loaded).find(s => s.parts.length).status, 'current');
});

test('Fields the app does not know are neither saved nor loaded', () => {
  assert.doesNotMatch(writeSetup({...example(), token:'PRIVATE_CANARY'}), /PRIVATE_CANARY/);
  assert.deepEqual(readSetup(edited(f => { f.extra = 1; f.teammates[0].run = 'x'; f.areas[0].owner = 'x'; })), example());
});

test('Other files and versions are refused', () => {
  for (const raw of ['', '{', 'null', '[]', '"OpenStaff"', '{"version":2}', JSON.stringify(example())])
    assert.throws(() => readSetup(raw), /isn’t an OpenStaff setup file/);
  for (const version of [1, 3, '2']) assert.throws(() => readSetup(edited(f => { f.version = version; })), /different version/);
});

test('Damaged files are refused whole', () => {
  const damage = {
    'no areas':f => { f.areas = []; },
    'areas missing':f => { delete f.areas; },
    'empty entry':f => { f.assistants[0] = null; },
    'two areas with one ID':f => { f.areas[1].id = 'life'; },
    'two assistants with one name':f => { f.assistants[1].name = 'duet'; },
    'name is not text':f => { f.assistants[0].name = {}; },
    'ID is not text':f => { f.teammates[0].id = 7; },
    'very long name':f => { f.areas[0].name = 'x'.repeat(201); },
    'unknown assistant':f => { f.teammates[0].assistantId = 'gone'; },
    'assistant missing':f => { delete f.teammates[0].assistantId; },
    'unknown area':f => { f.teammates[0].areaId = 'gone'; },
    'unknown template':f => { f.teammates[0].template = '__proto__'; },
    'missing answer':f => { f.teammates[0].answers.pop(); },
    'answer is not text':f => { f.teammates[0].answers[0] = {}; },
    'unknown status':f => { f.teammates[0].status = 'approved'; },
    'unknown selected area':f => { f.selected = 'gone'; },
    'copied missing':f => { delete f.copied; },
    'copied for nobody':f => { f.copied = {'["life","gone"]':[]}; },
    'copied without text':f => { Object.values(f.copied)[0][0].text = 5; },
    'too many entries':f => { f.areas = Array.from({length:501}, (_, i) => ({id:'a' + i, name:'A' + i})); }
  };
  for (const [name, fn] of Object.entries(damage)) assert.throws(() => readSetup(edited(fn)), /damaged/, name);
});
