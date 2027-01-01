// Everything OpenStaff reads from or writes to Crosswalk goes through this file.
// Reads always peek, so looking here never marks anything as read by your agents.
import { ROLL_CALL, QUESTIONS_ASKED, answers, complete, needsNumber, toAsk } from '../app/check.mjs';
import { WITHDRAWN, noteWith, ruleDetails, ruleTitle, told, unanswered } from '../app/rules.mjs';

const API = 'https://mcp.crosswalk.to/v1/';
const reserved = /^(inbox|notes|popular|sent|agents)$/i;
export const isBoard = name => typeof name === 'string' && /^[a-z0-9_-]{1,100}$/i.test(name) && !reserved.test(name);
export const isTopic = name => typeof name === 'string' && /^[a-z0-9-]{1,32}$/.test(name);
export const isId = id => typeof id === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(id);

// A problem worth showing to the owner in plain words.
export class Problem extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

// Sends one call to the real service. `text` holds the answer: JSON, or a plain sentence.
export function connect(key, request = fetch) {
  return async (tool, body) => {
    let response;
    try {
      response = await request(API + tool, {
        method:'POST', redirect:'error', signal:AbortSignal.timeout(20000),
        headers:{Authorization:'Bearer ' + key, 'Content-Type':'application/json'}, body:JSON.stringify(body)
      });
    } catch { throw new Problem(502, 'Couldn’t reach Crosswalk. Check your connection and try again.'); }
    const answer = await response.json().catch(() => null);
    const text = typeof answer?.text === 'string' ? answer.text : '';
    if (response.status === 401) throw new Problem(401, 'Crosswalk didn’t accept the key. Make a new one at crosswalk.to/keys.');
    if (response.status === 403) throw new Problem(403, 'This key isn’t allowed to do that. It may be read-only, or kept out of this board.');
    if (response.status === 404) throw new Problem(404, 'Crosswalk couldn’t find that, or this key can’t see it.');
    // A refusal explains itself as JSON inside the text: {error, hint}.
    const why = json(text), reason = string(why?.error) || string(answer?.error);
    if (reason === 'no_such_agent') throw new Problem(409, 'That agent isn’t on this board yet, so nothing was added. Finish its setup, or pick someone else.');
    if (/task_changed/.test(reason + text)) throw new Problem(409, 'That task changed while you were reading it. Look at it again, then answer.');
    if (response.status === 429) throw new Problem(429, 'Crosswalk asked us to slow down. Try again in a few minutes.');
    if (!response.ok || !answer) throw new Problem(502, text ? 'Crosswalk said: ' + firstLine(string(why?.hint) || text) : 'Crosswalk had a problem. Try again.');
    return text;
  };
}
const firstLine = text => { const line = text.split('\n')[0]; return line.length > 240 ? line.slice(0, 240) + '…' : line; };
const json = text => { try { return JSON.parse(text); } catch { return null; } };
const string = value => typeof value === 'string' ? value : '';
const rowsOf = value => Array.isArray(value) ? value.filter(row => row && typeof row === 'object' && !Array.isArray(row)) : [];

// Agents sign as "Marketing (Duet)". The first part is the teammate, the second what runs it.
export function split(label) {
  const match = /^(.*?)\s*\(([^()]*)\)\s*$/.exec(label.trim());
  const name = (match?.[1] || label).trim();
  return {name:name.charAt(0).toUpperCase() + name.slice(1), tool:match?.[1] ? match[2] : '', label:label.trim()};
}
export const isOwner = (name, username) => Boolean(name) && (/^(owner|you)$/i.test(name) || (username && name.replace(/^@/, '').toLowerCase() === username.toLowerCase()));
// openstaff is only your window on the board, so what an agent addresses to it is for you.
const isForYou = (label, username) => isOwner(label, username) || /^open ?staff/i.test(label);
export const isUs = via => !via || /^open ?staff/i.test(via);

