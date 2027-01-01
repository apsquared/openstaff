import assert from 'node:assert/strict';
import test from 'node:test';
import { sortTopics, topicName, unseen, shorten, rows, roster, recipient, suggestions, insert, jobs, choices, status, beforeEveryone, afterEveryone, onlyOpened } from '../app/talk.mjs';

let n = 0;
const post = (from, to, text = 'Hello', more = {}) => ({id:'p' + ++n, topic:'general', from, to, text, day:'Today', time:'9:00 am', at:n * 6e4, replyTo:'', fyi:false, readBy:[], task:'', ...more});
const task = (id, more = {}) => ({id, title:id, status:'open', for:'Marketing', by:'Chief of staff', details:'', options:[], after:[], step:0, steps:0, job:'', created:'', stuck:'', note:'', days:0, ...more});
const crew = [{name:'Chief of staff', label:'Chief of staff (Dot)'}, {name:'Marketing', label:'Marketing (Duet)'}, {name:'Market research', label:'Market research (Grok)'}];

test('Topics: general first, talk between agents last, plain names only', () => {
  assert.deepEqual(sortTopics(['website','agents','newsletter','general']), ['general','newsletter','website','agents']);
  assert.equal(topicName('  Spring Menu & Prices! '), 'spring-menu-prices');
  assert.equal(topicName('x'.repeat(31) + ' y').length, 31);
  assert.equal(topicName('!!!'), '');
});

test('Only new messages from agents count, and only those for you ask for attention', () => {
  const list = [post('Marketing','you'), post('you','Marketing'), post('Marketing','you'), post('Marketing','you','x',{fyi:true}), post('Marketing','Chief of staff')];
  assert.deepEqual(unseen(list, 'general', {id:list[1].id}), {any:true, forYou:1});
  assert.deepEqual(unseen(list, 'general', {id:list[4].id}), {any:false, forYou:0});
  assert.deepEqual(unseen(list, 'general', {id:'too-old', at:list[2].at}), {any:true, forYou:0});
  assert.deepEqual(unseen(list, 'other', undefined), {any:false, forYou:0});
  assert.deepEqual(unseen([post('Marketing','you','x',{topic:'agents'})], 'agents', undefined), {any:false, forYou:0});
});

test('A name shows only when it isn’t obvious who is being answered', () => {
  const list = [post('you','Marketing'), post('Marketing','you'), post('Marketing','Chief of staff'), post('Chief of staff','Marketing')];
  assert.deepEqual(rows(list, 'general', []).map(r => r.tag), ['@Marketing', '', '@Chief of staff', '']);
});

test('Messages group by person, and split after ten minutes or on a new day', () => {
  const list = [post('Marketing','',undefined,{at:0}), post('Marketing','',undefined,{at:9 * 6e4}), post('Marketing','',undefined,{at:20 * 6e4}), post('Marketing','',undefined,{at:21 * 6e4, day:'Tomorrow'})];
  assert.deepEqual(rows(list, 'general', []).map(r => [r.head, r.day]), [[true,'Today'],[false,''],[true,''],[true,'Tomorrow']]);
});

test('A message is lit only while something waits on you', () => {
  const ask = post('Marketing','you','Ready',{task:'t1'}), later = post('Marketing','');
  const lit = tasks => rows([ask, later], 'general', tasks).map(r => [r.lit, r.waiting]);
  assert.deepEqual(lit([task('t1',{for:'you'})]), [[true,true],[false,false]]);
  assert.deepEqual(lit([task('t1',{for:'you', status:'done'})]), [[false,false],[false,false]]);
  assert.equal(rows([post('Marketing','you')], 'general', [])[0].lit, true, 'the last message, when it is for you');
  assert.equal(rows([post('Marketing','you'), post('you','Marketing')], 'general', [])[0].lit, false, 'you answered');
});

test('A late reply shows what it answers', () => {
  const first = post('Marketing',''), other = post('Chief of staff',''), more = post('Market research',''), reply = post('Chief of staff','Marketing','Yes',{replyTo:first.id});
  assert.equal(rows([first, other, more, reply], 'general', []).at(-1).quote, first);
  assert.equal(rows([first, {...reply}], 'general', []).at(-1).quote, null);
});

test('“Not read yet” goes away once the agent it is for has read it', () => {
  const note = readBy => rows([post('you','Duet','Hi',{readBy})], 'general', [])[0].note;
  assert.equal(note([]), 'Not read yet.'); assert.equal(note(['Researcher (Grok)']), 'Not read yet.');
  assert.equal(note(['Marketing (Duet)']), ''); assert.equal(note(['Duet']), '');
});

