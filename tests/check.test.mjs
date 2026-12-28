import assert from 'node:assert/strict';
import test from 'node:test';
import { ROLL_CALL, answers, gaps, signedAs, toAsk } from '../app/check.mjs';
import { setupText, stamp, standing, textsFor, plan } from '../app/plan.mjs';
import { roster } from '../app/talk.mjs';
import { sampleTeam } from '../server/sample.mjs';

const role = (more = {}) => ({label:'Marketing (Duet)', group:'Work', joined:true, shares:'', here:true, wrong:[], asked:'done', signed:'Marketing (Duet)', ...more});
const task = (more = {}) => ({title:ROLL_CALL, forLabel:'Marketing (Duet)', status:'open', created:'2026-01-01', doneBy:'', ...more});

test('A role’s latest roll call counts, and other tasks don’t', () => {
  const ask = tasks => { const [{asked, signed}] = answers([role()], tasks); return [asked, signed]; };
  assert.deepEqual(ask([task({title:'Something else'}), task({forLabel:'Developer (Codex)'})]), ['','']);
  assert.deepEqual(ask([task({created:'2026-01-02'}), task({status:'done', doneBy:'Claude'})]), ['open','']);
  assert.deepEqual(ask([task(), task({created:'2026-01-02', status:'done', doneBy:'Claude'})]), ['done','Claude']);
});

test('Each problem is named, with words to paste where the agent has to fix it', () => {
  assert.deepEqual(gaps(role()), []); assert(signedAs('marketing', 'Marketing (Duet)') && !signedAs('Claude', 'Marketing (Duet)') && !signedAs('', 'Marketing (Duet)'));
  for (const [more, say, paste] of [[{joined:false, here:false}, /Hasn’t joined/, /get your own number/], [{joined:false, shares:'Muse'}, /Uses Muse’s number/, null], [{here:false}, /Can’t open your Work board/, null], [{wrong:['Personal']}, /also open your Personal board/, null], [{asked:'open', signed:''}, /Hasn’t answered/, /Check Crosswalk/], [{signed:'Claude'}, /Answered as Claude/, /Always sign as “Marketing \(Duet\)”/]]) {
    const [found, ...rest] = gaps(role(more)); assert.deepEqual(rest, []); assert.match(found.say, say); if (paste) assert.match(found.paste, paste); else assert.equal(found.paste, undefined);
  }
});

test('Only roles that still have to answer are asked, and everyone once all is well', () => {
  const good = role({label:'A (X)', signed:'A (X)'}), unasked = role({asked:'', signed:''}), open = role({asked:'open', signed:''}), late = role({joined:false, asked:'', signed:''});
  assert.deepEqual(toAsk([good, unasked, open, late]), [unasked]); assert.deepEqual(toAsk([good, open]), []); assert.deepEqual(toAsk([good, late]), [good]); assert.deepEqual(toAsk([late]), []);
});

test('The new wording signs every action and speaks to everyone, and agents with the wording before it need nothing', () => {
  const duet = plan(sampleTeam).crew.find(a => a.id === 'duet'), [text] = textsFor(sampleTeam, duet), now = setupText(sampleTeam, duet), before = setupText(sampleTeam, duet, null, true);
  assert.match(now, /every time you read, post or finish a task/); assert.match(now, /Messages are for everyone on the board/); assert(!/say who it is for/.test(now)); assert.match(before, /say who it is for/);
  const told = mark => standing({...sampleTeam, done:{duet:mark}}, duet, text);
  assert.equal(told(stamp(sampleTeam, duet, null, true)), 'ready'); assert.equal(told(stamp(sampleTeam, duet)), 'ready'); assert.equal(told('abc:x:y'), 'old');
});

test('Nobody is called missing from a board that has no messages yet', () => {
  const crew = plan(sampleTeam).team('Work');
  assert(roster(crew, []).every(p => p.when === '')); assert(roster(crew, [{name:'Someone', label:'Someone', tool:'', when:'x'}]).some(p => p.when === 'Not on this board yet.'));
});