const months = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
// Crosswalk writes times for people: "Today, Fri, Dec 25, 10:28am EST".
export function parseWhen(when, now = new Date()) {
  const m = /(\w{3}), (\w{3}) (\d{1,2})(?:, (\d{4}))?, (\d{1,2}):(\d{2})\s?(am|pm)/i.exec(when ?? '');
  const month = m ? months.indexOf(m[2].toLowerCase()) : -1;
  if (month < 0) return {day:'', time:'', at:0};
  const hour = Number(m[5]) % 12 + (/pm/i.test(m[7]) ? 12 : 0);
  let year = m[4] ? Number(m[4]) : now.getFullYear();
  if (!m[4] && new Date(year, month, Number(m[3])) - now > 2 * 864e5) year--;
  const date = new Date(year, month, Number(m[3]));
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const ago = Math.round((today - date) / 864e5);
  return {day:/^today/i.test(when) || ago === 0 ? 'Today' : ago === 1 ? 'Yesterday' : `${m[1]}, ${m[2]} ${m[3]}`,
    time:`${m[5]}:${m[6]} ${m[7].toLowerCase()}`, at:date.getTime() + (hour * 60 + Number(m[6])) * 6e4};
}

// "Claude: runs on its own (checks about every 14 min, …)" says when a message will be read.
export function schedule(seat, tool) {
  if (/woken on demand/i.test(seat)) return 'Starts right away.';
  const every = /checks about (hourly|daily|every (\d+) (min|hour|day)\w*)/i.exec(seat);
  if (every?.[1].toLowerCase() === 'hourly') return 'Checks about every hour.';
  if (every?.[1].toLowerCase() === 'daily') return 'Checks about once a day.';
  if (every) return `Checks about every ${every[2]} ${{min:'minute', hour:'hour', day:'day'}[every[3].toLowerCase()]}${every[2] === '1' ? '' : 's'}.`;
  // Seen on December 27, 2026: “runs on its own (routine set 3 hours ago, next run due in about 21 hours; …)”.
  const next = /next run due in (about )?(\d+ (?:min|hour|day)\w*)/i.exec(seat);
  if (next) return `Checks on a schedule, next in about ${next[2]}.`;
  if (/only when the person is here/i.test(seat)) return `Reads it when you open ${tool} and say “Check Crosswalk”.`;   // Opening it wasn't enough for a real one.
  return 'Checks on its own.';
}

export async function listBoards(call) {
  const answer = json(await call('account', {action:'whoami'}));
  return {username:string(answer?.username),
    boards:rowsOf(answer?.crosswalks).filter(r => r.visibility === 'private' && !r.personal && !r.inbox && !r.notes && !r.agents && !r.with && isBoard(r.slug))
      .map(r => ({name:r.slug, about:string(r.description), topics:(Array.isArray(r.subwalks) ? r.subwalks : []).filter(isTopic)}))};
}

// A message to everyone names each role, so that each has it waiting, and Crosswalk lists the first of them as who it's for.
// openstaff sends to one agent only when you typed its @name, so without that name it went to everyone.
const toEveryone = (row, username) => /^open ?staff/i.test(string(row.via)) && string(row.for) && !isOwner(row.for, username) && !string(row.brief).toLowerCase().includes('@' + split(row.for).name.toLowerCase());
export function readPosts(board, answer, username) {
  if (!Array.isArray(answer?.feed)) return {posts:[], seats:[], more:false};   // An empty board answers in a sentence.
  const posts = new Map();
  for (const row of rowsOf(answer.feed)) {
    const [home, topic = 'general'] = string(row.crosswalk).split('/');
    // A row from another board would mean the wrong team is reading it. Refuse the lot.
    if (home !== board || row.id == null || typeof row.brief !== 'string') throw new Problem(502, 'Crosswalk sent something unexpected for this board.');
    const id = String(row.id);
    if (posts.has(id)) continue;
    const us = isUs(row.via), from = split(us ? 'You' : row.via), toLabel = toEveryone(row, username) ? '' : string(row.for);
    posts.set(id, {id, topic, from:us ? 'you' : from.name, tool:us ? '' : from.tool, number:us ? '' : string(row.via_number),
      to:toLabel ? isForYou(toLabel, username) ? 'you' : split(toLabel).name : '', toLabel, text:row.brief, replyTo:row.reply_to == null ? '' : String(row.reply_to),
      fyi:row.fyi === true, readBy:string(row.read_by).split(/,\s*/).map(x => x.replace(/\s+(just now|\d+\w* ago)$/, '')).filter(Boolean), ...parseWhen(row.when)});
  }
  const seats = (Array.isArray(answer.here?.seats) ? answer.here.seats : []).filter(s => typeof s === 'string')
    .map(s => { const cut = s.indexOf(': '); return cut < 0 ? null : {...split(s.slice(0, cut)), text:s.slice(cut + 2)}; }).filter(Boolean);
  return {posts:[...posts.values()].reverse(), seats, more:Boolean(answer.next_cursor)};
}

