// What the dashboard shows, worked out from your setup and what's on your boards.
// lineup() passes on names, missions, times and counts, and never a message, a task or a topic, so the page is safe to show someone.
// Only exchange() hands out messages, and only for the one arch you press.
// No screens here, so the tests can check the numbers.
import { plan } from './plan.mjs';
import { jobOf } from './jobs.mjs';
import { isRuleTask } from './rules.mjs';
import { YOU } from './catalog.mjs';
import { jobs, roster } from './talk.mjs';

const same = (a, b) => a.toLowerCase() === b.toLowerCase();
// Whose name that is on one team's board. Crosswalk gives it as “Marketing” and as “Marketing (Duet)”.
export const finder = (seats, g) => (name, label) => name === 'you' ? seats.find(s => s.id === 'you') : seats.find(s => s.group === g && label && same(s.label, label)) ?? seats.find(s => s.group === g && name && same(s.name, name));
const none = () => ({open:0, waiting:0, stuck:0, failed:0, done:0});

// `boards` holds what was read for each team: {Work, Personal}. A board that couldn't be read is left out.
export function lineup(team, boards) {
  const p = plan(team), groups = p.groups.filter(g => team.boards[g]);
  // Roles on the same agent stand together. You stand between your two teams, because you're on both.
  const side = g => { const crew = p.team(g), people = roster(crew, boards[g]?.people ?? []); return p.crew.flatMap(agent => crew.filter(r => p.match[r.id] === agent.id).map(r => ({
    id:r.id, name:r.name, label:r.label, tool:r.tool, agent:agent.id, group:g, about:r.own ? '' : r.about, mission:jobOf(team, r).mission, ground:r.ground, ink:r.ink, fur:r.fur, face:r.face, look:r.look,
    when:people.find(x => x.label === r.label)?.when ?? '', tasks:none(), sent:0}))); };
  const you = {id:'you', name:'You', label:'You', tool:'', agent:'', group:'', about:'Decides what goes out', mission:'', ground:YOU.ground, ink:YOU.ink, fur:YOU.fur, face:YOU.face, look:YOU.look, when:'', tasks:none(), sent:0};
  const [first, ...rest] = groups, seats = [...(first ? side(first) : []), you, ...rest.flatMap(side)];

  const pairs = new Map(), beats = [], ends = [];
  let messages = 0, needYou = 0, todo = 0, done = 0;
  for (const g of groups) {
    const b = boards[g];
    if (!b) continue;
    const find = finder(seats, g);
    const byId = new Map(b.posts.map(post => [post.id, post]));
    for (const post of b.posts) {
      const from = find(post.from, post.tool ? `${post.from} (${post.tool})` : '');
      if (!from) continue;   // An agent that isn't on your team.
      messages++; from.sent++;
      // A reply that names nobody is still for whoever wrote the message above it.
      const above = post.to ? null : byId.get(post.replyTo), to = post.to ? find(post.to, post.toLabel) : above && find(above.from, above.tool ? `${above.from} (${above.tool})` : '');
      const other = to && to !== from ? to : null;
      if (other) {
        const [a, z] = [from, other].sort((x, y) => seats.indexOf(x) - seats.indexOf(y)), key = a.id + ' ' + z.id;
        if (!pairs.has(key)) pairs.set(key, {key, a:a.id, b:z.id, count:0});
        pairs.get(key).count++;
      }
      if (post.at) ends.push(post);
      // `all` is a message to the whole board. One to an agent that isn't on your team is neither.
      if (other || !post.to) beats.push({id:g + ' ' + post.id, at:post.at, day:post.day, time:post.time, from:from.id, to:other?.id ?? '', all:!other, group:g});
    }
    const tasks = b.tasks.filter(t => !isRuleTask(t));   // Team rules has its own page.
    needYou += jobs(tasks).filter(j => j.lane === 'you').length;
    for (const t of tasks) {
      const seat = find(t.for, t.forLabel);
      if (seat) seat.tasks[t.status]++;
      if (t.status === 'done') done++; else if (t.status !== 'failed' && t.for !== 'you') todo++;
    }
  }
  beats.sort((x, y) => x.at - y.at);
  const span = (list, key) => list.reduce((out, s, i) => { const last = out.at(-1); if (last && last.id === s[key] && last.group === s.group && last.to === i) last.to++; else if (s[key]) out.push({id:s[key], group:s.group, from:i, to:i + 1}); return out; }, []);
  return {seats, pairs:[...pairs.values()], beats, agents:span(seats, 'agent').map(x => ({...x, ...pickAgent(p.crew.find(a => a.id === x.id))})), groups:span(seats, 'group'),
    messages, needYou, todo, done, roles:seats.length - 1, crew:new Set(seats.map(s => s.agent).filter(Boolean)).size, since:ends.sort((x, y) => x.at - y.at)[0]?.day ?? ''};
}
const pickAgent = ({name, mark, color}) => ({name, mark, color});

