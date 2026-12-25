import test from 'node:test';
import assert from 'node:assert/strict';
import { exampleWorkspace, prepareDemo, demoChange, demoKey, areaOf, choices, ready, blocked, openTasks,
  waitingOn, selfCheck, speaker, threadPosts } from '../demo/fiction.mjs';
import { change, teamKey, teamIn } from '../demo/team.mjs';
import { setupSheets } from '../demo/sheets.mjs';
import { storageKey as legacyKey } from '../demo/staff.mjs';
import { asset } from '../server/assets.mjs';
import { GET as tasks } from '../api/personal-tasks.js';
import { GET as conversations } from '../api/conversations.js';

test('The example uses the shared model, its own storage and per-area threads', () => {
  assert.equal(new Set([demoKey,teamKey,legacyKey,'openstaff.demo.v1']).size,4);
  const state = prepareDemo(exampleWorkspace());
  assert.equal(state.assistants.length,3);
  assert.deepEqual(teamIn(state).map(t=>t.assistantId),['duet','duet','muse','hermes']);
  assert(setupSheets(state).every(s=>s.status === 'current'));
  for (const area of state.areas) {
    const members = teamIn(state,area.id).map(t=>t.id);
    assert(area.tasks.length && area.tasks[0].posts.length > 1);
    for (const task of area.tasks) for (const post of task.posts)
      assert(members.includes(post.author) && members.includes(post.recipient));
  }
});

test('Default HTML blocks live requests and personal HTML explicitly enables same-origin reads', async () => {
  const page = (await asset('demo/index.html')).toString();
  assert.match(page,/data-mode="demo"/);
  assert.match(page,/connect-src 'none'/);
  const personal = await asset('demo/index.html',true);
  assert.match(personal,/data-mode="personal"/);
  assert.match(personal,/connect-src 'self'/);
  assert.match(personal,/src="\/demo\/team-view\.mjs"/);
  assert.match(page,/src="\/demo\/workspace\.mjs"/);
  assert.doesNotMatch(personal,/OpenStaff · Demo/);
});

test('Hosted demo rejects both API routes before reading a request', async () => {
  const mode = process.env.OPENSTAFF_MODE;
  try {
    delete process.env.OPENSTAFF_MODE;
    for (const route of [tasks,conversations]) assert.equal((await route()).status,503);
  } finally {
    if (mode !== undefined) process.env.OPENSTAFF_MODE = mode;
  }
});

const start = () => prepareDemo(exampleWorkspace());
const task = state => areaOf(state).tasks.find(t=>t.id === areaOf(state).thread);
const step = (state,type,fields={}) => demoChange(state,{id:task(state).id,type,...fields});
const edit = (state,action) => prepareDemo(change(state,action),state);

test('Revisions invalidate approval, and completion is durable and final', () => {
  const before = start();
  const revised = step(before,'revise',{text:'Later please'});
  assert.throws(()=>step(revised,'approve',{proposal:task(before).proposal}));
  const next = step(revised,'propose',{text:'Noon'});
  assert.throws(()=>step(next,'approve',{proposal:task(before).proposal}));
  const done = step(next,'approve',{proposal:'Noon'});
  const restored = prepareDemo(JSON.parse(JSON.stringify(done)));
  assert.equal(task(restored).status,'done');
  assert.equal(task(restored).posts.length,7);
  assert.equal(task(before).status,'review');
  assert.throws(()=>step(done,'approve',{proposal:'Noon'}));
});

test('Missed pickup preserves ownership, withdrawal restores approval and acceptance keeps evidence', () => {
  const state = start();
  const missed = step(step(state,'offer',{target:'calendar'}),'miss');
  assert.equal(task(missed).owner,'trainer');
  assert.throws(()=>step(missed,'approve',{proposal:task(state).proposal}));
  assert.equal(task(step(missed,'withdraw')).status,'review');
  const accepted = step(missed,'accept');
  assert.equal(task(accepted).owner,'calendar');
  assert.equal(task(accepted).proposal,undefined);
  assert.deepEqual(task(accepted).posts.slice(0,4),task(state).posts);
});

test('Teammates in another area, unknown ones and the owner cannot be asked for a review', () => {
  const state = start();
  for (const partner of ['trainer','reviewer','absent']) {
    assert.throws(()=>step(state,'new',{id:'x',text:'Test',target:'trainer',partner}));
  }
  assert.equal(areaOf(state).tasks.length,2);
});

