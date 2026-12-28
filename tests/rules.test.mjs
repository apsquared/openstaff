import assert from 'node:assert/strict';
import test from 'node:test';
import { WITHDRAWN, isRuleTask, noteWith, ruleDetails, ruleTitle, tidyRule, told, unanswered } from '../app/rules.mjs';
import { plan, setupText, standing, teamFile, textsFor } from '../app/plan.mjs';
import { readNotes } from '../server/crosswalk.mjs';
import { sampleTeam } from '../server/sample.mjs';

const roles = [{label:'Marketing (Duet)'}], rule = 'Share drafts freely.';
const task = (more = {}) => ({title:ruleTitle(rule), by:'you', forLabel:'Marketing (Duet)', status:'done', created:'2026-01-01', doneBy:'Marketing (Duet)', note:'Yes.', stuck:'', ...more});

test('Rules go below what a pinned note already says, and only that part ever changes', () => {
  const own = 'Our board.\n\nBe kind.\n• A list of its own', one = noteWith(own, ['A']), two = noteWith(one, ['A','B $& C']);
  assert.equal(one, own + '\n\nTeam rules, kept by openstaff:\n• A'); assert.equal(two, own + '\n\nTeam rules, kept by openstaff:\n• A\n• B $& C');
  assert.equal(noteWith(two, ['A','B $& C']), two, 'the same rules change nothing'); assert.equal(noteWith(two, []), own); assert.equal(noteWith(own, []), own);
  assert.equal(noteWith(two + '\n\nAdded by hand later.', ['C']), own + '\n\nAdded by hand later.\n\nTeam rules, kept by openstaff:\n• C', 'words added after ours stay');
  assert.equal(noteWith('', ['A']), 'Team rules, kept by openstaff:\n• A'); assert.equal(tidyRule('  Two\n\n• lines '), 'Two • lines');
});

test('Each role’s answer is read, and only from its own task that you sent', () => {
  const state = tasks => told(roles, tasks, rule)[0].state;
  assert.equal(state([]), ''); assert.equal(state([task({title:ruleTitle('Another')})]), ''); assert.equal(state([task({by:'Marketing'})]), '', 'an agent can’t make up a rule'); assert.equal(state([task({forLabel:'Developer (Codex)'})]), '');
  assert.equal(state([task({status:'open', note:''})]), 'open'); assert.equal(state([task()]), 'yes'); assert.equal(state([task({note:'**Yes**, saved.'})]), 'yes'); assert.equal(state([task({doneBy:'Marketing'})]), 'yes');
  assert.equal(state([task({note:'No, my app asks first.'})]), 'no'); assert.equal(state([task({note:'Noted.'})]), 'unclear'); assert.equal(state([task({note:''})]), 'unclear');
  assert.equal(state([task({doneBy:'Claude'})]), 'other'); assert.equal(state([task({status:'stuck', note:'', stuck:'Blocked by my app.'})]), 'no'); assert.equal(told(roles, [task({status:'stuck', note:'', stuck:'Blocked.'})], rule)[0].note, 'Blocked.');
  assert.equal(state([task({note:WITHDRAWN, doneBy:'openstaff'})]), '', 'closed by us, so it was never answered');
  assert.deepEqual(['open','stuck','done','failed','waiting'].filter(status => unanswered([task({status})], rule).length), ['open','stuck']); assert.equal(unanswered([task({status:'open', by:'Marketing'}), task({status:'open', title:'Team rule: Other'})], rule).length, 0);
  assert(isRuleTask(task()) && !isRuleTask(task({title:'Write the rules'}))); assert.match(ruleDetails(true), /pinned note/); assert(!/pinned note/.test(ruleDetails(false)));
});

test('New agents get the rules with their setup text, and agents already set up aren’t flagged', () => {
  const duet = plan(sampleTeam).crew.find(a => a.id === 'duet'), [text] = textsFor(sampleTeam, duet), team = {...sampleTeam, rules:[rule,'Be brief.']};
  assert(!/My rules/.test(setupText(sampleTeam, duet, text.role))); assert.match(setupText(team, duet, text.role), /My rules for the whole team:\n• Share drafts freely\.\n• Be brief\.\n\n/);
  assert.equal(standing(sampleTeam, duet, text), 'ready'); assert.equal(standing(team, duet, text), 'ready'); assert.match(teamFile(team), /## Rules for everyone\n- Share drafts freely\./);
});

test('A board whose note can’t be read is left out', () => {
  assert.deepEqual([...readNotes({crosswalks:[{crosswalk:'a', charter:'Hi'}, {crosswalk:'b'}, {crosswalk:'c', charter:5}, null]})], [['a','Hi']]);
  assert.equal(readNotes(null).size, 0);
});
