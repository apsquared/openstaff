// The fictional example. It uses the same assistants, teammates and areas as personal
// mode (team.mjs), plus simulated tasks that belong to teammates.
// These IDs only identify local examples. They are never Crosswalk addresses.
import { change, teamIn } from './team.mjs';
import { setupSheets, copied } from './sheets.mjs';

// v1 held agents and roles. It is left in the browser and never read.
export const demoKey = 'openstaff.demo.v2';

export function exampleWorkspace() {
  const mate = (id, areaId, assistantId, name, template, answers) =>
    ({id, areaId, assistantId, name, template, answers, status:'ready', chat:'own'});
  // Chat support here is part of the fiction, not a claim about a product.
  const state = {
    version:2, selected:'demo-life', copied:{},
    assistants:[
      {id:'duet', name:'Duet', kind:'subscription', separateChats:'unknown'},
      {id:'muse', name:'Muse', kind:'subscription', separateChats:'unknown'},
      {id:'hermes', name:'Hermes', kind:'custom', separateChats:'yes'}
    ],
    areas:[{id:'demo-life', name:'Life'}, {id:'demo-work', name:'Work'}],
    teammates:[
      mate('chief','demo-life','duet','Chief of staff','chief-of-staff',['Plan the week','Sunday afternoon','Ask me']),
      mate('trainer','demo-life','duet','Trainer','fitness-coach',['Two 30-minute walks','Keep Friday free','Ask Calendar']),
      mate('calendar','demo-life','muse','Calendar','calendar-assistant',['Local time, next week','Example availability only','Any calendar change']),
      mate('health','demo-life','hermes','Health','health-advisor',['Questions for a routine check-up','Only what I type in this chat','No']),
      mate('editor','demo-work','duet','Editor','custom',['Draft the launch note','Demo outline','Ask before publishing']),
      mate('reviewer','demo-work','muse','Reviewer','custom',['Review launch copy','Demo draft','Flag unsupported claims'])
    ]
  };
  // Start as if every sheet was copied, so the example opens on a working team.
  return setupSheets(state).reduce((next, sheet) => sheet.parts.reduce((n, part) =>
    change(n, copied(n, sheet, part.id)), next), state);
}

function exampleTasks(areaId) {
  const life = areaId === 'demo-life';
  if (!life && areaId !== 'demo-work') return [];
  const [owner, partner] = life ? ['trainer','calendar'] : ['editor','reviewer'];
  const lines = life ? [
    'Can you find two half-hour windows for walks next week? Let’s keep Friday free.',
    'Tuesday at 8 and Thursday at 8 both work. Thursday also has a lunchtime opening.',
    'Let’s try Thursday at lunch. Can we leave a little time before the next meeting?',
    'Yes. A 12:15 walk leaves 15 minutes to spare. I’ve left both slots open for approval.'
  ] : [
    'Can you review the opening line of the launch note? I wrote “Everyone can try it today.”',
    'The first release is invite-only. How about “Your invitation is ready”?',
    'That works. I’ve moved the sign-up link under the headline, too.',
    'The draft looks good. It’s ready for approval.'
  ];
  return [{
    id:'plan', title:life ? 'Plan two walks next week' : 'Review the launch invitation',
    owner, status:'review',
    posts:lines.map((brief, i) => ({id:String(i+1), replyTo:i ? String(i) : '', brief,
      author:i%2 ? partner : owner, recipient:i%2 ? owner : partner})),
    proposal:life ? 'Two 30-minute walks, Tuesday at 8 AM and Thursday at 12:15 PM.' :
      'Use “Your invitation is ready” with the sign-up link below it.'
  }, {
    id:'followup', title:life ? 'Choose a lunchtime walking route' : 'Prepare the launch checklist',
    owner, status:'working',
    posts:[{id:'1', replyTo:'', author:partner, recipient:owner, brief:life ?
      'Can you suggest a short loop that starts and ends at the park?' :
      'Can you put together a checklist for the invitation release?'}],
    suggestion:life ? 'Walk the lakeside loop from the park gate and return by the same path.' :
      'Check the invite list, test the sign-up link and proofread the final email.'
  }];
}

// Gives each area its own tasks once. When a teammate was removed since `before`,
// its name is kept so its tasks and posts still say whose they were.
export function prepareDemo(state, before) {
  for (const area of state.areas) {
    if (area.tasks) continue;
    area.tasks = exampleTasks(area.id);
    if (area.tasks.length) area.thread = area.tasks[0].id;
  }
  for (const mate of before?.teammates ?? []) {
    if (!state.teammates.some(t => t.id === mate.id)) (state.former ??= {})[mate.id] = mate.name;
  }
  return state;
}

export const areaOf = state => state.areas.find(a => a.id === state.selected);
const find = (state, id) => state.teammates.find(t => t.id === id);