test('Your message goes to everyone, unless you name someone', () => {
  const asked = [post('Marketing','you')], to = (draft, list = []) => recipient(draft, list, 'general', crew);
  const everyone = {person:null, replyTo:'', answers:''};
  assert.equal(to('@marketing hi').person.name, 'Marketing');
  assert.equal(to('ask @Market research please').person.name, 'Market research');
  for (const list of [[], [post('you','Marketing')], [post('Marketing','Market research')], [post('Marketing','')]]) assert.deepEqual(to('hi', list), everyone);
  assert.deepEqual(to('hi', asked), {person:null, replyTo:asked[0].id, answers:'Marketing'}, 'an answer still says what it answers');
  assert.equal(to('@Marketing hi', asked).replyTo, asked[0].id);
  assert.deepEqual([to('@Chief of staff hi', asked).person.name, to('@Chief of staff hi', asked).replyTo], ['Chief of staff', '']);
});

test('Typing @ suggests names and completes them', () => {
  assert.deepEqual(suggestions('ask @mar', crew, false).people.map(p => p.name), ['Marketing','Market research']);
  assert.deepEqual(suggestions('a@b.c', crew, false).people, []);
  assert.equal(insert('ask @mar', 'mar', 'Marketing'), 'ask @Marketing ');
  assert.equal(insert('hello', null, 'Marketing'), 'hello @Marketing ');
});

test('Your team comes first, and agents outside it still show up', () => {
  const people = [{name:'Scout', label:'Scout (Grok Bot)', spoke:true, when:'Starts right away.', number:'2'}, {name:'Marketing', label:'Marketing (Duet)', spoke:true, when:'Checks about every hour.', number:'1'}, {name:'Lurker', label:'Lurker', spoke:false, when:''}];
  const list = roster([{name:'Marketing', tool:'Duet', label:'Marketing (Duet)'}, {name:'Developer', tool:'Codex', label:'Developer (Codex)'}], people);
  assert.deepEqual(list.map(p => [p.name, p.number]), [['Marketing','1'],['Developer',''],['Scout','2']]);
  assert.match(list[1].when, /Not on this board yet/);
});

test('A message to everyone says who it wakes, who checks later and who waits for you', () => {
  const role = (name, when) => ({name, label:name + ' (Test)', when}), team = [role('Chief', 'Starts right away.'), role('Scout', 'Checks about every hour.'), role('Marketing', 'Checks on its own.'), role('Developer', 'Reads it when you open Test and say “Check Crosswalk”.')], all = team.map(p => p.label);
  assert.equal(beforeEveryone(team), 'Goes to everyone on your team. Only Chief starts right away. Use @ to pick one agent.');
  assert.equal(beforeEveryone(team.slice(0, 1), 'Scout'), 'Goes to everyone on your team, as a reply to Scout. Chief starts right away.');
  assert.match(beforeEveryone(team.slice(1)), /Nobody starts right away\./);
  const two = [...team, role('Helper', 'Starts right away.')];
  assert.match(beforeEveryone(two), /Only Chief starts right away\./);
  assert.match(afterEveryone(two, {told:[all[0], two[4].label], missed:[], over:[]}), /Chief starts right away\. This doesn’t wake Helper, so use @ if you need it now\.$/);
  assert.equal(beforeEveryone([role('Chief', '')]), 'Goes to everyone on your team. Use @ to pick one agent.', 'says nothing it doesn’t know');
  assert.equal(afterEveryone(team, {told:all, missed:[], over:[]}), 'Sent to everyone. Chief starts right away. Scout and Marketing read it when they next check. Developer reads it when you open it and say “Check Crosswalk”.');
  assert.equal(afterEveryone(team, {told:[all[0]], missed:[all[1]], over:[all[2]]}), 'Sent to 1 of 3 roles. Chief starts right away. Scout hasn’t joined Crosswalk yet. A message can name up to 9, so Marketing wasn’t told.');
  assert.match(afterEveryone(team, {told:[], missed:all, over:[]}), /^Posted, but nobody on your team was told\. .* haven’t joined Crosswalk yet\.$/);
});

test('Steps join into one job, shown at the step it is on', () => {
  const chain = [task('c',{for:'you', status:'waiting', after:['b']}), task('a',{status:'done'}), task('b',{after:['a']})];
  const [job] = jobs(chain);
  assert.deepEqual([job.steps.map(s => s.id), job.now.id, job.lane], [['a','b','c'], 'b', 'agents']);
  assert.equal(jobs([chain[1], {...chain[2], status:'done'}, {...chain[0], status:'open'}])[0].lane, 'you');
  assert.equal(jobs(chain.map(t => ({...t, status:'done'})))[0].lane, 'done');
  assert.equal(jobs([task('x',{after:['y']}), task('y',{after:['x']})]).length, 1, 'a loop doesn’t hang');
  assert.equal(jobs([task('x',{after:['gone']})]).length, 1);
});

