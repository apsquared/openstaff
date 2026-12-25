import test from 'node:test';
import assert from 'node:assert/strict';
import * as staff from '../demo/staff.mjs';
import { initial, change, convert, open, acceptConversion, teamIn, runningOn, chatFor, teamKey } from '../demo/team.mjs';

const apply = (state, ...actions) => actions.reduce(change, state);
const duet = {type:'addAssistant', id:'duet', name:'Duet'};
const muse = {type:'addAssistant', id:'muse', name:'Muse', separateChats:'yes'};
const trainer = {type:'addTeammate', id:'t', areaId:'life', assistantId:'duet', name:'Trainer',
  template:'fitness-coach', answers:['Three workouts', 'Fridays', 'Ask Calendar'], status:'ready'};
const health = {type:'addTeammate', id:'h', areaId:'life', assistantId:'duet', name:'Health', template:'health-advisor'};

test('T1 · One assistant runs several teammates with separate answers', () => {
  const state = apply(initial(), duet, trainer, health);
  assert.equal(state.assistants.length, 1);
  assert.deepEqual(runningOn(state, 'duet').map(t => t.name), ['Trainer', 'Health']);
  const edited = change(state, {type:'editTeammate', id:'h', answers:['A checkup', 'My notes', 'No'], status:'ready'});
  assert.deepEqual(edited.teammates[0], state.teammates[0]);
  assert.equal(state.teammates[1].status, 'draft');
});

test('T2 · The same job in two areas is two teammates on one assistant', () => {
  const chief = {type:'addTeammate', assistantId:'duet', name:'Chief of staff', template:'chief-of-staff'};
  const state = apply(initial(), duet, {...chief, id:'a', areaId:'life', answers:['The week', '', '']},
    {type:'addArea', id:'biz', name:'Business'}, {...chief, id:'b', areaId:'biz'});
  assert.deepEqual(teamIn(state).map(t => t.id), ['b']);
  assert.deepEqual(teamIn(state, 'biz')[0].answers, ['', '', '']);
  assert.equal(teamIn(state, 'life')[0].answers[0], 'The week');
  assert.throws(() => change(state, {...chief, id:'c', areaId:'biz', name:' chief OF staff '}), /already exists/);
});

test('T3 · Moving a teammate changes only what it runs on', () => {
  const state = apply(initial(), duet, muse, trainer);
  const moved = change(state, {type:'move', id:'t', assistantId:'muse'});
  assert.deepEqual(moved.teammates[0], {...state.teammates[0], assistantId:'muse'});
  assert.equal(chatFor(state, state.teammates[0]), 'shared');
  assert.equal(chatFor(moved, moved.teammates[0]), 'own');
  assert.throws(() => change(state, {type:'move', id:'t', assistantId:'absent'}), /unavailable/);
});

test('Incomplete, unknown and duplicate setups are rejected', () => {
  const state = apply(initial(), duet, trainer);
  for (const action of [
    {...health, template:'toString'}, {...health, answers:['one']},
    {...health, status:'active'}, {...health, areaId:'absent'}, {...health, assistantId:'absent'},
    {...health, id:'t'}, {...duet, id:'x'}, {...muse, separateChats:'maybe'}, {type:'nope'}
  ]) assert.throws(() => change(state, action));
});

const role = (id, name, status = 'ready', template = name) =>
  ({id, name, template, status, answers:status === 'draft' ? ['Started', '', ''] : ['One', 'Two', 'Three']});
const add = (agentId, data) => ({type:'role', agentId, role:data});
function legacy() {
  return [
    {type:'join', agentId:'dot', name:'Dot'},
    add('dot', role('r1', 'Trainer')), add('dot', role('r2', 'Chief of staff', 'draft')),
    {type:'area', id:'work', name:'Work'}, {type:'join', agentId:'dot'},
    add('dot', role('r3', 'Editor', 'paused', 'Custom role'))
  ].reduce(staff.change, staff.initial());
}
function memory(entries) {
  const map = new Map(Object.entries(entries));
  return {getItem:k => map.get(k) ?? null, setItem:(k, v) => map.set(k, v), map};
}

test('T4 · A saved agent converts to one assistant and a teammate per role', () => {
  const old = legacy();
  const before = structuredClone(old);
  const {state, confirm} = convert(old);
  assert.deepEqual(old, before);
  assert.deepEqual(state.assistants.map(a => a.name), ['Dot']);
  assert.deepEqual(state.teammates.map(t => [t.areaId, t.name, t.template, t.status]), [
    ['life', 'Trainer', 'fitness-coach', 'ready'],
    ['life', 'Chief of staff', 'chief-of-staff', 'draft'],
    ['work', 'Editor', 'custom', 'paused']
  ]);
  assert.deepEqual(state.teammates[1].answers, ['Started', '', '']);
  assert.equal(state.selected, 'work');
  assert.deepEqual(confirm, []);
  assert.deepEqual(convert(old).state, state);
});

