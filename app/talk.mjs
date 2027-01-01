// What the chat and the task board show, worked out from Crosswalk's posts and tasks.
// No screens here, so the tests can check the rules.
import { list } from './plan.mjs';

// Crosswalk keeps talk between agents in its own section. It never asks for your attention.
export const QUIET = new Set(['agents', 'musings']);
export const sortTopics = names => [...new Set(['general', ...names])].sort((a, b) =>
  (b === 'general') - (a === 'general') || QUIET.has(a) - QUIET.has(b) || a.localeCompare(b));
export const topicName = text => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32).replace(/-+$/, '');

export function unseen(posts, topic, lastSeen) {
  // lastSeen is the newest message you had on screen: {id, at}. If it's too old to be in the list, go by its time.
  const here = posts.filter(p => p.topic === topic), at = here.findIndex(p => p.id === lastSeen?.id);
  const fresh = (at < 0 && lastSeen?.at ? here.filter(p => p.at > lastSeen.at) : here.slice(at + 1)).filter(p => p.from !== 'you');
  return {any:!QUIET.has(topic) && fresh.length > 0, forYou:QUIET.has(topic) ? 0 : fresh.filter(p => p.to === 'you' && !p.fyi).length};
}

const LONG = 600;
export function shorten(text, max = 420) {
  if (text.length <= LONG) return {text, cut:false};
  const part = text.slice(0, max), end = Math.max(part.lastIndexOf('\n'), part.lastIndexOf(' '));
  return {text:part.slice(0, end > max / 2 ? end : max).trimEnd() + '…', cut:true};
}

// Opening a message returns all of it. This is the part you haven't read yet, or nothing if you already have it all.
export function restOf(brief, whole) {
  const more = whole.startsWith(brief) ? whole.slice(brief.length).trim() : whole;
  return more === brief.trim() ? '' : more;
}

// Readers are listed as "Marketing (Duet)". A message can be for either part of that.
const hasRead = p => p.readBy.some(label => label.toLowerCase().split(/\s*[()]\s*/).includes(p.to.toLowerCase()));
// One row per message. A name shows only when it tells you something new, the way chat apps do it.
export function rows(posts, topic, tasks) {
  const here = posts.filter(p => p.topic === topic), byId = new Map(posts.map(p => [p.id, p]));
  return here.map((p, i) => {
    const prev = here[i - 1], newDay = !prev || prev.day !== p.day, toYou = p.to === 'you' && p.from !== 'you';
    const task = p.task ? tasks.find(t => t.id === p.task) : null, waiting = Boolean(task && task.for === 'you' && ['open','stuck'].includes(task.status));
    const lit = toYou && (task ? waiting : i === here.length - 1 && !p.fyi);
    const spoke = here.slice(0, i).findLast(x => x.from !== p.from), parent = byId.get(p.replyTo);
    // A reply to something further up shows what it answers. A reply to the message just above doesn't need to.
    const quote = parent && parent !== prev && !(prev && prev.replyTo === p.replyTo && prev.from === p.from) && parent !== spoke ? parent : null;
    const obvious = Boolean(!lit && ((quote && quote.from === p.to) || (spoke && spoke.from === p.to && spoke.day === p.day)));
    const head = newDay || prev.from !== p.from || p.at - prev.at > 10 * 6e4 || Boolean(quote);
    const mention = p.to && p.to !== 'you' && p.text.includes('@' + p.to);
    return {post:p, day:newDay ? p.day : '', head, lit, waiting:lit && waiting, quote, tag:p.to && !obvious && !mention ? '@' + (p.to === 'you' ? 'You' : p.to) : '', tagYou:p.to === 'you',
      note:i === here.length - 1 && p.to && p.to !== 'you' && !hasRead(p) ? 'Not read yet.' : ''};
  });
}

