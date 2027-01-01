import test from 'node:test';
import assert from 'node:assert/strict';
import { arches, closest, exchange, lineup } from '../app/lineup.mjs';
import { crosswalk } from '../server/crosswalk.mjs';
import { sampleCrosswalk, sampleTeam } from '../server/sample.mjs';

const read = async () => { const me = crosswalk(sampleCrosswalk().call); return {Work:await me.board('crumbwork24'), Personal:await me.board('crumbhome24')}; };
const seat = (l, id) => l.seats.find(s => s.id === id);

test('The dashboard puts you between your teams, and roles on the same agent side by side', async () => {
  const l = lineup(sampleTeam, await read());
  assert.deepEqual(l.seats.map(s => s.id), ['marketing','chief','research','developer','you','calendar','travel']);
  assert.deepEqual(l.agents.map(a => [a.name, a.from, a.to]), [['Duet',0,1],['Dot',1,2],['Grok',2,3],['Codex',3,4],['Muse',5,7]]);
  assert.deepEqual(l.groups.map(g => [g.id, g.from, g.to]), [['Work',0,4],['Personal',5,7]]);
  assert.deepEqual([l.roles, l.crew], [6, 5]);
  const one = lineup({...sampleTeam, roles:['calendar']}, {});
  assert.deepEqual(one.seats.map(s => s.id), ['calendar','you']);
});

test('Its numbers come from real messages and tasks', async () => {
  const boards = await read(), l = lineup(sampleTeam, boards), pair = (a, b) => l.pairs.find(p => [p.a, p.b].sort().join() === [a, b].sort().join())?.count;
  assert.equal(l.messages, boards.Work.posts.length + boards.Personal.posts.length);
  assert.equal(pair('marketing', 'chief'), 6);
  assert.equal(pair('marketing', 'developer'), 1);
  assert.equal(pair('developer', 'travel'), undefined);
  assert.equal(l.needYou, 3);
  assert.deepEqual(seat(l, 'travel').tasks, {open:0, waiting:0, stuck:1, failed:0, done:1});
  assert.deepEqual(seat(l, 'research').tasks, {open:1, waiting:0, stuck:0, failed:0, done:3});
  assert.equal(l.todo, 4); assert.equal(l.done, 15);
  assert(l.beats.every((b, i) => !i || l.beats[i - 1].at <= b.at));
});

test('A message to everyone draws no arch, and an agent outside the team isn’t shown', async () => {
  const boards = await read(), before = lineup(sampleTeam, boards), post = {...boards.Work.posts[0], replyTo:'', task:''};
  boards.Work.posts.push({...post, id:'x1', from:'you', tool:'', to:'', toLabel:''}, {...post, id:'x2', from:'Oven timer', tool:'', to:'you', toLabel:'owner'}, {...post, id:'x3', from:'Marketing', tool:'Duet', to:'Oven timer', toLabel:'Oven timer'});
  const l = lineup(sampleTeam, boards);
  assert.deepEqual(l.pairs, before.pairs);
  assert.equal(l.messages, before.messages + 2);
  assert.deepEqual(l.beats.filter(b => /x\d$/.test(b.id)).map(b => [b.id, b.all]), [['Work x1', true]]);
});

test('It carries no message, task title or topic', async () => {
  const boards = await read(), values = x => x && typeof x === 'object' ? Object.values(x).flatMap(values) : [String(x)], all = values(lineup(sampleTeam, boards)).join('\n');
  for (const b of Object.values(boards)) {
    for (const p of b.posts) assert(!all.includes(p.text), p.text);
    for (const t of b.tasks) assert(!all.includes(t.title), t.title);
    for (const t of b.topics.filter(t => t !== 'general')) assert(!all.split('\n').includes(t), t);
  }
});

test('Pressing an arch gives the messages it counts, in order, and nobody else’s', async () => {
  const boards = await read(), l = lineup(sampleTeam, boards);
  for (const pair of l.pairs) {
    const said = exchange(l, boards, pair);
    assert.equal(said.length, pair.count, pair.key);
    assert(said.every(p => [pair.a, pair.b].includes(p.sender) && p.text), pair.key);
    assert(said.every((p, i) => !i || said[i - 1].at <= p.at), pair.key);
  }
  const said = exchange(l, boards, l.pairs.find(p => p.key === 'marketing chief'));
  assert.deepEqual(said.map(p => [p.id, p.sender, p.topic, p.group]), [['n7','chief','newsletter','Work'], ['a1','chief','agents','Work'], ['n7b','marketing','newsletter','Work'], ['a2','marketing','agents','Work'], ['a3','chief','agents','Work'], ['a4','marketing','agents','Work']]);
  assert(said.every(p => !p.answers), 'nothing is quoted that is already there');
  const trip = exchange(l, boards, l.pairs.find(p => p.key === 'you travel'));
  assert.deepEqual(trip.map(p => [p.id, p.answers?.id ?? '']), [['m2','m1'], ['m4','']]);
});

test('It still works when a board can’t be read', () => {
  const l = lineup(sampleTeam, {});
  assert.deepEqual([l.seats.length, l.messages, l.pairs.length, l.since], [7, 0, 0, '']);
});

test('Arches stay on their own seat, side by side, and get thicker with more messages', () => {
  const ids = Array.from({length:14}, (_, i) => 's' + i), spots = ids.map((id, i) => ({id, mid:50 + i * 100, size:100}));
  const pairs = ids.flatMap((a, i) => ids.slice(i + 1).map((b, j) => ({key:a + ' ' + b, a, b, count:1 + (i * 7 + j * 3) % 20})));
  const all = arches(pairs, spots, 300);
  for (const s of spots) {
    const feet = all.filter(x => x.a === s.id || x.b === s.id).map(x => ({at:x.a === s.id ? x.from : x.to, width:x.width})).sort((x, y) => x.at - y.at);
    assert.equal(feet.length, 13);
    assert(feet[0].at - feet[0].width / 2 >= s.mid - s.size / 2 && feet.at(-1).at + feet.at(-1).width / 2 <= s.mid + s.size / 2, s.id);
    feet.slice(1).forEach((f, i) => assert(f.at - f.width / 2 >= feet[i].at + feet[i].width / 2 - .01, s.id));
  }
  for (const x of all) assert(x.reach + x.width / 2 <= 300.01);
  const [few, many] = arches([{key:'a b', a:'a', b:'b', count:2}, {key:'b c', a:'b', b:'c', count:9}], ['a','b','c'].map((id, i) => ({id, mid:i * 100, size:100})), 200).sort((x, y) => x.count - y.count);
  assert(many.width > few.width);
  assert.deepEqual(arches([], spots, 300), []);
});

test('Pointing near a line finds it, and the one on top wins', () => {
  const all = arches([{key:'a c', a:'a', b:'c', count:4}, {key:'a b', a:'a', b:'b', count:4}], ['a','b','c'].map((id, i) => ({id, mid:50 + i * 200, size:100})), 200);
  for (const x of all) {
    const mid = (x.from + x.to) / 2;
    assert.equal(closest(all, mid, x.reach, 10).key, x.key);
    assert.equal(closest(all, mid, x.reach + x.width / 2 + 8, 10).key, x.key, 'a near miss still counts');
  }
  assert.equal(closest(all, 157, 20, 10), null);
  assert.equal(closest([], 0, 0, 10), null);
  const twin = [{key:'under', from:0, to:100, reach:50, width:20}, {key:'top', from:0, to:100, reach:50, width:10}];
  assert.equal(closest(twin, 50, 50, 10).key, 'top');
});