// The messages behind one arch, oldest first: the same ones its count and the replay go by.
export const inPair = (pair, beat) => [beat.from, beat.to].includes(pair.a) && [beat.from, beat.to].includes(pair.b);
export function exchange({beats}, boards, pair) {
  const said = beats.filter(b => inPair(pair, b)).map(b => ({...boards[b.group].posts.find(p => b.id === `${b.group} ${p.id}`), sender:b.from, group:b.group}));
  // A reply to something that isn't here, such as a message to everyone, brings along what it answers.
  return said.map(p => ({...p, answers:p.replyTo && !said.some(x => x.id === p.replyTo) ? boards[p.group].posts.find(x => x.id === p.replyTo) ?? null : null}));
}

// Where each arch stands. `spots` are the seats along the line: {id, mid, size}. `depth` is how far an arch may reach.
// An arch is as thick as the pair's share of messages. At each seat they stand side by side, ordered so that they don't cross there.
export function arches(pairs, spots, depth, most = 26) {
  const at = new Map(spots.map((s, i) => [s.id, {...s, i, list:[]}]));
  for (const pair of pairs) { at.get(pair.a).list.push(pair); at.get(pair.b).list.push(pair); }
  const LEAST = 3, room = s => s.size * .82, gap = s => Math.min(4, room(s) * .3 / s.list.length);
  const scale = Math.min(most / Math.max(1, ...pairs.map(p => p.count)), ...[...at.values()].filter(s => s.list.length).map(s => (room(s) - gap(s) * (s.list.length - 1)) / s.list.reduce((n, p) => n + p.count, 0)));
  const wide = pair => Math.max(LEAST, pair.count * scale), foot = new Map(pairs.map(p => [p.key, {}]));
  for (const s of at.values()) {
    const other = pair => at.get(pair.a === s.id ? pair.b : pair.a).i, before = s.list.filter(p => other(p) < s.i).sort((x, y) => other(y) - other(x)), after = s.list.filter(p => other(p) > s.i).sort((x, y) => other(y) - other(x));
    const row = [...before, ...after], total = row.reduce((n, p) => n + wide(p), 0) + gap(s) * Math.max(0, row.length - 1);
    let x = s.mid - total / 2;
    for (const pair of row) { foot.get(pair.key)[s.id] = x + wide(pair) / 2; x += wide(pair) + gap(s); }
  }
  const all = pairs.map(pair => ({...pair, from:foot.get(pair.key)[pair.a], to:foot.get(pair.key)[pair.b], width:wide(pair)})), longest = Math.max(1, ...all.map(x => x.to - x.from));
  // The longest go at the back, so the short ones stay in view.
  return all.map(x => ({...x, reach:Math.max(18, (depth - x.width / 2) * ((x.to - x.from) / longest) ** .8)})).sort((x, y) => (y.to - y.from) - (x.to - x.from));
}
// The arch nearest to a point, or none if they're all further off than `slack`. `along` runs with the line of seats, `up` away from it.
// Inside two arches at once, the one drawn on top wins.
export function closest(all, along, up, slack) {
  let best = null, least = slack;
  for (const x of all) {
    const r = (x.to - x.from) / 2, spot = i => [x.from + r - r * Math.cos(Math.PI * i / 48), x.reach * Math.sin(Math.PI * i / 48)];
    let off = Infinity;
    for (let i = 0; i < 48; i++) {
      const [ax, ay] = spot(i), [bx, by] = spot(i + 1), dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((along - ax) * dx + (up - ay) * dy) / (dx * dx + dy * dy)));
      off = Math.min(off, Math.hypot(along - ax - t * dx, up - ay - t * dy));
    }
    off = Math.max(0, off - x.width / 2);
    if (off <= least) { best = x; least = off; }
  }
  return best;
}
