import assert from 'node:assert/strict';
import test from 'node:test';
import { AGENTS, GROUPS, ROLES, YOU, faceFor, plainName } from '../app/catalog.mjs';
import { EYES, SHAPES } from '../app/fur.mjs';
import { plan, progress, standing, stamp, textsFor, wasShared, withDone, newText, setupText, boardRules, boardRequest, suggestBoards, teamFile, emptyTeam, aloneText, aloneHeads } from '../app/plan.mjs';
import { JOBS, QUESTIONS, LONGEST, defaults, jobOf, withJob } from '../app/jobs.mjs';
import { sampleTeam } from '../server/sample.mjs';
import { checkTeam } from '../server/store.mjs';

const agent = id => AGENTS.find(a => a.id === id);
const role = id => ROLES.find(r => r.id === id), dot = {key:'dot', role:null};
const team = change => ({...emptyTeam(), ...change});

test('Every role and agent in the list is complete and unique', () => {
  assert.equal(new Set(ROLES.map(r => r.id)).size, ROLES.length);
  assert.equal(new Set(AGENTS.map(a => a.id)).size, AGENTS.length);
  for (const r of ROLES) {
    assert(['Work','Personal'].includes(r.group) && r.about && r.limit && r.face && r.look, r.id);
    for (const id of r.best) assert(agent(id), `${r.id} suggests an agent that isn't listed: ${id}`);
  }
  for (const a of AGENTS) assert(a.about && a.good && a.place && a.connect && a.mark && a.color, a.id);
});

test('Roles go to the most suitable agent, your own choice wins, and nobody is left out', () => {
  const t = team({agents:['duet','muse','dot'], roles:['chief','developer','travel']});
  assert.deepEqual(plan(t).match, {chief:'dot', developer:'duet', travel:'muse'});
  assert.equal(plan({...t, match:{chief:'muse'}}).match.chief, 'muse');
  assert.equal(plan({...t, match:{chief:'grok'}}).match.chief, 'dot', 'an agent you removed can’t keep a role');
  const own = team({agents:['own-hermes'], moreAgents:[{id:'own-hermes', name:'Hermes'}], roles:['chief','own-gardener'], moreRoles:[{id:'own-gardener', name:'Gardener', group:'Personal'}]});
  assert.deepEqual(plan(own).match, {chief:'own-hermes', 'own-gardener':'own-hermes'});
  assert.deepEqual(plan(own).groups, ['Work','Personal']);
});

test('No name an agent signs with has a slash, also one saved before', () => {
  assert.equal(role('seo').name, 'SEO and AEO'); assert([...AGENTS, ...ROLES].every(x => !x.name.includes('/')));
  assert.deepEqual(['PR/Press', ' Ads /  Email / ', 'Gardener', '/'].map(plainName), ['PR and Press', 'Ads and Email', 'Gardener', '']);
  const saved = plan(team({agents:['own-a/b'], moreAgents:[{id:'own-a/b', name:'A/B'}], roles:['own-pr/press'], moreRoles:[{id:'own-pr/press', name:'PR/Press', group:'Work'}]}));
  assert.deepEqual(saved.team('Work').map(r => r.label), ['PR and Press (A and B)']);
});

test('An empty or half-finished setup never breaks', () => {
  for (const t of [team({}), team({agents:['dot']}), team({roles:['chief']})]) {
    const p = plan(t);
    assert.equal(progress(t).ready, false);
    assert.deepEqual(p.crew, []);
    for (const g of ['Work','Personal']) assert.deepEqual(p.team(g), []);
  }
});

test('Setup text covers the role, its limit, names, topics, privacy and approval', () => {
  const text = setupText(sampleTeam, agent('duet'));
  for (const part of ['You have one role on my team.', 'Your role: Marketing\nMission: Help the right people hear about what I make.', 'Not allowed: Drafts only. Never publish', 'Needs my OK: Every draft', '\nSchedule: ', '\nGood work: ', '“Marketing (Duet)”', '“Chief of staff (Dot)”', 'If no topic fits, start one', 'share only what the team needs', 'My answer there is my approval', 'Posts never are.', 'check who closed it. If an agent did, it isn’t my yes', 'make your own task wait for it (after)', 'look for an open one', 'if_updated for a task, if_version for a file', 'Use only my Work board (crumbwork24).']) assert(text.includes(part), part);
  assert(!text.includes('crumbhome24'), 'a work agent isn’t told about the personal board');
});

