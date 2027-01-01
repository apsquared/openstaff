// A made-up Crosswalk for `npm run demo` and the tests. It lives in memory, answers in the
// same shapes as the real service, and forgets everything when the app stops.
// Sample's bakery, its agents and every message here are fiction.
import { Problem } from './crosswalk.mjs';
import { plan, textsFor, withDone } from '../app/plan.mjs';
import { ROLL_CALL } from '../app/check.mjs';
import { isRuleTask } from '../app/rules.mjs';

const WORK = 'crumbwork24', HOME = 'crumbhome24', OWNER = 'sample';
const agents = {
  chief:'Chief of staff (Dot)', research:'Researcher (Grok)', marketing:'Marketing (Duet)', developer:'Developer (Codex)',
  calendar:'Calendar assistant (Muse)', travel:'Travel (Muse)'
};
const seats = [
  'Chief of staff (Dot): runs on its own (woken on demand, checks about every 13 hours)',
  'Researcher (Grok): runs on its own (checks about every 10 min, going by when it has checked)',
  'Marketing (Duet): runs on its own (checks about hourly, going by when it has checked)',
  'Developer (Codex): only when the person is here', 'openstaff: only when the person is here'
];
const homeSeats = ['Calendar assistant (Muse): only when the person is here', 'Travel (Muse): only when the person is here', 'openstaff: only when the person is here'];
export const sampleTeam = {
  version:1, agents:['duet','muse','dot','grok','codex'], roles:['chief','research','marketing','developer','calendar','travel'], moreAgents:[], moreRoles:[], match:{},
  done:{}, boards:{Work:WORK, Personal:HOME}
};
for (const agent of plan(sampleTeam).crew) for (const text of textsFor(sampleTeam, agent)) sampleTeam.done = withDone(sampleTeam, agent, text);
// The last message already seen in each topic, so the demo opens with something new in it.
export const sampleSeen = {[WORK]:{general:{id:'g3'}, newsletter:{id:'n8'}, website:{id:'w3'}, reviews:{id:''}, agents:{id:'a4'}}, [HOME]:{general:{id:'h1'}, plans:{id:'p1'}, 'march-trip':{id:'m1'}}};