test('T4 · Previewing stores nothing and accepting keeps the original', () => {
  const raw = JSON.stringify(legacy());
  const storage = memory({[staff.storageKey]:raw});
  const opened = open(storage);
  const {state} = convert(opened.legacy);
  assert.equal(storage.map.size, 1);
  acceptConversion(storage, state, opened.raw);
  assert.equal(storage.getItem(staff.storageKey), raw);
  assert.deepEqual(open(storage).state, state);
  assert.throws(() => acceptConversion(storage, state, opened.raw), /another tab/);
  const edited = memory({[staff.storageKey]:raw + ' '});
  assert.throws(() => acceptConversion(edited, state, raw), /another tab/);
  assert.equal(edited.getItem(teamKey), null);
});

test('An agent named after its job can become a teammate on a named assistant', () => {
  const old = [
    {type:'join', agentId:'a', name:'Morning coach'}, add('a', role('r1', 'Trainer')),
    {type:'join', agentId:'b', name:'Muse'}, add('b', role('r2', 'Calendar assistant'))
  ].reduce(staff.change, staff.initial());
  assert.deepEqual(convert(old).confirm.map(c => c.name), ['Morning coach', 'Muse']);

  const named = convert(old, {a:'Duet'}).state;
  assert.deepEqual(named.assistants.map(a => a.name), ['Muse', 'Duet']);
  assert.deepEqual(named.teammates.map(t => t.name), ['Morning coach', 'Calendar assistant']);

  const shared = convert(old, {a:' muse '}).state;
  assert.equal(runningOn(shared, 'b').length, 2);
  const undecided = convert(old, {a:null}).state;
  assert.equal(undecided.teammates[0].assistantId, null);
  assert.throws(() => convert(old, {a:' '}), /Enter a name/);
  assert.throws(() => convert(legacy(), {dot:'Duet'}), /one role/);
});

test('Two agents with the same role in one area keep distinct names', () => {
  const old = [
    {type:'join', agentId:'a', name:'Dot'}, add('a', role('r1', 'Trainer')),
    {type:'join', agentId:'b', name:'Muse'}, add('b', role('r1', 'Trainer'))
  ].reduce(staff.change, staff.initial());
  const {teammates} = convert(old).state;
  assert.deepEqual(teammates.map(t => t.name), ['Trainer', 'Trainer (Muse)']);
  assert.notEqual(teammates[0].id, teammates[1].id);
});

test('A fresh browser starts empty and damaged data is refused, not replaced', () => {
  assert.deepEqual(open(memory({})).state, initial());
  assert.throws(() => open(memory({[teamKey]:'{"version":3}'})));
  assert.throws(() => open(memory({[staff.storageKey]:'{'})));
  for (const bad of [null, {}, {agents:[], areas:[], selected:'life'},
    {agents:[], selected:'life', areas:[{id:'life', name:'Life', members:[{agentId:'gone', roles:[]}]}]}])
    assert.throws(() => convert(bad), /Could not read/);
});

test('T8 · Removing an assistant keeps its teammates and moves them only if asked', () => {
  const state = apply(initial(), duet, muse, trainer, health);
  const later = change(state, {type:'removeAssistant', id:'duet'});
  assert.deepEqual(later.assistants.map(a => a.id), ['muse']);
  assert.deepEqual(later.teammates, state.teammates.map(t => ({...t, assistantId:null})));
  const moved = change(state, {type:'removeAssistant', id:'duet', assistantId:'muse'});
  assert.equal(runningOn(moved, 'muse').length, 2);
  for (const assistantId of ['duet', 'absent'])
    assert.throws(() => change(state, {type:'removeAssistant', id:'duet', assistantId}), /unavailable/);
});

test('T8 · Removing a teammate leaves the others alone', () => {
  const state = apply(initial(), duet, trainer, health);
  const next = change(state, {type:'removeTeammate', id:'t'});
  assert.deepEqual(next.teammates, [state.teammates[1]]);
  assert.throws(() => change(next, {type:'removeTeammate', id:'t'}), /unavailable/);
});

test('Removing an area removes only its own team, and one area always stays', () => {
  const state = apply(initial(), duet, trainer, {type:'addArea', id:'biz', name:'Business'},
    {...trainer, id:'b', areaId:'biz'});
  const next = change(state, {type:'removeArea', id:'biz'});
  assert.deepEqual(next.teammates.map(t => t.id), ['t']);
  assert.equal(next.selected, 'life');
  assert.equal(next.assistants.length, 1);
  assert.throws(() => change(next, {type:'removeArea', id:'life'}), /at least one area/);
  // The original area is no exception.
  const rest = change(state, {type:'removeArea', id:'life'});
  assert.deepEqual([rest.selected, rest.areas.map(a => a.id), rest.teammates.map(t => t.id)], ['biz', ['biz'], ['b']]);
});
