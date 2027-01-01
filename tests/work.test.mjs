import test from 'node:test';
import assert from 'node:assert/strict';
import { lineup } from '../app/lineup.mjs';
import { hours, links, moment, origins, said, short, work } from '../app/work.mjs';
import { crosswalk } from '../server/crosswalk.mjs';
import { sampleCrosswalk, sampleTeam } from '../server/sample.mjs';

const read = async () => { const me = crosswalk(sampleCrosswalk().call); return {Work:await me.board('crumbwork24'), Personal:await me.board('crumbhome24')}; };
const see = (boards, team = sampleTeam) => work(lineup(team, boards), boards);
const NOW = new Date(2027, 2, 10, 14, 0), hour = h => new Date(NOW - h * 36e5).toISOString();
// A task that ended `ago` hours before NOW, and was added an hour before that.
const task = (id, who, ago, more = {}) => ({id, title:id, status:'done', step:0, steps:0, job:'', created:hour(ago + 1), updated:hour(ago), doneAt:hour(ago), for:who === 'you' ? 'you' : who.split(' (')[0], forLabel:who, by:'Chief of staff', details:'', after:[], stuck:'', note:'', doneBy:who === 'you' ? 'openstaff' : who, ...more});
const DEV = 'Developer (Codex)', MARK = 'Marketing (Duet)';
const on = (tasks, posts = []) => { const boards = {Work:{posts, tasks, people:[], topics:[]}}; return work(lineup(sampleTeam, boards), boards, NOW); };

test('Each role shows what it’s on now, and why it isn’t moving', async () => {
  const {roles} = see(await read()), now = id => roles[id].now[0];
  assert.deepEqual(Object.entries(roles).map(([id, r]) => [id, r.state]), [['marketing','waiting'],['chief','free'],['research','open'],['developer','waiting'],['you','open'],['calendar','free'],['travel','stuck']]);
  assert.equal(now('marketing').why, 'Waiting for Researcher');
  assert.equal(now('developer').why, 'Starts when you open Codex');
  assert.equal(now('travel').why, 'The train site is down.');
  assert.deepEqual([now('you').title, now('you').since.time], ['Approve the newsletter draft', '11:03 am'], 'your step starts when the one before it ends');
});

test('Recent actions are finished tasks and messages, newest first', async () => {
  const boards = await read(), {roles} = see(boards);
  for (const r of Object.values(roles)) assert(r.did.every((a, i) => !i || r.did[i - 1].at >= a.at));
  assert.equal(roles.travel.did.find(a => a.kind === 'done').title, 'Find hotels near the station for March');
  assert.equal(roles.marketing.did.filter(a => a.kind === 'said').length, boards.Work.posts.filter(p => p.from === 'Marketing').length);
});

test('A finished thing brings together everyone who worked on it, in order', async () => {
  const {outcomes} = see(await read()), one = title => outcomes.find(o => o.title === title);
  assert.deepEqual(outcomes.map(o => o.title), ['Plan the week','Find hotels near the station for March','Holiday hours','Write a caption for the new oven photo','Find a time for the car check','Compare flour suppliers before the spring order','A page for birthday cakes']);
  const cakes = one('A page for birthday cakes');
  assert.deepEqual(cakes.crew, ['research','marketing','you','developer']);
  assert.equal(cakes.result, 'The birthday cake page is live, and the menu links to it. Checked on a phone and a computer.');
  assert.deepEqual(cakes.links, ['https://bakery.example/birthday-cakes']);
  assert.deepEqual(one('Compare flour suppliers before the spring order').crew, ['you','research'], 'your answer and the work it started belong together');
});

test('Tasks that name each other become one thing, and a passing mention doesn’t join two', () => {
  const tasks = [task('ask001','you',20,{title:'Stop orders without a phone number?', note:'Build it'}), task('make01',DEV,18,{details:'Picked by the person on task #ask001.', note:'Built. Your review is task look01.'}),
    task('look01','you',16,{note:'Approve'}), task('live01',DEV,14,{details:'Approved in look01, for make01.', note:'It’s live. The menu (menu01) will need the same.\nProof: https://bakery.example/orders'}),
    task('menu01',MARK,12,{title:'Write the menu', note:'Written.'})];
  assert.deepEqual([...origins(tasks)], [['make01','ask001'],['live01','look01'],['look01','make01']]);
  assert.deepEqual(on(tasks).outcomes.map(o => [o.title, o.crew, o.steps.length]), [['Write the menu',['marketing'],1], ['Stop orders without a phone number',['you','developer'],4]]);
});

