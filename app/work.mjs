// What each role is doing, what it did, and what got finished, worked out from the tasks and messages on your boards.
// Unlike lineup(), this passes on task titles, notes and messages, so it's only for the dashboard's Working and Done views.
// No screens here, so the tests can check the rules.
import { ROLL_CALL } from './check.mjs';
import { faceFor } from './catalog.mjs';
import { finder } from './lineup.mjs';
import { isRuleTask } from './rules.mjs';
import { closedFor, jobs } from './talk.mjs';

const DAY = 864e5, midnight = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
// The day and time of a moment, said the way messages say theirs. `ago` counts days back.
export function moment(at, clock = new Date()) {
  const d = new Date(at), ago = Math.round((midnight(clock) - midnight(d)) / DAY);
  return {at, ago, day:ago === 0 ? 'Today' : ago === 1 ? 'Yesterday' : `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`,
    time:`${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${d.getHours() < 12 ? 'am' : 'pm'}`};
}
const ms = text => Date.parse(text) || 0;
const ended = t => ms(t.doneAt) || ms(t.updated) || ms(t.created);

// Agents end a note with “Proof: ” and links, and some start it with the message that has the details. This is what's left to read.
const PROOF = /\n\s*Proof:\s*([\s\S]*)$/i, LINK = /https?:\/\/[^\s<>"“”]+[^\s<>"“”.,;:!?)\]’']/g;
export const said = note => { const text = note.replace(PROOF, '').replace(/^post [a-z0-9]+[.:]\s+/i, '').trim(); return text && text[0].toUpperCase() + text.slice(1); };
export function short(text, max = 190) {
  const one = text.replace(/\s+/g, ' ').trim();
  if (one.length <= max) return one;
  const part = one.slice(0, max + 1), stop = Math.max(...['. ', '! ', '? '].map(x => part.lastIndexOf(x)));
  return stop > max / 3 ? part.slice(0, stop + 1) : part.slice(0, Math.max(part.lastIndexOf(' '), max / 2)).replace(/[\s,;:]+$/, '') + '…';
}
export const links = note => [...new Set((PROOF.exec(note)?.[1].match(LINK) ?? []).concat(note.replace(PROOF, '').match(LINK) ?? []))];

// Which task a task came from. Crosswalk doesn't say, but agents write the earlier task's id in the details (“Picked by the person on task #…”),
// and one that hands its work over for review names the new task in its note. Only the first earlier task counts, so a passing mention joins nothing.
export function origins(tasks) {
  const byId = new Map(tasks.map(t => [t.id, t])), from = new Map(), ids = text => (text.match(/[A-Za-z0-9_-]+/g) ?? []).filter(x => byId.has(x));
  const older = (a, b) => ms(a.created) < ms(b.created);
  for (const t of tasks) { const id = ids(t.details).find(x => x !== t.id && older(byId.get(x), t)); if (id) from.set(t.id, id); }
  for (const t of tasks) for (const [, rest] of t.note.matchAll(/\breview\b([^.\n]*)/gi)) for (const id of ids(rest)) if (!from.has(id) && older(t, byId.get(id))) from.set(id, t.id);
  return from;
}