test('An agent with work and personal roles is told to keep them apart', () => {
  const t = {...sampleTeam, match:{marketing:'muse'}}, text = setupText(t, agent('muse'));
  assert.deepEqual(plan(t).mixed.map(a => a.id), ['muse']);
  assert.match(text, /You have 3 roles/);
  assert.match(text, /Never carry details between them\./);
});

test('Board rules list only that board’s team', () => {
  const [work, home] = boardRules(sampleTeam).split('\n\n');
  assert(work.includes('Developer (Codex)') && !work.includes('Travel'));
  assert(home.includes('Travel (Muse)') && !home.includes('Developer'));
  assert.match(boardRequest({...sampleTeam, boards:{}}), /two private Crosswalk boards/);
  assert.match(boardRequest(team({agents:['dot'], roles:['chief']})), /a private Crosswalk board for my Work team/);
  assert.match(teamFile(sampleTeam), /## Dot\n- Chief of staff \(Work\)/);
});

test('A board is suggested only when its description names one team and not the other', () => {
  const open = {...sampleTeam, boards:{}}, b = (name, about) => ({name, about}), life = b('life', 'Tasks for my Personal life'), shop = b('shop', 'Work: the shop'), odd = b('odd', 'My personal work only: family, travel');
  assert.deepEqual(suggestBoards(open, [life, shop, odd]), {Work:'shop', Personal:'life'});
  assert.deepEqual(suggestBoards(open, [odd, b('misc', 'Side projects')]), {}, '“personal work” could be either');
  assert.deepEqual(suggestBoards(open, [shop, b('shop2', 'More work')]), {}, 'two that fit');
  assert.deepEqual(suggestBoards({...open, boards:{Work:'mine'}}, [life, shop]), {Personal:'life'}, 'your own choice stays');
  assert.match(boardRequest({...open, boards:{Work:'mine'}}), /a private Crosswalk board for my Personal team/);
});

test('An agent is flagged when the text you pasted no longer matches your setup', () => {
  const states = t => progress(t).state, all = state => Object.fromEntries(['duet','muse','dot','grok','codex'].map(id => [id, state]));
  assert.deepEqual(states(sampleTeam), all('ready')); assert.equal(progress(sampleTeam).ready, true);
  const grown = {...sampleTeam, roles:[...sampleTeam.roles, 'xgrowth']};
  assert.deepEqual(states(grown), all('old'), 'everyone’s text lists the rest of the team');
  assert.deepEqual([progress(grown).ready, progress(grown).left], [false, 5]);
  assert.deepEqual(states({...grown, roles:sampleTeam.roles}), all('ready'), 'undoing the change clears the reminder');
  const pasted = {...grown, done:{...grown.done, dot:stamp(grown, agent('dot'))}};
  assert.deepEqual(states(pasted), {...all('old'), dot:'ready'});
  assert.equal(states({...sampleTeam, match:{marketing:'dot'}}).dot, 'old');
  assert.match(newText(grown, agent('grok'), role('research')), /^This replaces the setup text[\s\S]*You have one role[\s\S]*X growth/);
});

test('Choosing a board after pasting is fine, but moving to another board is flagged', () => {
  const before = {...sampleTeam, boards:{}}, done = {dot:stamp(before, agent('dot'))};
  assert.equal(standing({...sampleTeam, done}, agent('dot'), dot), 'ready');
  const moved = {...sampleTeam, boards:{...sampleTeam.boards, Work:'another-board'}};
  assert.deepEqual([progress(moved).state.dot, progress(moved).state.muse], ['old','ready'], 'only agents that use that board');
  assert.equal(standing({...sampleTeam, done:{}}, agent('dot'), dot), 'new');
  assert.equal(standing({...sampleTeam, done:{dot:true}}, agent('dot'), dot), 'ready', 'a setup from before this check stays as it was');
});

test('An agent with separate chats gets one text for each role, and other agents get one for all', () => {
  const t = {...sampleTeam, roles:[...sampleTeam.roles, 'seo', 'reviewer'], match:{seo:'duet'}}, duet = agent('duet'), texts = textsFor(t, duet);
  assert.deepEqual(texts.map(x => x.key), ['duet/marketing','duet/seo']);
  assert.deepEqual(textsFor(t, agent('dot')), [dot]); assert.match(setupText(t, agent('dot')), /You have 2 roles[\s\S]*Your role as Chief of staff[\s\S]*Your role as Reviewer/);
  const text = setupText(t, duet, role('marketing'));
  for (const part of ['You have one role on my team.', 'Your role: Marketing\n', 'This channel is only for this role.', '• “SEO and AEO (Duet)”', 'always use the name “Marketing (Duet)”']) assert(text.includes(part), part);
  assert(!text.includes(defaults(role('seo')).mission), 'the other role’s job stays in its own channel');
  const alone = setupText(sampleTeam, duet, role('marketing'));
  assert.equal(alone, setupText(sampleTeam, duet)); assert(!alone.includes('only for this role'));
});

test('A role’s text names only its own board, also when the agent works on both', () => {
  const t = {...sampleTeam, match:{marketing:'muse'}}, work = setupText(t, agent('muse'), role('marketing')), home = setupText(t, agent('muse'), role('travel'));
  assert(work.includes('Use only my Work board (crumbwork24).') && !work.includes('crumbhome24'));
  assert(home.includes('Use only my Personal board (crumbhome24).') && !home.includes('crumbwork24'));
});

test('Each role is marked and flagged by itself', () => {
  const muse = agent('muse'), [calendar, travel] = textsFor(sampleTeam, muse), states = t => [calendar, travel].map(x => standing(t, muse, x));
  const mine = {...sampleTeam, jobs:withJob(sampleTeam, role('travel'), {...defaults(role('travel')), mission:'Find trains.'})};
  assert.deepEqual(states(mine), ['ready','old']); assert.equal(progress(mine).state.muse, 'old');
  assert.deepEqual(progress({...mine, done:withDone(mine, muse, travel)}).old, []);
  const again = {...sampleTeam, done:withDone(sampleTeam, muse, travel, false)};
  assert.deepEqual(states(again), ['ready','new']); assert.deepEqual([progress(again).state.muse, progress(again).part.map(a => a.id), progress(again).ready], ['part', ['muse'], false]);
  assert.equal(progress({...sampleTeam, done:{}}).state.muse, 'new');
});

test('A setup from before roles had their own text keeps working', () => {
  const duet = agent('duet'), muse = agent('muse'), [one] = textsFor(sampleTeam, duet), [calendar, travel] = textsFor(sampleTeam, muse);
  for (const mark of [true, stamp(sampleTeam, duet)]) assert.equal(standing({...sampleTeam, done:{duet:mark}}, duet, one), 'ready', 'with one role nothing changes');
  for (const mark of [true, stamp(sampleTeam, muse)]) {
    const t = {...sampleTeam, done:{muse:mark}}; assert.deepEqual([standing(t, muse, calendar), standing(t, muse, travel), wasShared(t, muse, travel)], ['old','old',true]);
    const next = checkTeam({...t, done:withDone(t, muse, calendar)});
    assert.deepEqual([standing(next, muse, calendar), standing(next, muse, travel), wasShared(next, muse, travel)], ['ready','old',true], 'also after saving');
    assert(!('muse' in next.done)); assert.equal(progress({...next, done:withDone(next, muse, travel)}).state.muse, 'ready');
  }
});

test('Every role comes with an answer to all seven questions, also one you add yourself', () => {
  assert.deepEqual(Object.keys(JOBS).sort(), ROLES.map(r => r.id).sort());
  const own = plan(team({moreRoles:[{id:'own-gardener', name:'Gardener', group:'Personal'}]})).allRoles.at(-1);
  for (const r of [...ROLES, own]) for (const [id] of QUESTIONS) { const answer = defaults(r)[id]; assert(answer && answer.length <= LONGEST && /[.]$/.test(answer), `${r.id} ${id}`); }
  assert.equal(defaults(own).mission, 'Be my Gardener.');
});

test('Your own answers replace ours, and only what you changed is kept', () => {
  const chief = ROLES[0], usual = defaults(chief);
  assert.deepEqual(withJob(sampleTeam, chief, usual), {}, 'nothing changed, nothing kept');
  assert.deepEqual(withJob(sampleTeam, chief, {...usual, schedule:'  ', mission:' Run my week. '}), {chief:{mission:'Run my week.'}}, 'an empty answer goes back to ours');
  const mine = {...sampleTeam, jobs:withJob(sampleTeam, chief, {...usual, mission:'Run my week.'})};
  assert.equal(jobOf(mine, chief).schedule, usual.schedule);
  assert.match(setupText(mine, agent('dot')), /Mission: Run my week\./); assert(!setupText(mine, agent('duet')).includes('Run my week'), 'only that agent is told');
  assert.deepEqual(progress(mine).old.map(a => a.id), ['dot'], 'only that agent needs new text');
  assert.deepEqual(withJob(mine, chief, usual), {}); assert.match(teamFile(mine), /  - Mission: Run my week\./);
});

test('A name always gets the same face', () => {
  assert.deepEqual(faceFor('Gardener'), faceFor('Gardener'));
  assert.equal(faceFor('chief of staff').id, 'chief');
});

test('Everyone can be drawn, and no two roles on a team have the same shape', () => {
  for (const f of [...ROLES, YOU, ...['Gardener','Hermes','Bookkeeper','Pulse'].map(faceFor)]) assert(SHAPES[f.face] && EYES[f.look] && /^#[0-9a-f]{6}$/.test(f.fur), f.name);
  for (const g of GROUPS) { const all = [YOU, ...ROLES.filter(r => r.group === g)].map(r => r.face); assert.equal(new Set(all).size, all.length, g); }
});

test('A role can be told to check its board by itself, without new setup text', () => {
  const mine = team({agents:['duet','muse','dot','grok','codex','claude','own-hermes'], moreAgents:[{id:'own-hermes', name:'Hermes'}], roles:['reviewer','travel','chief','xgrowth','developer','marketing','seo'], boards:{Work:'crumbwork24', Personal:'crumbhome24'},
    match:{reviewer:'duet', travel:'muse', chief:'dot', xgrowth:'grok', developer:'codex', marketing:'claude', seo:'own-hermes'}});
  const p = plan(mine), says = Object.fromEntries(p.groups.flatMap(g => p.team(g)).map(r => [r.id, aloneText(mine, r)]));
  for (const [id, words] of [['reviewer', /^Set up a scheduled check that runs every hour/], ['travel', /^Set up a scheduled check/], ['chief', /^Start whenever a post or task for you lands/], ['xgrowth', /^Make a routine/], ['developer', /^Set up an automation/], ['marketing', /^Create a cloud scheduled task/], ['seo', /^Set up a scheduled check/]]) assert.match(says[id], words, id);
  assert.match(says.reviewer, /as “Reviewer \(Duet\)”, only on my Work board \(crumbwork24\)\./); assert.match(says.travel, /as “Travel \(Muse\)”, only on my Personal board \(crumbhome24\)\./); assert(!says.travel.includes('crumbwork24'));
  for (const text of Object.values(says)) { assert.match(text, /within your role’s limits/); assert.match(text, /make it a task for me/); assert.match(text, /If nothing is new, end without messaging me/); assert(!/undefined|\$\{/.test(text)); }
  assert.match(aloneHeads(mine, role('travel')), /approve/); assert.equal(aloneHeads(mine, role('reviewer')), '');
  assert.match(aloneHeads(mine, role('marketing')), /^A cloud task may not have your files/);
  for (const a of AGENTS) for (const t of textsFor(mine, a)) assert(!/every hour|automation/.test(setupText(mine, a, t.role)), 'the setup text stays as it was');
});

test('Claude Code is asked for a local task when the role works on code, because a cloud task may not have the code', () => {
  const says = id => { const mine = team({agents:[id], roles:['developer','marketing'], boards:{Work:'crumbwork24'}}); return Object.fromEntries(plan(mine).team('Work').map(r => [r.id, [aloneText(mine, r), aloneHeads(mine, r)]])); };
  const {developer, marketing} = says('claude');
  assert.match(developer[0], /^Create a local scheduled task, not a cloud one, in the folder that holds my projects\. Run it every hour from 9am to 9pm\. Each time, check Crosswalk as “Developer \(Claude Code\)”, only on my Work board \(crumbwork24\)\./);
  assert.match(developer[1], /only while the Claude app is open/);
  assert.match(marketing[0], /^Create a cloud scheduled task/); assert.match(marketing[1], /^A cloud task may not have your files/);
  for (const a of AGENTS.filter(a => !a.onCode)) { const other = says(a.id), how = r => other[r][0].split(' Each time,')[0]; assert.equal(how('developer'), how('marketing'), a.name + ' gets the same words for both'); }
});