test('Work that isn’t finished isn’t shown as done, and neither is an answer nothing came of', () => {
  const step = (n, more) => ({step:n, steps:2, job:'Spring menu', created:hour(9), ...more});
  const half = [task('one001',MARK,8,step(1)), task('two001','you',7,step(2,{status:'open', doneAt:''}))];
  assert.deepEqual(on(half).outcomes, []);
  assert.deepEqual(on([task('no0001','you',5,{note:'Not now'})]).outcomes, []);
  assert.deepEqual(on([task('fail01',DEV,5,{status:'failed'})]).outcomes, []);
  assert.deepEqual(on([task('roll01',DEV,5,{title:'Roll call: confirm your setup', note:'Name: Developer'})]).outcomes, []);
  const [o] = on([task('made01',DEV,5,{note:'Built.'}), task('next01','you',4,{status:'open', doneAt:'', title:'Look at it', details:'For made01.'})]).outcomes;
  assert.deepEqual(o.next, [{title:'Look at it', yours:true}], 'what’s left is said');
});

test('An agent outside your team is named where it helped, but doesn’t count alone', () => {
  const timer = 'Oven timer (Timer)', w = on([task('bake01',DEV,5,{note:'Baked.'}), task('time01',timer,4,{details:'For bake01.', note:'12 minutes.'}), task('solo01',timer,3)]);
  assert.deepEqual(w.outcomes.map(o => [o.crew, o.result]), [[['developer','guest-oven-timer'],'Baked.']]);
  assert.equal(w.guests['guest-oven-timer'].name, 'Oven timer');
});

test('Whoever checked a task off gets it, unless that isn’t someone on your team', () => {
  assert.deepEqual(on([task('swap01',DEV,5,{doneBy:MARK})]).outcomes[0].crew, ['marketing']);
  assert.deepEqual(on([task('swap02',DEV,5,{doneBy:'Codex'})]).outcomes[0].crew, ['developer']);
});

test('Your task closed by an agent is shown as its doing, never as your answer or as its finished work', () => {
  const ask = (by, name) => task('ask001','you',20,{title:'Stop orders without a phone number?', note:'Build it', doneBy:by, closedBy:name}), made = task('make01',DEV,18,{details:'Picked by the person on task #ask001.', note:'Built.'});
  const w = on([ask(MARK, 'Marketing'), made]);
  assert.deepEqual([w.outcomes[0].crew, w.outcomes[0].steps.map(s => s.closed)], [['marketing','developer'], [true,false]]);
  assert.deepEqual([w.roles.you.did, w.roles.marketing.did.map(a => a.kind)], [[], ['closed']]);
  assert.deepEqual(on([ask('Oven timer (Timer)', 'Oven timer'), made]).outcomes[0].crew, ['guest-oven-timer','developer'], 'also one outside your team');
  assert.deepEqual(on([ask(MARK, 'Marketing')]).outcomes, [], 'closing it isn’t a finished thing');
});

test('A note is trimmed to what there is to read', () => {
  assert.equal(said('post ab12cd: the draft is ready.\nProof: post ab12cd'), 'The draft is ready.');
  assert.equal(said('post ab12cd has the cause.'), 'Post ab12cd has the cause.');
  assert.deepEqual(links('See https://a.example/x.\nProof: https://b.example/y, https://a.example/x'), ['https://b.example/y','https://a.example/x']);
  assert.equal(short('One. Two is longer than that. Three.', 30), 'One. Two is longer than that.');
  assert.equal(short('Averyveryverylongword '.repeat(4), 30), 'Averyveryverylongword…');
  assert.equal(short('Short.'), 'Short.');
});

test('Days are said the way messages say them, and both days on the line use the same hours', () => {
  assert.deepEqual([0, 15, 40].map(h => moment(+NOW - h * 36e5, NOW)).map(m => [m.day, m.time, m.ago]), [['Today','2:00 pm',0], ['Yesterday','11:00 pm',1], ['Mon, Mar 8','10:00 pm',2]]);
  const at = h => ({...moment(+NOW - h * 36e5, NOW)}), day = hours({a:{did:[at(6), at(28)]}}, NOW);
  assert.deepEqual([day.from, day.to], [8, 15]);
  assert.equal(day.spot(at(6)), 50);
  assert(Math.abs(day.spot(at(28)) - 2 / 7 * 50) < 1e-9);
});

test('It still works when a board can’t be read', () => {
  const w = see({});
  assert.deepEqual([w.outcomes.length, w.roles.travel.state], [0, 'free']);
});