export function work({seats}, boards, clock = new Date()) {
  const roles = Object.fromEntries(seats.map(s => [s.id, {now:[], did:[]}])), outcomes = [], guests = {};
  for (const [g, b] of Object.entries(boards)) {
    if (!b) continue;
    const find = finder(seats, g), tasks = b.tasks.filter(t => !isRuleTask(t)), all = jobs(tasks), jobOf = new Map(all.flatMap(j => j.steps.map(t => [t.id, j])));
    // Whoever checked it off did it, also when it was for you. If that was openstaff or an agent that isn't on your team, it's whoever it was for.
    const doer = t => t.for === 'you' ? closedFor(t) ? find(closedFor(t), t.doneBy)?.id ?? '' : 'you' : (find('', t.doneBy) ?? find(t.for, t.forLabel))?.id ?? '';
    const name = id => id === 'you' ? 'you' : seats.find(s => s.id === id)?.name;
    for (const t of tasks) {
      const job = jobOf.get(t.id), at = job.steps.indexOf(t), before = job.steps.slice(0, at).filter(x => x.status === 'done');
      if (t.status === 'done' || t.status === 'failed') {
        const id = doer(t);
        if (id) roles[id].did.push({kind:closedFor(t) ? 'closed' : t.status, id:t.id, group:g, title:t.title, note:said(t.note), ...moment(ended(t), clock)});
        continue;
      }
      const s = find(t.for, t.forLabel);
      if (!s) continue;
      // A step starts when the one before it ends. Some roles only start when you open them.
      const opened = Math.max(ms(t.created), ...before.map(ended)), asleep = t.status === 'open' && /^Reads it when/.test(s.when), next = job.now === t ? '' : find(job.now.for, job.now.forLabel);
      roles[s.id].now.push({id:t.id, group:g, title:t.title, state:asleep ? 'waiting' : t.status, step:t.step, steps:t.steps, job:t.job, since:opened ? moment(opened, clock) : null,
        why:t.status === 'stuck' ? t.stuck : t.status === 'waiting' ? next ? `Waiting for ${name(next.id)}` : 'Waiting for an earlier step' : asleep ? `Starts when you open ${s.tool || s.name}` : ''});
    }
    for (const p of b.posts) {
      const s = find(p.from, p.tool ? `${p.from} (${p.tool})` : '');
      if (s && p.at) roles[s.id].did.push({kind:'said', id:p.id, group:g, topic:p.topic, title:short(p.text), to:p.to === 'you' ? 'you' : p.to, ...moment(p.at, clock)});
    }
    outcomes.push(...finished(g, tasks, all, find, doer));
  }
  const rank = ['open','stuck','waiting'];
  for (const r of Object.values(roles)) { r.now.sort((x, y) => rank.indexOf(x.state) - rank.indexOf(y.state)); r.did.sort((x, y) => y.at - x.at); r.state = r.now[0]?.state ?? 'free'; }
  return {roles, guests, outcomes:outcomes.sort((x, y) => y.at - x.at)};

  // An outcome is a job with nothing left to do, together with the finished jobs that came from it.
  function finished(g, tasks, all, find, doer) {
    const whole = all.filter(j => j.lane === 'done' && j.steps.at(-1).status === 'done'), from = origins(tasks), up = new Map(whole.flatMap(j => j.steps.map(t => [t.id, j.steps[0].id])));
    const top = id => { while (up.get(id) !== id) id = up.get(id); return id; };
    for (const [id, before] of from) if (up.has(id) && up.has(before)) up.set(top(id), top(before));
    const made = new Map();
    for (const t of whole.flatMap(j => j.steps)) { const key = top(t.id); made.set(key, [...(made.get(key) ?? []), t]); }
    const left = all.filter(j => j.lane !== 'done');
    return [...made].flatMap(([key, group]) => {
      const steps = group.filter(t => t.status === 'done').sort((x, y) => ended(x) - ended(y) || x.step - y.step), agents = steps.filter(t => t.for !== 'you'), first = [...group].sort((x, y) => ms(x.created) - ms(y.created))[0];
      // Only things an agent on your team finished. A roll call is about the setup, not the work.
      if (!agents.some(doer) || group.every(t => t.title === ROLL_CALL)) return [];
      const told = agents.findLast(t => doer(t) && said(t.note)), end = steps.at(-1), next = left.filter(j => j.steps.some(t => top2(from.get(t.id)) === key));
      const by = t => { const id = doer(t), who = closedFor(t) || t.for || t.doneBy; if (id || !who) return id; const guest = 'guest-' + who.toLowerCase().replace(/[^a-z0-9]+/g, '-'); guests[guest] ??= {...faceFor(who), id:guest, name:who}; return guest; };
      const list = steps.map(t => ({id:t.id, who:by(t), closed:Boolean(closedFor(t)), title:t.title, note:said(t.note), ...moment(ended(t), clock)})).filter(s => s.who);
      return [{id:key, group:g, title:(group.find(t => t.job)?.job || first.title).replace(/\s*\?$/, ''), result:told ? said(told.note) : '', links:[...new Set([...agents].reverse().flatMap(t => links(t.note)))].slice(0, 4),
        steps:list, crew:[...new Set(list.map(s => s.who))], next:next.map(j => ({title:j.now.title, yours:j.lane === 'you'})), ...moment(ended(end), clock)}];
    });
    function top2(id) { return up.has(id) ? top(id) : ''; }
  }
}
// The part of the day your team was busy, yesterday or today, in hours. It's the same for both days, so they can be compared.
export function hours(roles, clock = new Date()) {
  const seen = Object.values(roles).flatMap(r => r.did).filter(a => a.ago === 0 || a.ago === 1).map(a => hourOf(a.at)).concat(hourOf(clock.getTime()));
  const from = Math.floor(Math.min(...seen)), to = Math.min(24, Math.floor(Math.max(...seen)) + 1);
  return {from, to, spot:a => ((a.ago ? 0 : 1) + (hourOf(a.at) - from) / (to - from)) * 50};
}
const hourOf = at => { const d = new Date(at); return d.getHours() + d.getMinutes() / 60; };