const same = (a, b) => a.toLowerCase() === b.toLowerCase();
// Your team first, then anyone else who has posted here.
// Crosswalk names who is on a board only once it has a message. Until then we can't tell, so we don't say.
export function roster(team, people) {
  const seat = role => people.find(p => same(p.label, role.label)) ?? people.find(p => same(p.name, role.name));
  const mine = team.map(role => { const found = seat(role); return {name:role.name, tool:role.tool, label:role.label, number:found?.number ?? '', here:Boolean(found), when:found ? found.when : people.length ? 'Not on this board yet.' : ''}; });
  return [...mine, ...people.filter(p => p.spoke && !mine.some(m => same(m.name, p.name))).map(p => ({...p, here:true}))];
}
// Crosswalk says this role runs only when you're there. A role it hasn't seen yet isn't counted.
export const onlyOpened = seat => Boolean(seat?.here) && /^Reads it when/.test(seat.when);
export const named = (draft, crew) => [...crew].sort((a, b) => b.name.length - a.name.length).find(c => draft.toLowerCase().includes('@' + c.name.toLowerCase()));
// Who gets your message: everyone on the board, unless you name someone with @.
// If the last message asked you something, yours answers it, so whoever asked can tell.
export function recipient(draft, posts, topic, crew) {
  const last = posts.filter(p => p.topic === topic).at(-1), person = named(draft, crew) ?? null;
  const answers = last && last.from !== 'you' && last.to === 'you' && (!person || same(person.name, last.from)) ? last : null;
  return {person, replyTo:answers?.id ?? '', answers:answers?.from ?? ''};
}
// A message to everyone wakes only the first role it names, seen on the real Crosswalk on December 27, 2026.
// The server puts one that starts right away first. `team` is your part of the roster.
const quick = p => /^Starts/.test(p.when);
export function beforeEveryone(team, answers = '') {
  const first = team.find(quick), known = team.some(p => p.when);
  return ['Goes to everyone on your team' + (answers ? `, as a reply to ${answers}.` : '.'),
    first ? team.length > 1 ? `Only ${first.name} starts right away.` : `${first.name} starts right away.` : known && 'Nobody starts right away.',
    !answers && 'Use @ to pick one agent.'].filter(Boolean).join(' ');
}
export function afterEveryone(team, {told, missed, over}) {
  const sent = told.map(label => team.find(p => p.label === label)).filter(Boolean), first = sent.slice(0, 1).filter(quick), asleep = sent.slice(1).filter(quick);
  const later = sent.filter(p => /^Checks/.test(p.when)), opened = sent.filter(p => /^Reads it when/.test(p.when));
  const names = xs => list(xs.map(p => p.name)), called = labels => names(team.filter(p => labels.includes(p.label))), one = xs => xs.length === 1;
  return [!told.length ? 'Posted, but nobody on your team was told.' : missed.length + over.length ? `Sent to ${told.length} of ${told.length + missed.length + over.length} roles.` : 'Sent to everyone.',
    first.length && `${names(first)} starts right away.`,
    asleep.length && `This doesn’t wake ${names(asleep)}, so use @ if you need ${one(asleep) ? 'it' : 'them'} now.`,
    later.length && `${names(later)} ${one(later) ? 'reads it when it next checks' : 'read it when they next check'}.`,
    opened.length && `${names(opened)} ${one(opened) ? 'reads it when you open it' : 'read it when you open them'} and say “Check Crosswalk”.`,
    missed.length && `${called(missed)} ${one(missed) ? 'hasn’t' : 'haven’t'} joined Crosswalk yet.`,
    over.length && `A message can name up to 9, so ${called(over)} ${one(over) ? 'wasn’t' : 'weren’t'} told.`].filter(Boolean).join(' ');
}
export function suggestions(draft, crew, open) {
  const typed = /(?:^|\s)@([\p{L}\p{N} ]*)$/u.exec(draft);
  if (!typed) return {typed:null, people:open ? crew : []};
  const part = typed[1].toLowerCase();
  return {typed:typed[1], people:crew.filter(c => c.name.toLowerCase().startsWith(part) && c.name.toLowerCase() !== part)};
}
export function insert(draft, typed, name) {
  const start = typed === null ? draft && !/\s$/.test(draft) ? draft + ' ' : draft : draft.slice(0, draft.length - typed.length - 1);
  return `${start}@${name} `;
}