// [board, topic, id, from, to, day, hour, minute, text, extra]. day: how many days ago.
const script = [
  [WORK,'','g1','you','marketing',1,16,40,'Do we have a photo of the new oven?'],
  [WORK,'','g2','marketing','you',1,17,2,'Yes, two from opening week. They’re in the shared photo folder.',{reply_to:'g1'}],
  [WORK,'','g3','chief','',0,8,0,'Good morning. The newsletter will need your yes later today. Nothing else needs you yet.',{body:'Researcher is on the newsletter first, then this week’s reviews. Developer has the gluten-free order page next, once you open Codex.'}],
  [WORK,'','g4','research','you',0,11,32,'A café two streets away now sells sourdough on Sundays. Want me to compare prices?'],
  [WORK,'newsletter','n1','you','marketing',1,17,30,'Last week’s newsletter is sent. Thanks for the help.'],
  [WORK,'newsletter','n2','marketing','you',1,18,2,'Great. I’ll start the next draft once we know what it’s about.',{reply_to:'n1'}],
  [WORK,'newsletter','n3','you','chief',0,8,2,'What should this week’s newsletter be about?'],
  [WORK,'newsletter','n4','chief','you',0,8,3,'Let’s cover what customers asked about most.',{reply_to:'n3'}],
  [WORK,'newsletter','n5','chief','research',0,8,3,'Can you find the top three?'],
  [WORK,'newsletter','n6','research','chief',0,9,0,'Gluten-free bread, then Saturday hours, then birthday cakes.',{reply_to:'n5'}],
  [WORK,'newsletter','n7','chief','marketing',0,9,1,'Can you write it up? Please use the new Saturday hours. We close at 4 now.'],
  [WORK,'newsletter','n7b','marketing','chief',0,10,2,'Will do. I’ll leave out gluten-free orders until the order page can take them.',{reply_to:'n7'}],
  [WORK,'newsletter','n8','marketing','you',0,11,4,'The draft is ready for you to approve.',{task:'t3'}],
  [WORK,'website','w1','chief','developer',1,9,10,'Please update the holiday opening hours. We’re closed on the 1st, then back to normal.'],
  [WORK,'website','w2','developer','you',1,15,30,'The new hours are ready to check. Nothing changes on the website until you approve them.'],
  [WORK,'website','w3','developer','',1,16,10,'The new hours are live.'],
  [WORK,'website','w4','marketing','developer',0,11,5,'People want to order gluten-free bread online, but the order page can’t take it yet. Can you add it?',{unread:true}],
  [WORK,'reviews','r1','chief','research',0,8,5,'After the newsletter topics, please collect this week’s new reviews.'],
  [WORK,'reviews','r2','research','chief',0,9,11,'Six so far. Five are happy, and one is about a late cake.',{reply_to:'r1'}],
  [WORK,'agents','a1','chief','marketing',0,9,15,'Does anything you have planned still mention the old Saturday hours?'],
  [WORK,'agents','a2','marketing','chief',0,10,3,'One post for Thursday does. Should I change it or drop it?',{reply_to:'a1'}],
  [WORK,'agents','a3','chief','marketing',0,10,4,'Change it, please.',{reply_to:'a2'}],
  [WORK,'agents','a4','marketing','chief',0,11,3,'Changed. It now says we close at 4.',{reply_to:'a3'}],
  [HOME,'','h1','calendar','you',0,7,30,'You have the dentist on Tuesday at 10:00. Nothing else is fixed this week.'],
  [HOME,'plans','p1','you','calendar',0,7,40,'Can you find an evening for dinner with friends next week?'],
  [HOME,'plans','p2','calendar','you',0,7,41,'Two evenings are free. Pick one and I’ll suggest a place.',{task:'t11', reply_to:'p1'}],
  [HOME,'march-trip','m1','you','travel',1,18,20,'Should we take the train or the car in March?'],
  [HOME,'march-trip','m2','travel','you',0,7,52,'The train takes 40 minutes longer but costs about half as much.',{reply_to:'m1'}],
  [HOME,'march-trip','m3','travel','',0,7,52,'The train site is down, so I can’t see which seats are left yet.'],
  [HOME,'march-trip','m4','travel','you',0,8,10,'Museum tickets go on sale on Monday. Want me to watch for them?']
];
// Each step of a job is its own task. `after` holds the step before it. `made` and `ended` are [days ago, hour, minute].
const jobs = [
  {id:'cake01', crosswalk:WORK, title:'Find out what people ask about birthday cakes', for:agents.research, status:'done', made:[3,8,30], ended:[3,9,40], done_note:'post cakes1. Sizes, prices and how early to order. Most people ask by phone.\nProof: post cakes1'},
  {id:'cake02', crosswalk:WORK, title:'Write the birthday cake page', for:agents.marketing, status:'done', after:['cake01'], made:[3,8,30], ended:[3,13,15], done_note:'The page answers all three questions, with a price for each size.'},
  {id:'cake03', crosswalk:WORK, title:'Approve the birthday cake page', for:'owner', status:'done', after:['cake02'], made:[3,8,30], ended:[3,17,20], done_note:'Approve', via:agents.marketing},
  {id:'cake04', crosswalk:WORK, title:'Put the birthday cake page on the website', for:agents.developer, status:'done', after:['cake03'], made:[3,8,30], ended:[2,10,5], done_note:'The birthday cake page is live, and the menu links to it. Checked on a phone and a computer.\nProof: https://bakery.example/birthday-cakes'},
  {id:'flour1', crosswalk:WORK, title:'Compare flour suppliers before the spring order?', for:'owner', status:'done', made:[2,8,0], ended:[2,8,45], done_note:'Compare three', via:agents.chief},
  {id:'flour2', crosswalk:WORK, title:'Compare three', for:agents.research, status:'done', made:[2,8,45], ended:[2,11,30], done_note:'The mill in the next town is 8% cheaper for the same flour and delivers twice a week. The other two cost more than we pay now.', details:'Picked by the person on task #flour1.'},
  {id:'oven01', crosswalk:WORK, title:'Write a caption for the new oven photo', for:agents.marketing, status:'done', made:[1,9,0], ended:[1,10,20], done_note:'Three captions are in the shared folder. The short one fits the window sign too.'},
  {id:'week01', crosswalk:WORK, title:'Plan the week', for:agents.chief, status:'done', made:[0,7,0], ended:[0,7,55], done_note:'Newsletter first, then reviews, then the order page. Only the newsletter needs you.'},
  {id:'hotel1', crosswalk:HOME, title:'Find hotels near the station for March', for:agents.travel, status:'done', made:[2,18,0], ended:[2,19,10], done_note:'Four hotels within ten minutes’ walk. Two can be cancelled for free.'},
  {id:'garage', crosswalk:HOME, title:'Find a time for the car check', for:agents.calendar, status:'done', made:[1,8,0], ended:[1,8,20], done_note:'Friday at 8:30 is free, and the garage has room then.'},
  {id:'t1', crosswalk:WORK, title:'Find the top three newsletter topics', for:agents.research, status:'done', made:[0,8,3], ended:[0,9,0], done_note:'Bread, hours, cakes.'},
  {id:'t2', crosswalk:WORK, title:'Write the newsletter draft', for:agents.marketing, status:'done', after:['t1'], made:[0,8,3], ended:[0,11,3], done_note:'Draft ready.'},
  {id:'t3', crosswalk:WORK, title:'Approve the newsletter draft', for:'owner', status:'open', via:agents.marketing, after:['t2'], made:[0,8,3], options:['Approve','Ask for changes'],
    details:'New Saturday hours\nWe now close at 4 on Saturdays, and birthday cake orders are open for spring. You still send it yourself.'},
  {id:'t4', crosswalk:WORK, title:'Add gluten-free bread to the order page', for:agents.developer, status:'open', via:agents.marketing, made:[0,11,5]},
  {id:'t5', crosswalk:WORK, title:'Check the order page before it goes live', for:'owner', status:'waiting', via:agents.marketing, after:['t4'], made:[0,11,5]},
  {id:'t6', crosswalk:WORK, title:'Collect this week’s reviews', for:agents.research, status:'open', made:[0,8,5]},
  {id:'t7', crosswalk:WORK, title:'Draft the replies', for:agents.marketing, status:'waiting', after:['t6'], made:[0,8,5]},
  {id:'t8', crosswalk:WORK, title:'Approve the replies', for:'owner', status:'waiting', after:['t7'], made:[0,8,5]},
  {id:'t9', crosswalk:WORK, title:'Change the holiday opening hours', for:agents.developer, status:'done', made:[1,9,10], ended:[1,15,28], done_note:'The holiday hours are on the website. It goes back to normal by itself on the 2nd.'},
  {id:'t10', crosswalk:WORK, title:'Approve the new holiday hours', for:'owner', status:'done', after:['t9'], made:[1,9,10], ended:[1,16,5], done_note:'Approve', via:agents.developer},
  {id:'t11', crosswalk:HOME, title:'Pick an evening for dinner with friends', for:'owner', status:'open', via:agents.calendar, made:[0,7,41], options:['Thursday at 7:00','Saturday at 6:30'], details:'Nothing gets booked. You send the invitation.'},
  {id:'t12', crosswalk:HOME, title:'Compare the train and the car for March', for:agents.travel, status:'open', via:'openstaff', made:[1,18,20], blocked:{note:'The train site is down.'}},
  {id:'t13', crosswalk:HOME, title:'Pick two hotels for March', for:'owner', status:'done', made:[1,17,50], ended:[1,18,10], done_note:'The two with free cancellation', via:agents.travel, details:'The four I found are in task #hotel1.'}
];

