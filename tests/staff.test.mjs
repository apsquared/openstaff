import test from 'node:test';
import assert from 'node:assert/strict';
import {initial, current, change, instructions} from '../demo/staff.mjs';

const join = {type:'join',agentId:'dot',name:'Dot'};
const trainer = {id:'fit',template:'Trainer',name:'Trainer',answers:['Three workouts','Fridays','Ask Muse'],status:'ready'};
const role = data => ({type:'role',agentId:'dot',role:data});

test('An agent holds several roles without changing its identity', () => {
  const original = change(initial(),join);
  let state = change(original,role(trainer));
  state = change(state,role({...trainer,id:'calendar',name:'Calendar assistant',template:'Calendar assistant'}));
  state = change(state,{type:'rename',agentId:'dot',name:'Dot 2'});
  assert.deepEqual(state.agents,[{id:'dot',name:'Dot 2'}]);
  assert.equal(current(state).members.length,1);
  assert.deepEqual(current(state).members[0].roles.map(r=>r.id),['fit','calendar']);
  assert.equal(current(original).members[0].roles.length,0);
  assert.throws(()=>change(state,join));
  assert.throws(()=>change(state,role({...trainer,id:'another'})));
});

test('An additional area restores separately and never inherits role answers', () => {
  let state = change(change(initial(),join),role(trainer));
  state = change(state,{type:'area',id:'work',name:'Work'});
  state = change(state,{type:'join',agentId:'dot'});
  state = JSON.parse(JSON.stringify(state));
  assert.equal(current(state).name,'Work');
  assert.deepEqual(current(state).members,[{agentId:'dot',roles:[]}]);
  assert.equal(state.agents.length,1);
  assert.throws(()=>change(state,{type:'area',id:'another',name:' life '}));
  state = change(state,{type:'select',id:'life'});
  assert.equal(current(state).members[0].roles[0].answers[1],'Fridays');
});

test('Drafts resume without duplicating a role and paused roles cannot issue instructions', () => {
  const draft = {...trainer,status:'draft',answers:['Three workouts','','']};
  let state = change(change(initial(),join),role(draft));
  assert.throws(()=>change(state,role({...draft,status:'ready'})));
  assert.throws(()=>instructions(current(state),state.agents[0],draft));
  state = change(state,role(trainer));
  assert.equal(current(state).members[0].roles.length,1);
  const packet = instructions(current(state),state.agents[0],trainer);
  for (const term of ['Dot','Life','Trainer','Fridays','Crosswalk','grants no access']) assert(packet.includes(term));
  assert.throws(()=>instructions(current(state),state.agents[0],{...trainer,status:'paused'}));
});

test('Different agents can hold the same role with separate answers', () => {
  let state = change(change(initial(),join),role(trainer));
  state = change(state,{type:'join',agentId:'muse',name:'Muse'});
  state = change(state,{...role({...trainer,answers:['Twice','Sunday','Manual']}),agentId:'muse'});
  assert.deepEqual(current(state).members.map(m=>m.roles[0].answers[1]),['Fridays','Sunday']);
});