test('A review stays in the same thread through a rename', () => {
  const state = start();
  const picked = step(step(state,'new',{id:'x',text:'Plan a hike',target:'trainer',partner:'calendar'}),'accept');
  assert.doesNotMatch(task(picked).posts.at(-1).brief,/self-check/);
  const reviewed = step(picked,'reply',{text:'Try the lake'});
  const renamed = edit(reviewed,{type:'editTeammate',id:'calendar',name:'Sky'});
  assert.equal(threadPosts(renamed,task(renamed)).at(-1).author,'Sky');
  assert.equal(task(renamed).status,'working');
  assert.deepEqual(renamed.areas[1],state.areas[1]);
});

test('A review by a teammate on the same assistant is recorded as a self-check', () => {
  const state = start();
  assert(selfCheck(state,'trainer','chief'));
  assert(!selfCheck(state,'trainer','calendar'));
  const picked = step(step(state,'new',{id:'x',text:'Plan a hike',target:'trainer',partner:'chief'}),'accept');
  assert.match(task(picked).posts.at(-1).brief,/self-check/);
  const homeless = edit(state,{type:'removeAssistant',id:'duet'});
  assert(!selfCheck(homeless,'trainer','chief'));
});

test('Paused teammates and those without an assistant cannot pick up work or have it approved', () => {
  const state = start();
  const paused = edit(step(state,'offer',{target:'calendar'}),{type:'editTeammate',id:'calendar',status:'paused'});
  assert.throws(()=>step(paused,'accept'));
  const homeless = edit(state,{type:'removeAssistant',id:'duet'});
  assert(blocked(homeless,task(homeless)));
  assert.throws(()=>step(homeless,'approve',{proposal:task(state).proposal}));
  const moved = edit(homeless,{type:'move',id:'trainer',assistantId:'muse'});
  assert.equal(task(moved).owner,'trainer');
  assert.equal(task(step(moved,'approve',{proposal:task(state).proposal})).status,'done');
});

test('Removing a teammate keeps its tasks, its name and a way to continue', () => {
  const state = start();
  assert.equal(openTasks(state,'demo-life','trainer').length,2);
  const removed = JSON.parse(JSON.stringify(edit(state,{type:'removeTeammate',id:'trainer'})));
  assert.equal(speaker(removed,'trainer'),'Trainer (removed)');
  assert.equal(threadPosts(removed,task(removed))[0].author,'Trainer (removed)');
  assert(blocked(removed,task(removed)));
  assert.throws(()=>step(removed,'approve',{proposal:task(state).proposal}));
  const taken = step(step(removed,'offer',{target:'chief'}),'accept');
  assert.equal(task(taken).owner,'chief');
  assert(!blocked(taken,task(taken)));
});

test('A review can be skipped only when the reviewer is unavailable', () => {
  const created = step(start(),'new',{id:'x',text:'Plan a hike',target:'trainer',partner:'calendar'});
  assert.throws(()=>step(created,'skip'));
  const early = step(edit(created,{type:'removeTeammate',id:'calendar'}),'skip');
  assert.equal(waitingOn(early,task(early)),'trainer');
  assert.equal(task(step(early,'accept')).status,'working');
  const picked = step(created,'accept');
  assert.throws(()=>step(picked,'skip'));
  const late = edit(picked,{type:'removeTeammate',id:'calendar'});
  assert.equal(waitingOn(late,task(late)),'calendar');
  assert.equal(task(step(late,'skip')).status,'working');
});

test('A new area is empty, and removing one takes only its own tasks', () => {
  const state = start();
  const added = edit(state,{type:'addArea',id:'weekend',name:'Weekend'});
  assert.deepEqual(areaOf(added).tasks,[]);
  assert.deepEqual(choices(added),[]);
  assert(!ready(added,'trainer'));
  assert.throws(()=>demoChange(added,{type:'open',id:'plan'}));
  const removed = edit(added,{type:'removeArea',id:'demo-work'});
  assert.deepEqual(removed.areas.map(a=>a.id),['demo-life','weekend']);
  assert.deepEqual(removed.areas[0],state.areas[0]);
});