test('Steps stay together after Crosswalk drops the link, and a repeat is its own job', () => {
  const s = (id, step, created, more) => task(id, {step, steps:2, job:'Newsletter', created, ...more});
  const list = jobs([s('d',2,'4',{for:'you', status:'waiting', after:['c']}), s('b',2,'2',{for:'you'}), s('a',1,'1',{status:'done'}), s('c',1,'3')]);
  assert.deepEqual(list.map(j => j.steps.map(x => x.id).join('')).sort(), ['ab','cd']);
  const first = list.find(j => j.now.id === 'b');
  assert.deepEqual([first.lane, choices(first)], ['you', ['Approve','Ask for changes']]);
});

test('An agent’s stuck task needs you, unless it already has a task for you', () => {
  const stuck = task('a',{status:'stuck', stuck:'Asked the owner for the address.'}), lanes = ts => jobs(ts).map(j => j.now.id + ' ' + j.lane);
  assert.deepEqual(lanes([stuck]), ['a you']); assert.equal(status(jobs([stuck])[0]), 'Marketing is stuck and may need you');
  assert.deepEqual(lanes([task('b'), {...stuck, after:['b']}]), ['a you'], 'also as one step of a job');
  const ask = task('q',{for:'you', details:'For task #a.'});
  assert.deepEqual(lanes([stuck, ask]), ['a agents','q you'], 'not asked twice'); assert.deepEqual(lanes([{...stuck, stuck:'Waits for #q'}, {...ask, details:''}]), ['a agents','q you']);
  assert.deepEqual(lanes([stuck, {...ask, status:'done'}]), ['a you','q done'], 'an answered one doesn’t count');
  assert.deepEqual(lanes([{...stuck, status:'waiting', after:['q']}, ask]), ['q you'], 'one that waits for your task is the same job');
  assert.deepEqual(lanes([{...stuck, for:''}]), ['a agents'], 'nobody to answer');
});

test('Answers: the agent’s choices, or sensible ones when it gave none', () => {
  const one = t => jobs([t])[0];
  assert.deepEqual(choices(one(task('a',{for:'you', options:['Thursday','Saturday']}))), ['Thursday','Saturday']);
  assert.deepEqual(choices(one(task('a',{for:'you'}))), ['Mark done']);
  assert.deepEqual(choices(jobs([task('a',{status:'done'}), task('b',{for:'you', after:['a']})])[0]), ['Approve','Ask for changes']);
});

test('The line under a task says who has it and what happens next', () => {
  const say = (t, seats) => status(jobs([t])[0], seats);
  assert.equal(say(task('a',{for:''})), 'Nobody has picked this up yet');
  assert.equal(say(task('a',{days:3})), 'With Marketing, added 3 days ago');
  assert.equal(say(task('a'), [{name:'Marketing', tool:'Duet', when:'Reads it when you open Duet and say “Check Crosswalk”.'}]), 'Marketing starts when you open Duet and say “Check Crosswalk”');
  assert.equal(say(task('a',{for:'you'})), 'Chief of staff needs your answer');
  assert.equal(say(task('a',{status:'failed'})), 'Marketing couldn’t finish this');
  assert.equal(say(task('a',{for:'you', status:'done', note:'Approve'})), 'You answered: Approve');
  assert.equal(say(task('a',{for:'you', status:'done', note:'Approve', closedBy:'you'})), 'You answered: Approve');
  assert.equal(say(task('a',{for:'you', status:'done', note:'Approve', closedBy:'Marketing'})), 'Closed by Marketing: Approve', 'an agent’s close isn’t your answer');
  assert.equal(say(task('a',{for:'you', status:'done', note:'Long. '.repeat(20), closedBy:'Marketing'})), 'Closed by Marketing');
  assert.equal(say(task('a',{for:'you', status:'failed', closedBy:'Marketing'})), 'Closed by Marketing');
  assert.equal(say(task('a',{status:'done', days:0, closedBy:'Chief of staff'})), 'Marketing finished this today', 'only tasks for you');
});

test('Long messages are cut at a word', () => {
  assert.equal(shorten('short').cut, false);
  const cut = shorten('word '.repeat(300));
  assert(cut.cut && cut.text.endsWith('word…') && cut.text.length < 430);
});

test('Only a role Crosswalk says waits to be opened counts as one', () => {
  assert.equal(onlyOpened({here:true, when:'Reads it when you open Codex and say “Check Crosswalk”.'}), true);
  for (const seat of [{here:true, when:'Checks about every hour.'}, {here:true, when:'Starts right away.'}, {here:false, when:'Not on this board yet.'}, {here:false, when:''}, undefined]) assert.equal(onlyOpened(seat), false);
});