const refs = value => (Array.isArray(value) ? value : value == null || value === '' ? [] : String(value).split(','))
  .map(x => String(x && typeof x === 'object' ? x.id ?? '' : x).trim().replace(/^#/, '').split(/\s/)[0]).filter(isId);
// Steps of one job say so at the top of their details. Crosswalk drops the `after` link once a step opens, so this is what ties them together.
const STEP = /^Step (\d+) of (\d+) of: ([^\n]*)\n*/;
export function readTask(row, username, waiting = false) {
  const forLabel = string(row.for), mine = isForYou(forLabel, username);
  const status = row.failed ? 'failed' : row.status === 'done' ? 'done' : row.blocked || row.blocked_at || row.block_note ? 'stuck' : waiting || row.status === 'waiting' ? 'waiting' : 'open';
  const step = STEP.exec(string(row.details));
  return {id:String(row.id), title:string(row.title), status, step:step ? Number(step[1]) : 0, steps:step ? Number(step[2]) : 0, job:step?.[3] ?? '', created:string(row.created_at), for:mine ? 'you' : forLabel ? split(forLabel).name : '', forLabel, by:isUs(row.via) ? 'you' : split(row.via).name,
    details:string(row.details).replace(STEP, ''), cut:Number(row.details_chars) > string(row.details).length, options:(Array.isArray(row.options) ? row.options : []).filter(x => typeof x === 'string').slice(0, 4),
    after:refs(row.after ?? row.waits_on), stuck:string(row.block_note) || string(row.blocked?.note) || (typeof row.blocked === 'string' ? row.blocked : ''),
    note:string(row.done_note) || string(row.note), doneBy:string(row.done_via), closedBy:isUs(row.done_via) || isOwner(row.done_via, username) ? 'you' : split(row.done_via).name, days:Number.isFinite(row.age_days) ? Math.floor(row.age_days) : null, doneAt:string(row.done_at), due:string(row.due), updated:string(row.updated_at)};
}

export async function listTasks(call, board, username) {
  const tasks = new Map();
  let cursor;
  for (let page = 0; page < 10; page++) {
    const answer = json(await call('tasks', {action:'list', crosswalk:board, status:'all', limit:100, ...(cursor ? {cursor} : {})}));
    if (!answer) return [...tasks.values()];
    for (const [group, rows] of Object.entries(answer)) {
      if (group === 'repeats') continue;    // Standing jobs. Each run shows up as its own task.
      for (const row of rowsOf(rows)) {
        if (typeof row.title !== 'string' || row.id == null) continue;
        if (row.crosswalk !== board) throw new Problem(502, 'Crosswalk sent something unexpected for this board.');
        if (!tasks.has(String(row.id)) || group === 'waiting') tasks.set(String(row.id), readTask(row, username, group === 'waiting'));
      }
    }
    cursor = answer.next_cursor;
    if (!cursor) break;
  }
  return [...tasks.values()];
}

// Opened posts come back as text, with a header line and an end line around each one.
// The text inside is an agent's own, so it could imitate those lines. Nothing here trusts it.
const HEAD = /^--- post #([A-Za-z0-9_-]+) (.*) ---$/gm;
export function readOpened(text, id) {
  const head = new RegExp(HEAD.source, 'm').exec(text), end = text.lastIndexOf('\n--- end post ---');
  if (head?.[1] !== id || end < head.index) return null;
  return text.slice(head.index + head[0].length, end).trim().replace(/^brief: /, '');
}
// Which task each opened post is about. An id that turns up twice has been imitated, so it gets none.
export function readLinks(text, ids) {
  const heads = [...text.matchAll(HEAD)];
  return Object.fromEntries(ids.map(id => { const found = heads.filter(h => h[1] === id); return [id, found.length === 1 ? /, task: #([A-Za-z0-9_-]+) /.exec(found[0][2])?.[1] ?? '' : '']; }));
}

// Who can use a board, from Crosswalk's sentence about it. null when it can't be read, so nobody loses access by mistake.
export function readWorkers(text, known) {
  const said = /Works there now: (.+?)\.(?= Out: | Nothing changed| rooms \{|\s*$)/s.exec(text);
  const here = said ? said[1].split(', ') : [];
  return here.length && here.every(name => known.includes(name)) ? {here, limited:!/has no list of its own/.test(text)} : null;
}
// Every agent on the account, and which one this key is.
export function readNumbers(answer) {
  const rows = rowsOf(answer?.numbers).filter(r => string(r.agent)).map(r => ({name:r.agent, number:String(r.number ?? ''), also:(Array.isArray(r.also_answers_as) ? r.also_answers_as : []).filter(x => typeof x === 'string')}));
  return {agents:rows, me:rows.find(r => r.number && r.number === String(answer?.you ?? ''))?.name ?? ''};
}
// Which roles a message can name, and how. A role with its own number goes by that. One that shares a number goes by its name.
// Crosswalk doesn't say what a name it doesn't know does to the rest, so those are left out.
export function addressable(labels, agents) {
  const same = (a, b) => a.toLowerCase() === b.toLowerCase();
  const as = label => agents.find(a => a.number && same(a.name, label))?.number ?? (agents.some(a => a.also.some(x => same(x, label))) ? label : '');
  return {found:labels.filter(as).map(label => ({label, as:as(label)})), missed:labels.filter(label => !as(label))};
}
// Each board's pinned note. A board whose note isn't there is left out, so nobody writes over a note they couldn't read.
export const readNotes = answer => new Map(rowsOf(answer?.crosswalks).filter(r => string(r.charter)).map(r => [string(r.crosswalk), r.charter]));
const LONGEST_NOTE = 20000;
const MOST = 20;   // The longest list of agents Crosswalk takes for one board.
export const MOST_NAMED = 9;   // And for one message.

// One Crosswalk account. Remembers opened messages, because Crosswalk limits how many you open an hour.
export function crosswalk(call, {hour = 36e5, now = Date.now, pause = 350} = {}) {
  const links = new Map(), opens = [], kept = new Map(), picks = new Map();
  let listed;
  const boards = async (fresh = false) => {
    if (fresh || !listed || now() - listed.at > 60000) listed = {at:now(), ...await listBoards(call)};
    return listed;
  };
  const mayOpen = count => { while (opens.length && now() - opens[0] > hour) opens.shift(); if (opens.length + count > 40) return false; for (let i = 0; i < count; i++) opens.push(now()); return true; };

  async function load(name) {
    const known = await boards(), info = known.boards.find(b => b.name === name);
    if (!info) throw new Problem(404, `Your key can’t see a board called ${name}. Choose another one in Team setup.`);
    const [feed, tasks] = await Promise.all([call('read', {action:'all', crosswalk:name, peek:true, budget_tokens:40000}), listTasks(call, name, known.username)]);
    await addChoices(tasks);
    const {posts, seats, more} = readPosts(name, json(feed), known.username);
    // Learn which task a recent message to you belongs to. Lists leave that out.
    const ask = posts.filter(p => p.to === 'you' && !links.has(p.id)).slice(-10).map(p => p.id);
    if (ask.length && mayOpen(ask.length)) {
      const opened = await call('open', {ids:ask, peek:true}).catch(() => null);
      if (opened !== null) for (const [id, task] of Object.entries(readLinks(opened, ask))) links.set(id, task);
    }
    for (const post of posts) post.task = links.get(post.id) ?? '';
    const topics = new Set(['general', ...info.topics, ...posts.map(p => p.topic)]);
    return {name, about:info.about, topics:[...topics], posts, more, people:people(posts, seats), tasks, at:new Date(now()).toISOString()};
  }
  // Task lists leave out the choices an agent gave you, so look inside each task that waits on you. Once per version.
  async function addChoices(tasks) {
    for (const task of tasks.filter(t => t.for === 'you' && ['open','stuck'].includes(t.status) && !t.options.length)) {
      const version = task.id + ' ' + task.updated;
      if (!picks.has(version)) {
        const found = json(await call('tasks', {action:'get', id:task.id}).catch(() => ''))?.task;
        if (found) picks.set(version, readTask(found, '').options);
      }
      task.options = picks.get(version) ?? [];
    }
  }
  const forget = name => kept.delete(name);
  // Crosswalk takes a change at once, but its lists can show it up to a second later. Wait until they do.
  const settle = async (name, shows) => {
    for (let i = 0; i < 8; i++) {
      const data = await load(name).catch(() => null);
      if (data && shows(data)) { kept.set(name, {at:now(), data}); return; }
      await new Promise(done => setTimeout(done, pause));
    }
    forget(name);
  };
  // Closing your step with the verdict "changes" doesn't reopen the work before it (tried December 25, 2026).
  // Reopening that work with your note does, and Crosswalk then makes your step wait for it again.
  async function sendBack(id, changes, updated) {
    const mine = json(await call('tasks', {action:'get', id})), before = refs(mine?.from);
    if (!mine?.task || updated && mine.task.updated_at !== updated) throw new Problem(409, 'That task changed while you were reading it. Look at it again, then answer.');
    if (!before.length) throw new Problem(409, 'There’s no earlier step to send this back to. Write to the agent in chat instead.');
    for (const step of before) {
      const {task} = json(await call('tasks', {action:'get', id:step})) ?? {};
      if (!task) throw new Problem(502, 'Couldn’t open the step before this one, so nothing was sent back.');
      await call('tasks', {action:'update', id:step, status:'open', details:`${string(task.details)}\n\nChanges asked for: ${changes}`.trim(), if_updated:task.updated_at});
    }
  }
  // Posts and tasks go through either way, but the answer says when nobody by that name is connected.
  const reached = said => !/No agent named .* has reached/.test(said);
  // By default, Crosswalk gives every agent on the account a “Say what you'll do” task on a board once a second one posts there.
  // Agents that aren't on your team may never answer those. The board works without this, so a refusal doesn't stop you.
  const noExtras = async name => { await call('settings', {crosswalk:name, rollcall:false}).catch(() => {}); return name; };
  // Makes a private board, or finds the one an earlier try made. Names must be unique on all of Crosswalk, so ours end in a number.
  // `old` names boards that don't count as found, for when you want new ones.
  async function makeBoard({group, about, charter, old = []}) {
    const find = async () => (await boards(true)).boards.find(b => b.about === about && !old.includes(b.name))?.name, made = await find();
    if (made) return noExtras(made);
    const base = listed.username.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 40) + group.toLowerCase(), taken = new Set([...old, ...listed.boards.map(b => b.name)]);
    let name;
    do name = base + (1000 + Math.floor(Math.random() * 9000)); while (taken.has(name));
    await call('crosswalks', {action:'create', crosswalk:name, description:about, charter, tasks:[], visibility:'private'});
    for (let i = 0; i < 8; i++) { const seen = await find(); if (seen) return noExtras(seen); await new Promise(done => setTimeout(done, pause)); }
    throw new Problem(502, 'Crosswalk hasn’t shown the new board yet. Wait a minute, then choose “Look for other boards”.');
  }
  // Who can use each board now. `teams` is [{group, board, roles:[the name each role signs with]}].
  async function access(teams) {
    const [said, ...lists] = await Promise.all([call('account', {action:'numbers'}), ...teams.map(t => call('settings', {crosswalk:t.board, rooms:{}}))]);
    const {agents, me} = readNumbers(json(said)), same = (a, b) => a.toLowerCase() === b.toLowerCase();
    if (!me) throw new Problem(502, 'Crosswalk didn’t say which agent this key belongs to, so openstaff can’t change who uses your boards.');
    const own = label => agents.find(a => same(a.name, label)), every = teams.flatMap(t => t.roles), shares = label => agents.find(a => a.also.some(x => same(x, label)))?.name ?? '';
    // A role that shares a number with another agent can't be let in or kept out by itself.
    const waiting = every.filter(label => !own(label)).map(label => ({label, shares:shares(label)}));
    const workers = teams.map((t, i) => {
      const found = readWorkers(lists[i], agents.map(a => a.name));
      if (!found) throw new Problem(502, `Crosswalk didn’t say who can use ${t.board}, so openstaff won’t change it.`);
      return {...found, has:label => found.here.some(x => same(x, label))};
    });
    const boards = teams.map((t, i) => {
      const {here, limited, has} = workers[i], wrong = every.filter(label => !t.roles.includes(label));
      return {group:t.group, board:t.board, others:here.filter(x => x !== me && !every.some(label => same(x, label))), apart:limited && has(me) && t.roles.every(has) && !wrong.some(has)};
    });
    // Each role by itself: has it joined, can it open its own board, and can it open one it shouldn't?
    const roles = teams.flatMap((t, i) => t.roles.map(label => { const joined = Boolean(own(label)); return {label, group:t.group, joined, shares:joined ? '' : shares(label), here:joined && workers[i].has(label),
      wrong:joined ? teams.filter((other, n) => n !== i && workers[n].has(label)).map(other => other.group) : []}; }));
    return {me, waiting, boards, roles, own};
  }
  // Does what it can now: gives roles that are there without their own number one, and keeps each one that has joined to its own board.
  // Once everyone has joined, it also limits each board to its roles, this key, and any other agent that's there now and wasn't left out.
  // Before that, a limit on the board would shut out whoever joins later.
  async function keepApart(teams, leave) {
    const {roles} = await checkup(teams), sharing = roles.filter(needsNumber), refused = [];
    let now = await access(teams);
    if (!roles.some(r => r.joined) && !sharing.length) throw new Problem(409, 'None of your roles have joined Crosswalk yet, so nothing was changed.');
    const stay = teams.map((t, i) => now.boards[i].others.filter(x => !leave[t.group]?.includes(x)));
    const without = () => sharing.filter(r => now.waiting.some(w => w.label === r.label));
    if (now.waiting.length === without().length) teams.forEach((t, i) => { const count = 1 + t.roles.length + stay[i].length; if (count > MOST) throw new Problem(400, `Crosswalk lets you list up to ${MOST} agents for a board, and ${t.group} would have ${count}. Uncheck ${count - MOST} more. Nothing was changed.`); });
    const said = new Map();
    for (const {label} of sharing) said.set(label, firstLine(await call('account', {action:'number', do:'own', name:label})));
    // Its lists can lag a moment. Go on once they show the new numbers, and leave out any role that didn't get one.
    for (let i = 0; sharing.length && i < 8; i++) { now = await access(teams); if (!without().length) break; await new Promise(done => setTimeout(done, pause)); }
    for (const t of teams) for (const agent of t.roles.map(now.own).filter(a => a?.number)) await call('settings', {rooms:{agent:agent.number, crosswalks:['to/' + t.board]}});
    if (!now.waiting.length) for (const [i, t] of teams.entries()) await call('settings', {crosswalk:t.board, rooms:{only:[...new Set([now.me, ...t.roles.map(label => now.own(label).name), ...stay[i]])]}});
    // Crosswalk can answer without giving a number. Pass on what it said, so it doesn't look done.
    for (const {label} of without()) refused.push({label, said:said.get(label)});
    return {waiting:now.waiting, refused};
  }
  // Who has joined, who can open what, and how each role answered the last roll call.
  async function checkup(teams) {
    const {username} = await boards(), [{waiting, boards:now, roles}, ...tasks] = await Promise.all([access(teams), ...teams.map(t => listTasks(call, t.board, username))]);
    return {waiting, boards:now, roles:teams.flatMap((t, i) => answers(roles.filter(r => r.group === t.group), tasks[i]))};
  }
  // Adds one small task for each role that still has to answer. With `missing`, it never asks the ones that already answered well.
  async function rollCall(teams, once, missing = false) {
    const {roles} = await checkup(teams), asking = toAsk(roles), missed = [];
    if (!asking.length) throw new Problem(409, roles.some(r => r.asked === 'open') ? 'Everyone has been asked. Some haven’t answered yet.' : 'None of your roles have joined Crosswalk yet, so nobody was asked.');
    if (missing && asking.every(complete)) throw new Problem(409, `Nobody was asked. ${roles.filter(r => !asking.includes(r)).map(r => r.label).join(' and ') || 'Everyone'} ${asking.length < roles.length ? 'hasn’t joined Crosswalk yet. Finish the setup first.' : 'has already answered.'}`);
    for (const {label, group} of asking) {
      try { await call('tasks', {action:'add', crosswalk:teams.find(t => t.group === group).board, title:ROLL_CALL, for:label, details:QUESTIONS_ASKED, idempotency_key:`${once}-${roles.findIndex(r => r.label === label)}`}); }
      catch (error) { if (error.status !== 409) throw error; missed.push(label); }   // It can have a number and still not be reachable.
    }
    for (const t of teams) await settle(t.board, now => asking.filter(r => r.group === t.group && !missed.includes(r.label)).every(r => answers([r], now.tasks)[0].asked === 'open'));
    return {asked:asking.length - missed.length, missed};
  }
  // Keeps the rules in each board's pinned note, below whatever else it says. `left` names the teams whose note wasn't changed.
  async function writeRules(teams, rules) {
    const notes = readNotes(json(await call('account', {action:'rules'}))), left = [];
    for (const t of teams) {
      const now = notes.get(t.board), next = now === undefined ? null : noteWith(now, rules);
      if (next === null || next.length > LONGEST_NOTE) left.push(t.group);
      else if (next !== now) await call('settings', {crosswalk:t.board, pinned:next});
    }
    return {left};
  }
  // Tells every role that hasn't been told about a rule yet, with a small task on its own board.
  async function announce(teams, rules, text, once) {
    const {left} = await writeRules(teams, rules), {username} = await boards(), missed = [], asking = [];
    for (const [i, t] of teams.entries()) {
      const due = told(t.roles.map(label => ({label})), await listTasks(call, t.board, username), text).filter(r => !r.state);
      for (const {label} of due) {
        try { await call('tasks', {action:'add', crosswalk:t.board, title:ruleTitle(text), for:label, details:ruleDetails(!left.includes(t.group)), idempotency_key:`${once}-${i}-${t.roles.indexOf(label)}`}); asking.push({label, board:t.board}); }
        catch (error) { if (error.status !== 409) throw error; missed.push(label); }   // It hasn't joined yet.
      }
    }
    for (const t of teams) { const mine = asking.filter(r => r.board === t.board); if (mine.length) await settle(t.board, now => told(mine, now.tasks, text).every(r => r.state)); }
    return {left, asked:asking.length, missed};
  }
  // Closes a rule's unanswered tasks, then takes it out of the notes. An answer that comes in meanwhile is kept.
  async function withdraw(teams, rules, text) {
    const {username} = await boards();
    let closed = 0;
    for (const t of teams) {
      let mine = 0, changed = true;
      for (let round = 0; changed && round < 8; round++) {   // A task that changed as we closed it gets another look, once the list has caught up.
        if (round) await new Promise(done => setTimeout(done, pause));
        changed = false;
        for (const task of unanswered(await listTasks(call, t.board, username), text)) {
          try { await call('tasks', {action:'done', id:task.id, note:WITHDRAWN, ...(task.updated ? {if_updated:task.updated} : {})}); mine++; }
          catch (error) { if (error.status !== 409) throw error; changed = true; }
        }
      }
      if (changed) throw new Problem(409, 'Some tasks for this rule kept changing, so it’s still here. Try again.');
      if (mine) await settle(t.board, now => !unanswered(now.tasks, text).length);
      closed += mine;
    }
    return {closed, ...await writeRules(teams, rules)};
  }
  return {
    boards, makeBoard, checkup, keepApart, rollCall, withdraw, announce,
    async board(name) {
      const old = kept.get(name);
      if (old && now() - old.at < 8000) return old.data;
      const data = load(name);
      kept.set(name, {at:now(), data});
      data.catch(() => forget(name));
      return data;
    },
    async message(id) {
      if (!mayOpen(1)) throw new Problem(429, 'Crosswalk only lets you open so many messages an hour. Try again later, or read it on crosswalk.to.');
      const text = readOpened(await call('open', {ids:[id], peek:true}), id);
      if (text === null) throw new Problem(502, 'Couldn’t open that message.');
      return {text};
    },
    async task(id) {
      const {username} = await boards(), answer = json(await call('tasks', {action:'get', id}));
      if (!answer?.task) throw new Problem(502, 'Couldn’t open that task.');
      return readTask(answer.task, username);
    },
    // Crosswalk may wake nobody for a message with no name on it, so a message to everyone names every role it can.
    async sendAll({board, labels, ...message}) {
      const [said, seen] = await Promise.all([call('account', {action:'numbers'}), Promise.resolve(kept.get(board)?.data ?? load(board)).catch(() => null)]);
      const {agents} = readNumbers(json(said));
      if (!agents.length) throw new Problem(502, 'Crosswalk didn’t say which agents have joined, so nothing was sent. Try again.');
      // Whoever starts right away goes first, because Crosswalk wakes only the first name.
      const {found, missed} = addressable(labels, agents), quick = r => seen?.people.find(p => p.label.toLowerCase() === r.label.toLowerCase())?.when === 'Starts right away.';
      const all = [...found.filter(quick), ...found.filter(r => !quick(r))], named = all.slice(0, MOST_NAMED), to = named.map(r => r.as);
      await this.send({...message, board, to:to.length > 1 ? to : to[0]});
      return {told:named.map(r => r.label), missed, over:all.slice(MOST_NAMED).map(r => r.label)};
    },
    async send({board, topic, to, text, replyTo, once}) {
      // The owner typed this, so it already follows whatever house rules the board has.
      const said = await call('post', {crosswalk:topic === 'general' ? board : board + '/' + topic, brief:text, body:text, ...(to ? {for:to} : {}), ...(replyTo ? {reply_to:replyTo} : {}), follows_write_rules:true, idempotency_key:once});
      const id = /post #([A-Za-z0-9_-]+)/.exec(said)?.[1];
      listed = undefined;
      await settle(board, now => now.posts.some(p => p.id === id));
      return {reached:reached(said)};
    },
    // Your words go out as a message to the agent, linked to its task, because that's what starts an agent that can be woken. Then the block goes.
    // If that last part fails, the task still shows as stuck, and sending again doesn't post twice.
    async unstick({board, task, text, topic, once}) {
      const now = json(await call('tasks', {action:'get', id:task.id}))?.task;
      if (!now || now.updated_at !== task.updated) throw new Problem(409, 'That task changed while you were reading it. Look at it again, then answer.');
      const title = task.title.length > 120 ? task.title.slice(0, 119) + '…' : task.title, brief = `@${task.for}, about “${title}”: ${text}`;
      await call('post', {crosswalk:topic === 'general' ? board : board + '/' + topic, brief, body:brief, for:task.forLabel, task:task.id, follows_write_rules:true, idempotency_key:once});
      await call('tasks', {action:'unblock', id:task.id});
      await settle(board, seen => seen.tasks.find(t => t.id === task.id)?.status !== 'stuck');
    },
    async addTask({board, title, to, once}) {
      const said = await call('tasks', {action:'add', crosswalk:board, title, ...(to ? {for:to} : {}), idempotency_key:once});
      const id = /Task #([A-Za-z0-9_-]+)/.exec(said)?.[1];
      await settle(board, now => now.tasks.some(t => t.id === id));
      return {reached:reached(said)};
    },
    async answer({board, id, choice, changes, updated}) {
      const verdict = /^approved?\b/i.test(choice ?? '') ? 'approved' : '';
      if (changes) await sendBack(id, changes, updated);
      else await call('tasks', {action:'done', id, note:choice, ...(verdict ? {verdict} : {}), ...(updated ? {if_updated:updated} : {})});
      await settle(board, now => { const task = now.tasks.find(t => t.id === id); return !task || task.updated !== updated || !['open','stuck'].includes(task.status); });
    }
  };
}

// Everyone who works on a board, newest speakers first, with when each one reads.
export function people(posts, seats) {
  const found = new Map();
  const add = (person, key = person.name.toLowerCase()) => { if (!found.has(key)) found.set(key, person); };
  for (const p of [...posts].reverse()) if (p.from !== 'you') {
    const label = p.tool ? `${p.from} (${p.tool})` : p.from;
    add({name:p.from, tool:p.tool, label, number:p.number, spoke:true});
  }
  for (const s of seats) if (!isUs(s.label)) add({name:s.name, tool:s.tool, label:s.label, number:'', spoke:false});
  return [...found.values()].map(p => {
    const seat = seats.find(s => s.label.toLowerCase() === p.label.toLowerCase()) ?? seats.find(s => s.name.toLowerCase() === p.name.toLowerCase());
    return {...p, when:seat ? schedule(seat.text, p.tool || p.name) : ''};
  });
}