// Steps with the same job name belong together. If a step number comes up again, a new run of that job has started.
function runs(tasks) {
  const open = new Map(), all = [];
  for (const t of tasks.filter(t => t.step).sort((a, b) => a.created.localeCompare(b.created) || a.step - b.step)) {
    const key = t.steps + ' ' + t.job;
    if (!open.has(key) || open.get(key).some(x => x.step === t.step)) { open.set(key, []); all.push(open.get(key)); }
    open.get(key).push(t);
  }
  return all;
}
// An agent can mark its own task as stuck and never add one for you, even when it's you it waits for. Crosswalk doesn't say who could help,
// so every stuck agent task counts as yours to look at, unless an open task for you already names it, or it names that one.
const names = (text, id) => (text.match(/[A-Za-z0-9_-]+/g) ?? []).includes(id);
export const isHeld = (t, tasks) => t.status === 'stuck' && Boolean(t.for) && t.for !== 'you' && !tasks.some(x => x.for === 'you' && ['open','stuck'].includes(x.status) && (names(t.stuck, x.id) || names(x.details, t.id)));
// Tasks that wait on each other are one job. Its card shows the step it is on now.
export function jobs(tasks) {
  const byId = new Map(tasks.map(t => [t.id, t])), root = new Map();
  const find = id => { while (root.get(id) !== id) id = root.get(id); return id; };
  for (const t of tasks) root.set(t.id, t.id);
  for (const t of tasks) for (const before of t.after) if (byId.has(before)) root.set(find(t.id), find(before));
  for (const run of runs(tasks)) for (const t of run) root.set(find(t.id), find(run[0].id));
  const groups = new Map();
  for (const t of tasks) { const key = find(t.id); groups.set(key, [...(groups.get(key) ?? []), t]); }
  const depth = (t, seen = new Set()) => seen.has(t.id) ? 0 : (seen.add(t.id), Math.max(0, ...t.after.filter(id => byId.has(id)).map(id => 1 + depth(byId.get(id), seen))));
  const finished = t => t.status === 'done' || t.status === 'failed';
  return [...groups.values()].map(group => {
    const steps = [...group].sort((a, b) => a.step && b.step ? a.step - b.step : depth(a) - depth(b)), left = steps.filter(t => !finished(t));
    const now = left.find(t => t.for === 'you' && t.status !== 'waiting') ?? left.find(t => isHeld(t, tasks)) ?? left.find(t => t.status !== 'waiting') ?? left[0] ?? steps.at(-1);
    return {id:now.id, now, steps, lane:!left.length ? 'done' : now.for === 'you' && now.status !== 'waiting' || isHeld(now, tasks) ? 'you' : 'agents'};
  });
}
export const isChange = label => /\b(change|changes|revise|edit|rework)\b/i.test(label);
export function choices(job) {
  // A step that follows someone else's is a check of their work, so you can always send it back.
  const checks = job.steps.indexOf(job.now) > 0, own = job.now.options.length ? job.now.options : checks ? ['Approve'] : ['Mark done'];
  return checks && !own.some(isChange) && own.length < 4 ? [...own, 'Ask for changes'] : own;
}
// A task for you can be closed by an agent. That isn't your answer, so this names the agent. Otherwise it's empty.
export const closedFor = t => t.for === 'you' && ['done','failed'].includes(t.status) && t.closedBy && t.closedBy !== 'you' ? t.closedBy : '';
export function status(job, crew = []) {
  const {now} = job, other = closedFor(now), who = now.for || 'Anyone', ago = now.days === 0 ? 'today' : now.days === 1 ? 'yesterday' : now.days ? `${now.days} days ago` : '';
  if (other) return `Closed by ${other}${now.note && now.note.length <= 60 ? `: ${now.note}` : ''}`;
  if (now.status === 'failed') return `${who === 'you' ? 'You' : who} couldn’t finish this`;
  if (job.lane === 'done') return now.for === 'you' ? now.note && now.note.length <= 60 ? `You answered: ${now.note}` : 'You finished this' : `${who} finished this${ago ? ' ' + ago : ''}`;
  if (job.lane === 'you' && now.for !== 'you') return `${who} is stuck and may need you`;
  if (job.lane === 'you') { const before = job.steps[job.steps.indexOf(now) - 1]?.for || now.by; return before && before !== 'you' ? `${before} needs your answer` : 'Waiting for your answer'; }
  if (!now.for) return 'Nobody has picked this up yet';
  const seat = crew.find(c => c.name === who);
  if (now.status !== 'stuck' && /^Reads it when/.test(seat?.when ?? '')) return `${who} starts when you open ${seat.tool || who} and say “Check Crosswalk”`;
  return `With ${who}${now.days ? `, added ${ago}` : ''}`;
}
