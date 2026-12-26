import assert from 'node:assert/strict';
import test from 'node:test';
import { AGENTS, ROLES, faceFor } from '../app/catalog.mjs';
import { plan, setupText, boardRules, boardRequest, teamFile, emptyTeam } from '../app/plan.mjs';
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
    assert.equal(p.ready, false);
    assert.deepEqual(p.crew, []);
    for (const g of ['Work','Personal']) assert.deepEqual(p.team(g), []);
  }
});

test('Setup text covers the role, its limit, names, topics, privacy and approval', () => {
  const text = setupText(sampleTeam, agent('duet'));
  for (const part of ['You have one role on my team.', 'Marketing: drafts posts and copy. Drafts only.', '“Marketing (Duet)”', '“Chief of staff (Dot)”', 'If no topic fits, start one', 'share only what the team needs', 'My answer there is my approval', 'Posts never are.', 'Use only my Work board (crumbwork24).']) assert(text.includes(part), part);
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

test('A name always gets the same face', () => {
  assert.deepEqual(faceFor('Gardener'), faceFor('Gardener'));
  assert.equal(faceFor('chief of staff').id, 'chief');
});
