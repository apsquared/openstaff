import assert from 'node:assert/strict';
import test from 'node:test';
import { showcase, blueprint } from '../demo/exports.mjs';

test('P2 public blueprint starts a dry run without account IDs or inherited permission', () => {
  assert.match(blueprint(), /private dry run/);
  assert.doesNotMatch(blueprint(), /DEMO-01|Hermes|2027-|PRIVATE_CANARY|ENG-07/);
});

test('V4 public conversation follows the five beats without revealing the private owner', () => {
  const { people, steps } = showcase();
  assert.equal(steps.length, 5);
  for (const step of steps) {
    const [route, line] = step.split(' · ');
    const [speaker, receiver] = route.split(' → ');
    assert.ok(people.some(person => person.name === speaker));
    assert.ok(receiver === 'Owner' || people.some(person => person.name === receiver));
    assert.ok(line);
  }
  assert.match(steps[0], /three 25-minute workouts/);
  assert.match(steps[1], /Muse.*five free windows/);
  assert.match(steps[2], /Sage.*Wednesday.*five minutes short/);
  assert.match(steps[3], /Atlas.*Saturday.*three fit/);
  assert.match(steps[4], /Owner.*book.*\?/);
  assert.doesNotMatch(steps.join(), /Sam|DEMO-01|2027-/);
});

import { key, readTasks, updateTasks } from '../demo/tasks.mjs';

function taskStorage() {
  const data = new Map([['agent-board.setup.v1', 'sample']]);
  return { getItem: k => data.get(k) ?? null, setItem: (k,v) => data.set(k,v) };
}

test('Personal list survives reload, completion, reopening and removal independently of setup', () => {
  const store = taskStorage();
  assert.deepEqual(readTasks(store), []);
  const [task] = updateTasks(store, {type:'add', title:'  Library visit  '});
  assert.equal(task.title, 'Library visit');
  for (const done of [true, false]) {
    updateTasks(store, {type:'check', id:task.id, done});
    assert.deepEqual(readTasks(store), [{...task, done}]);
  }
  updateTasks(store, {type:'remove', id:task.id});
  assert.deepEqual(readTasks(store), []);
  assert.equal(store.getItem('agent-board.setup.v1'), 'sample');
});

test('Personal list refuses invalid inputs and preserves unreadable storage', () => {
  const store = taskStorage();
  for (const title of [' ', 'x'.repeat(241)]) assert.throws(() => updateTasks(store, {type:'add', title}));
  for (const raw of ['{', '{}', '[null]', '[{"id":"a"}]']) {
    store.setItem(key, raw);
    assert.throws(() => updateTasks(store, {type:'add', title:'Test'}));
    assert.equal(store.getItem(key), raw);
  }
});