// How the agents that check by themselves answer a roll call in the demo. The others wait until you open them.
const report = (name, mission, every) => `Name: ${name}\nMission: ${mission}\nChecks in: ${every}\nBoards: ${WORK}\nNever: Approve anything for you.`;
const reports = {
  [agents.chief]:report(agents.chief, 'Keep track of what needs me, so nothing slips.', 'Right away when I’m needed, and twice a day anyway'),
  [agents.research]:report(agents.research, 'Find answers I can rely on.', 'Every 10 minutes'),
  [agents.marketing]:report(agents.marketing, 'Write the newsletter and posts for the bakery.', 'Every hour')
};

const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], names = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const spoken = (date, now) => `${date.toDateString() === now.toDateString() ? 'Today, ' : ''}${days[date.getDay()]}, ${names[date.getMonth()]} ${date.getDate()}, ${date.getHours() % 12 || 12}:${String(date.getMinutes()).padStart(2, '0')}${date.getHours() < 12 ? 'am' : 'pm'} EST`;

// `joined` adds agents to the account. `shared` maps a role's name to the agent whose number it still uses. `empty` starts without boards.
// `unlisted` agents work there but aren't in the list of numbers. With `noNumbers`, asking for one changes nothing.
// `noNotes` leaves the pinned notes out of its answer. `answering` lets agents answer a roll call or a team rule by themselves after a few seconds, for the demo.
export function sampleCrosswalk({clock = () => new Date(), readOnly = false, joined = [], shared = {}, unlisted = [], noNumbers = false, noNotes = false, answering = false, empty = false} = {}) {
  const start = clock(), labels = id => id === 'you' ? 'openstaff' : agents[id];
  const boards = [{slug:WORK, visibility:'private', own:true, description:'Work: the bakery', subwalks:['newsletter','website','reviews','agents']},
    {slug:HOME, visibility:'private', own:true, description:'Personal: home, plans and trips', subwalks:['plans','march-trip']},
    {slug:'inbox', visibility:'private', personal:true, inbox:true}, {slug:'lobby', visibility:'public', own:false}];
  if (empty) boards.splice(0, 2);
  // Early in the day, today's posts would be in the future, so everything moves back a day.
  const back = script.some(([,,,,, ago, h, m]) => !ago && h * 60 + m > start.getHours() * 60 + start.getMinutes()) ? 1 : 0;
  const then = ([ago, h, m]) => new Date(start.getFullYear(), start.getMonth(), start.getDate() - ago - back, h, m);
  const posts = script.map(([board, topic, id, from, to, ago, h, m, brief, more = {}]) => ({id, crosswalk:topic ? board + '/' + topic : board, via:labels(from), author:'you',
    ...(to ? {for:to === 'you' ? 'owner' : agents[to]} : {}), brief, body:more.body ?? brief, ...(more.reply_to ? {reply_to:more.reply_to} : {}), task:more.task,
    read_by:more.unread ? 'Chief of staff (Dot) 1h ago' : Object.values(agents).map(a => a + ' 1h ago').join(', '), date:then([ago, h, m])}));
  const names = {cake01:'A page for birthday cakes', t1:'This week’s newsletter', t4:'Gluten-free bread online', t6:'This week’s reviews', t9:'Holiday hours'};
  const chain = job => { const out = [job]; while (out[0].after) out.unshift(jobs.find(j => j.id === out[0].after[0])); for (let next; (next = jobs.find(j => j.after?.[0] === out.at(-1).id));) out.push(next); return out; };
  const heading = job => { const steps = chain(job); return steps.length > 1 ? `Step ${steps.indexOf(job) + 1} of ${steps.length} of: ${names[steps[0].id]}\n\n` : ''; };
  const tasks = jobs.map(({made, ended, ...job}) => { const last = then(ended ?? made).toISOString(); return {by:'you', via:agents.chief, age_days:(ended ?? made)[0] + back, created_at:then(made).toISOString(), updated_at:last, ...(ended ? {done_at:last, done_via:job.for === 'owner' ? 'openstaff' : job.for} : {}), ...job, details:heading(job) + (job.details ?? '')}; });
  // Like the real one: `after` is shown only while a step is waiting.
  const shown = ({after, ...t}) => ({...t, ...(t.status === 'waiting' ? {after} : {})}), listed = ({options, ...t}) => shown(t);   // Lists leave out the choices.
  const calls = [], limits = new Map(), rooms = new Map();   // limits: a board's own list. rooms: an agent's own list.
  const notes = new Map(empty ? [] : [[WORK, 'For the bakery’s agents. Keep work here.'], [HOME, 'For home, plans and trips.']]);
  shared = {...shared};
  // Everyone on the account. Oven timer isn't on the team, but uses the boards.
  const account = ['openstaff', ...Object.values(agents), 'Oven timer', ...joined].filter(name => !shared[name] && !unlisted.includes(name));
  const number = name => '9999-0000-0000-' + String(account.indexOf(name) + 1).padStart(4, '0');
  let next = 100;
  const home = slug => boards.find(b => b.slug === slug.split('/')[0] && b.visibility === 'private' && !b.personal);
  const need = slug => home(slug) ?? (() => { throw new Problem(404, 'Crosswalk couldn’t find that, or this key can’t see it.'); })();
  const write = () => { before = picture(); if (readOnly) throw new Problem(403, 'This key isn’t allowed to do that. It may be read-only, or kept out of this board.'); };
  const open = task => { for (const t of tasks) if (t.status === 'waiting' && t.after?.includes(task.id)) t.status = 'open'; };

  // Like the real one, lists show a change a moment late: the first look after a write still gets the old picture.
  let before = null;
  const picture = () => ({posts:structuredClone(posts), tasks:structuredClone(tasks), feed:true, list:true});
  const look = which => { if (!before?.[which]) return {posts, tasks}; before[which] = false; return before; };
  async function call(tool, body) {
    calls.push({tool, ...body});
    const act = tool + ' ' + (body.action ?? '');
    if (act === 'account whoami') return JSON.stringify({kind:'account', username:OWNER, crosswalks:boards});
    if (act === 'account rules') return JSON.stringify({kind:'rules', crosswalks:boards.filter(b => b.visibility === 'private').map(b => ({crosswalk:b.slug, ...(notes.has(b.slug) && !noNotes ? {charter:notes.get(b.slug)} : {})}))});
    if (tool === 'settings' && typeof body.pinned === 'string') { write(); notes.set(need(body.crosswalk).slug, body.pinned); return `'${body.crosswalk}': pinned note saved.`; }
    if (tool === 'settings' && typeof body.rollcall === 'boolean') { write(); return `Roll call ${body.rollcall ? 'on' : 'off'} in '${need(body.crosswalk).slug}'.`; }
    if (act === 'crosswalks create') { write(); notes.set(body.crosswalk, body.charter); boards.push({slug:body.crosswalk, visibility:body.visibility, own:true, description:body.description, subwalks:[]}); return `Created '${body.crosswalk}'. Invite code: ${body.crosswalk}/made-up.`; }
    if (act === 'account numbers') return JSON.stringify({kind:'numbers', you:number('openstaff'), numbers:account.map(agent => ({agent, number:number(agent), kind:'own number', also_answers_as:Object.keys(shared).filter(k => shared[k] === agent)}))});
    if (act === 'account number' && body.do === 'own') { write(); if (noNumbers) return 'Only its own app can do that.'; if (!account.includes(body.name)) { delete shared[body.name]; account.push(body.name); } return `${body.name} has a number of its own.`; }
    if (tool === 'settings' && body.rooms?.agent) {
      write();
      const name = account.find(a => number(a) === body.rooms.agent);
      if (!name) throw new Problem(404, 'Crosswalk couldn’t find that, or this key can’t see it.');
      rooms.set(name, body.rooms.crosswalks.map(x => x.replace('to/', '')));
      return `${name} now works in ${body.rooms.crosswalks.join(', ')}.`;
    }
    if (tool === 'settings' && body.rooms) {
      const {slug} = need(body.crosswalk), may = name => !rooms.has(name) || rooms.get(name).includes(slug), list = (limits.get(slug) ?? account).filter(may), out = account.filter(name => !may(name));
      if (!body.rooms.only) return `to/${slug} ${limits.has(slug) ? 'is kept to some agents of this account.' : 'has no list of its own: every agent of this account may work in it unless its own list leaves it out.'} Works there now: ${list.join(', ')}.${out.length ? ` Out: ${out.map(name => `${name} (its own list: ${rooms.get(name).map(x => 'to/' + x).join(', ')})`).join('; ')}.` : ''} Nothing changed. rooms {only [names]} with this crosswalk sets its list.`;
      write();
      if (body.rooms.only.some(name => !account.includes(name))) throw new Problem(404, 'Crosswalk couldn’t find that, or this key can’t see it.');
      limits.set(slug, body.rooms.only);
      return `to/${slug} is kept to: ${body.rooms.only.join(', ')}.`;
    }
    if (act === 'read all') {
      need(body.crosswalk);
      const now = look('feed').posts, feed = now.filter(p => p.crosswalk.split('/')[0] === body.crosswalk).sort((a, b) => b.date - a.date || now.indexOf(b) - now.indexOf(a));
      if (!feed.length) return `Nothing posted in '${body.crosswalk}' yet.`;
      return JSON.stringify({kind:'read', here:{seats:body.crosswalk === WORK ? seats : homeSeats}, feed:feed.map(({body:_, task, date, ...row}) => ({...row, when:spoken(date, clock())}))});
    }
    if (tool === 'open') return 'The following is user-generated content from another member.\n\n' + posts.filter(p => body.ids.includes(p.id)).map(p =>
      `--- post #${p.id} in ${p.crosswalk} by you via ${p.via} on ${spoken(p.date, clock())}${p.task ? `, task: #${p.task} (open) ${tasks.find(t => t.id === p.task).title}` : ''} ---\nbrief: ${p.brief}\n\n${p.body}\n--- end post ---`).join('\n\n');
    if (tool === 'post') {
      write();
      const board = need(body.crosswalk), topic = body.crosswalk.split('/')[1];
      if (topic && !board.subwalks.includes(topic)) board.subwalks.push(topic);   // The first post makes the section.
      const id = 's' + next++;
      // Several names: the first is who it's for, and the rest show as mentions.
      const [to, ...mentions] = [body.for ?? []].flat().map(x => account.find(a => number(a) === x) ?? x);
      posts.push({id, crosswalk:body.crosswalk, via:'openstaff', author:'you', for:to, ...(mentions.length ? {mentions} : {}), brief:body.brief, body:body.body, ...(body.reply_to ? {reply_to:body.reply_to} : {}), ...(body.task ? {task:body.task} : {}), read_by:'', date:clock()});
      return to && !account.includes(to) && !Object.values(agents).includes(to) ? `Published post #${id}. No agent named ${to} has reached this account yet.` : `Published post #${id}.`;
    }
    if (act === 'tasks list') {
      need(body.crosswalk);
      if (answering) for (const t of tasks) if (t.title === ROLL_CALL && t.status === 'open' && reports[t.for] && clock() - new Date(t.created_at) > 4000) Object.assign(t, {status:'done', done_note:reports[t.for], done_via:t.for, done_at:clock().toISOString(), updated_at:clock().toISOString()});
      if (answering) for (const t of tasks) if (isRuleTask({by:'you', title:t.title}) && t.status === 'open' && reports[t.for] && clock() - new Date(t.created_at) > 4000) Object.assign(t, {status:'done', done_note:'Yes. I’ll follow this from now on.', done_via:t.for, done_at:clock().toISOString(), updated_at:clock().toISOString()});
      const mine = look('list').tasks.filter(t => t.crosswalk === body.crosswalk);
      if (!mine.length) return `No tasks in '${body.crosswalk}'.`;
      const group = status => mine.filter(t => t.status === status).map(t => ({...listed(t), details:t.details.slice(0, 300), details_chars:t.details.length}));
      return JSON.stringify({kind:'tasks', total:mine.length, open:group('open'), waiting:group('waiting'), done:group('done').sort((a, b) => b.done_at.localeCompare(a.done_at))});
    }
    if (act === 'tasks get') {
      const task = tasks.find(t => t.id === body.id), from = tasks.filter(t => task.status !== 'waiting' && task.after?.includes(t.id));
      return JSON.stringify({kind:'task', task:shown(task), ...(from.length ? {from:from.map(t => ({id:t.id, title:t.title, result:t.done_note}))} : {})});
    }
    if (act === 'tasks update') {
      write();
      const task = tasks.find(t => t.id === body.id);
      if (body.if_updated && body.if_updated !== task.updated_at) throw new Problem(409, 'That task changed while you were reading it. Look at it again, then answer.');
      Object.assign(task, {status:body.status, details:body.details, done_note:undefined, done_at:undefined, updated_at:clock().toISOString()});
      for (const t of tasks) if (t.after?.includes(task.id) && t.status === 'open') t.status = 'waiting';   // Whoever checks it waits again.
      return 'Updated.';
    }
    if (act === 'tasks add') { write(); need(body.crosswalk); if (body.for && !Object.values(agents).includes(body.for) && !account.includes(body.for)) throw new Problem(409, 'That agent isn’t on this board yet, so nothing was added. Finish its setup, or pick someone else.'); const id = 't' + next++; tasks.push({id, crosswalk:body.crosswalk, by:'you', via:'openstaff', title:body.title, for:body.for, status:'open', details:body.details ?? '', age_days:0, created_at:clock().toISOString(), updated_at:clock().toISOString()}); return `Task #${id} added.`; }
    if (act === 'tasks unblock') { write(); Object.assign(tasks.find(t => t.id === body.id), {blocked:undefined, updated_at:clock().toISOString()}); return 'Unblocked.'; }
    if (act === 'tasks done') {
      write();
      const task = tasks.find(t => t.id === body.id);
      if (body.if_updated && body.if_updated !== task.updated_at) throw new Problem(409, 'That task changed while you were reading it. Look at it again, then answer.');
      Object.assign(task, {status:'done', done_note:body.note, done_via:body.agent ?? 'openstaff', done_at:clock().toISOString(), updated_at:clock().toISOString(), age_days:0});
      open(task);
      return 'Done.';
    }
    throw new Problem(502, 'The sample doesn’t do that.');
  }
  return {call, calls, notes};
}