// Teammates in this area that can take work.
export const choices = state => teamIn(state).filter(t => t.status === 'ready' && t.assistantId);
export const ready = (state, id) => choices(state).some(t => t.id === id);
export const exists = (state, id) => Boolean(find(state, id));
// Two teammates on one assistant cannot give each other an independent review.
export const selfCheck = (state, a, b) => {
  const host = find(state, a)?.assistantId;
  return Boolean(host) && host === find(state, b)?.assistantId;
};
export function speaker(state, id) {
  if (id == null) return 'You';
  return find(state, id)?.name ?? (state.former?.[id] ?? 'Unknown teammate') + ' (removed)';
}
export function label(state, id) {
  const host = state.assistants.find(a => a.id === find(state, id)?.assistantId);
  return speaker(state, id) + (host ? ' · on ' + host.name : '');
}
// Whoever has to act next.
export function waitingOn(state, task) {
  if (task.pending && !task.owner && task.partner && !ready(state, task.partner)) return task.partner;
  return task.pending ?? (task.status === 'checking' ? task.partner : task.owner);
}
export const blocked = (state, task) => task.status !== 'done' && !ready(state, waitingOn(state, task));
export function openTasks(state, areaId, mateId) {
  return state.areas.find(a => a.id === areaId).tasks.filter(t => t.status !== 'done' && (!mateId ||
    t.owner === mateId || t.pending === mateId || (['pickup','missed','checking'].includes(t.status) && t.partner === mateId)));
}
export function threadPosts(state,task) {
  return task.posts.map(p=>({...p,author:speaker(state,p.author),
    recipient:speaker(state,p.recipient),ageDays:null}));
}

export function demoChange(state, action) {
  const next = structuredClone(state);
  const area = areaOf(next);
  const {type,id,target,partner} = action;
  const text = action.text?.trim();
  const requireReady = mate => {
    if (!ready(next,mate)) throw Error('Choose a ready teammate in this area.');
  };
  const requireText = () => {
    if (!text || text.length > 1000) throw Error('Enter a short description.');
  };
  let task = area.tasks.find(t=>t.id === id);
  function post(author,recipient,brief) {
    const posts = task.posts;
    posts.push({id:String(posts.length+1),replyTo:posts.at(-1)?.id ?? '',author,recipient,brief});
  }
  if (type === 'new') {
    requireText();
    requireReady(target);
    if (task || !id) throw Error('Duplicate task.');
    if (partner) {
      requireReady(partner);
      if (partner === target) throw Error('Choose a different reviewer.');
    }
    task = {id,title:text,status:'pickup',owner:null,pending:target,partner,posts:[]};
    area.tasks.unshift(task);
    area.thread = id;
    post(null,target,text);
    return next;
  }
  if (!task) throw Error('Task unavailable.');
  if (type === 'open') {
    area.thread = id;
    return next;
  }
  if (task.status === 'done') throw Error('This task is complete.');
  const owner = task.owner ?? null;
  if (type === 'offer') {
    requireReady(target);
    if (target === owner) throw Error('Choose another teammate.');
    if (task.owner && !task.pending) task.beforeOffer = task.status;
    task.pending = target;
    task.status = 'pickup';
    if (!task.owner) delete task.partner;
    post(null,target,'Can you take over this task?');
  } else if (type === 'withdraw' && task.pending && task.beforeOffer) {
    post(null,task.pending,'I withdrew the handoff. The original owner will continue.');
    task.status = task.beforeOffer;
    delete task.beforeOffer;
    delete task.pending;
  } else if (type === 'miss' && task.status === 'pickup') {
    task.status = 'missed';
    post(null,task.pending,'No pickup yet. I’ll keep the current owner until someone accepts.');
  } else if (type === 'accept' && task.pending) {
    requireReady(task.pending);
    if (task.beforeOffer) {
      delete task.beforeOffer;
      delete task.partner;
      delete task.proposal;
      delete task.suggestion;
      delete task.feedback;
    }
    task.owner = task.pending;
    delete task.pending;
    task.status = task.partner ? 'checking' : 'working';
    post(task.owner,null,'I’ll take this on. I’ll bring the proposal back for approval.');
    if (task.partner) {
      requireReady(task.partner);
      post(task.owner,task.partner,'Can you review the request before I draft a proposal?' +
        (selfCheck(next,task.owner,task.partner) ? ' We run on the same assistant, so this is a self-check.' : ''));
    }
  } else if (type === 'reply' && task.status === 'checking') {
    requireReady(task.partner);
    requireText();
    post(task.partner,owner,text);
    task.status = 'working';
  } else if (type === 'skip' && task.partner && ['pickup','missed','checking'].includes(task.status) && !ready(next,task.partner)) {
    post(null,task.owner ?? task.pending,'Go ahead without a review. ' + speaker(next,task.partner) + ' isn’t available.');
    delete task.partner;
    if (task.status === 'checking') task.status = 'working';
  } else if (type === 'propose' && task.status === 'working') {
    requireReady(task.owner);
    requireText();
    task.proposal = text;
    delete task.feedback;
    task.status = 'review';
    post(owner,null,text);
  } else if (type === 'revise' && task.status === 'review') {
    requireText();
    post(null,owner,'Please revise the proposal. ' + text);
    task.suggestion = task.proposal;
    task.feedback = text;
    delete task.proposal;
    task.status = 'working';
  } else if (type === 'approve' && task.status === 'review' && action.proposal === task.proposal) {
    requireReady(task.owner);
    post(null,owner,'Approved for this demo. ' + task.proposal);
    task.status = 'done';
  } else throw Error('This step is no longer available.');
  return next;
}
