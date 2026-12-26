import assert from 'node:assert/strict';
import test from 'node:test';
import { AGENTS, ROLES, faceFor } from '../app/catalog.mjs';
import { plan, progress, standing, stamp, newText, setupText, boardRules, boardRequest, teamFile, emptyTeam } from '../app/plan.mjs';
import { JOBS, QUESTIONS, LONGEST, defaults, jobOf, withJob } from '../app/jobs.mjs';
import { sampleTeam } from '../server/sample.mjs';

const agent = id => AGENTS.find(a => a.id === id);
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
  for (const part of ['You have one role on my team.', 'Your role: Marketing\nMission: Help the right people hear about what I make.', 'Not allowed: Drafts only. Never publish', 'Needs my OK: Every draft', '\nSchedule: ', '\nGood work: ', '“Marketing (Duet)”', '“Chief of staff (Dot)”', 'If no topic fits, start one', 'share only what the team needs', 'My answer there is my approval', 'Posts never are.', 'Use only my Work board (crumbwork24).']) assert(text.includes(part), part);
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
  assert.match(boardRequest(sampleTeam), /two private Crosswalk boards/);
  assert.match(boardRequest(team({agents:['dot'], roles:['chief']})), /a private Crosswalk board for my Work team/);
  assert.match(teamFile(sampleTeam), /## Dot\n- Chief of staff \(Work\)/);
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
  assert.match(newText(grown, agent('grok')), /^This replaces the setup text[\s\S]*You have 2 roles[\s\S]*X growth/);
});

test('Choosing a board after pasting is fine, but moving to another board is flagged', () => {
  const before = {...sampleTeam, boards:{}}, done = {dot:stamp(before, agent('dot')), muse:stamp(before, agent('muse'))};
  assert.equal(standing({...sampleTeam, done}, agent('dot')), 'ready');
  const moved = {...sampleTeam, boards:{...sampleTeam.boards, Work:'another-board'}};
  assert.deepEqual([standing(moved, agent('dot')), standing(moved, agent('muse'))], ['old','ready'], 'only agents that use that board');
  assert.equal(standing({...sampleTeam, done:{}}, agent('dot')), 'new');
  assert.equal(standing({...sampleTeam, done:{dot:true}}, agent('dot')), 'ready', 'a setup from before this check stays as it was');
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
