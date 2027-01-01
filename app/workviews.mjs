// The dashboard's other two views. Working: what each role is on and what it last did. Done: what got finished, and who had a part in it.
// They only show, so nothing here writes to Crosswalk.
import { h, face, icon, linked, paint, standing } from './dom.mjs';
import { hours, short, work } from './work.mjs';

const some = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`, tone = s => ({'--ground':s.ground, '--ink':s.ink});
const WEEK = 7, MOST = 60;
const lower = day => /^(Today|Yesterday)$/.test(day) ? day.toLowerCase() : `on ${day}`;
const when = m => `${m.day} ${m.time}`;
const start = m => m.ago === 0 ? m.time : when(m).replace('Yesterday', 'yesterday');
const forPart = (part, title) => part && part.title !== title.replace(/\s*\?$/, '');   // Say what it was for, unless that’s the same thing.

export function workViews({changed, cover}) {
  let data = null, line = null, view = '', open = null, opener = '', only = '', older = false, whole = new Set(), stage, panel, outcomeOf;
  const who = id => line.seats.find(s => s.id === id) ?? data.guests[id];
  const shown = () => older ? data.outcomes : data.outcomes.filter(o => o.ago < WEEK);
  const mark = kind => h('i', {class:'w-mark on-' + kind, 'aria-hidden':'true'});

  function words() {
    if (view === 'working') {
      const roles = line.seats.filter(s => s.id !== 'you').map(s => data.roles[s.id]), n = state => roles.filter(r => r.state === state).length;
      const fresh = roles.flatMap(r => r.did).filter(a => a.kind === 'done' && a.ago < 2).length;
      return [h('h1', {}, `${n('open')} working, ${n('waiting')} waiting, ${n('stuck')} stuck, ${n('free')} free`),
        h('p', {}, `${some(fresh, 'task')} finished since yesterday. `, line.needYou ? [h('a', {href:'#/tasks'}, `${line.needYou} ${line.needYou === 1 ? 'needs' : 'need'} you`), '. '] : null, 'Press a row to read what that role did.')];
    }
    const all = shown(), span = older || !data.outcomes.length ? '' : ' in the last 7 days';
    if (only && who(only)) return [h('h1', {}, `${who(only).name} had a part in ${all.filter(o => o.crew.includes(only)).length} of ${all.length}`), h('p', {}, 'Press the name again to see everything.')];
    return [h('h1', {}, all.length ? `${some(all.length, 'thing')} done${span}` : `Nothing done${span || ' yet'}`),
      h('p', {}, all.length ? 'Each one shows who worked on it, in order. Press one to see what each of them did.' : 'When an agent finishes a task, what came out of it shows here.')];
  }

  /* Working: the line-up turned on its side, so each role has room for words */
  function nowCell(r) {
    const [t, ...more] = r.now;
    if (!t) return h('span.w-now.is-free', {}, h('b', {}, 'Nothing to do'));
    const stuck = more.filter(x => x.state === 'stuck').length;
    const about = [t.state === 'stuck' ? `Stuck. ${t.why}` : t.why, t.steps ? `step ${t.step} of ${t.steps}` : '', t.state === 'open' && t.since ? `since ${start(t.since)}` : '', more.length ? `${more.length} more${stuck ? `, ${stuck} stuck` : ''}` : ''].filter(Boolean).join(', ').replace(/([.!?]), /g, '$1 ');
    return h('span', {class:'w-now is-' + t.state}, mark('now'), h('span', {}, h('b', {}, t.title), h('span.w-sub', {}, about[0].toUpperCase() + about.slice(1))));
  }
  function working() {
    const day = hours(data.roles);
    const rows = line.seats.map(s => {
      const r = data.roles[s.id], last = r.did.find(a => a.kind === 'done'), part = last && outcomeOf.get(last.id);
      return h('button.w-row', {id:'row-' + s.id, 'data-seat':s.id, style:tone(s), onclick:e => read({role:s.id}, e.currentTarget)},
        h('span.stand', {}, standing(s)), h('span.w-who', {}, h('b', {}, s.name), h('span.w-sub', {}, s.tool || s.about)), nowCell(r),
        h('span.w-last', {}, last ? [h('span.w-lead', {}, 'Finished: '), h('b', {}, last.title), h('span.w-sub', {}, when(last), forPart(part, last.title) ? `, for ${part.title}` : '')] : h('b', {}, 'Nothing finished yet')),
        h('span.w-track', {'aria-hidden':'true'}, r.did.filter(a => a.kind !== 'closed' && (a.ago === 0 || a.ago === 1)).map(a => h('i', {class:'w-mark on-' + a.kind, style:{'--x':day.spot(a) + '%'}}))));
    });
    paint(stage, h('div.w-rows', {style:{'--rows':rows.length}}, h('div.w-top', {'aria-hidden':'true'}, h('span'), h('span', {}, 'Role'), h('span', {}, 'Now'), h('span', {}, 'Last finished'), h('span.w-days', {}, h('span', {}, 'Yesterday'), h('span', {}, 'Today'))),
      rows, h('div.w-key', {}, mark('done'), 'Finished a task', mark('said'), 'Wrote a message')));
  }

  /* Done: each finished thing, with the ones who made it standing together */
  function done() {
    const all = shown(), count = new Map();
    for (const id of all.flatMap(o => o.crew)) count.set(id, (count.get(id) ?? 0) + 1);
    if (only && !count.has(only)) only = '';
    const parts = [...count].sort((x, y) => (y[0] === 'you') - (x[0] === 'you') || y[1] - x[1]), days = [...new Set(all.map(o => o.day))], left = data.outcomes.length - all.length;
    paint(stage, h('div.w-results', {},
      parts.length ? h('div.w-parts', {role:'group', 'aria-labelledby':'took-part'}, h('h2#took-part', {}, 'Who took part'), h('div.w-names', {}, parts.map(([id, n]) => h('button', {id:'part-' + id, 'aria-pressed':only === id, style:tone(who(id)), onclick:() => { only = only === id ? '' : id; pick(); }}, face(who(id), 36), h('span.w-name', {}, who(id).name), h('span.w-n', {}, String(n)))))) : null,
      h('div.w-list', {}, days.map(day => h('section', {}, h('h2', {}, day), h('div.w-line', {}, all.filter(o => o.day === day).map(card)))),
        left ? h('button.w-older#older', {onclick:() => { older = true; draw(); }}, `Show ${some(left, 'older one')}`) : null)));
    pick(false);
  }
  function card(o) {
    const next = o.next.some(n => n.yours) ? 'Needs you next' : o.next.length ? `${some(o.next.length, 'follow-up')} to do` : '';
    return h('button.w-result', {id:'result-' + o.id, 'data-with':o.crew.join(' '), style:{'--people':o.crew.length}, onclick:e => read({done:o.id}, e.currentTarget)},
      h('span.w-crew', {}, o.crew.map(id => h('span.w-one', {'data-who':id, style:tone(who(id))}, h('span.stand', {}, standing(who(id))), h('span.w-name', {}, who(id).name)))),
      h('span.w-told', {}, h('b', {}, o.title), o.result ? h('span.w-res', {}, short(o.result)) : null, h('span.w-by', {}, [o.time, next].filter(Boolean).join('. '))));
  }
  function pick(say = true) {
    for (const n of stage.querySelectorAll('.w-result')) { n.classList.toggle('apart', Boolean(only) && !n.dataset.with.split(' ').includes(only)); for (const one of n.querySelectorAll('.w-one')) one.classList.toggle('w-dim', Boolean(only) && one.dataset.who !== only); }
    for (const n of stage.querySelectorAll('.w-parts button')) n.setAttribute('aria-pressed', String(n.id === 'part-' + only));
    if (say) changed();
  }

  /* The panel: one role's recent actions, or one finished thing */
  const say = (id, note) => { const cut = short(note, 220), all = whole.has(id) || cut === note.replace(/\s+/g, ' ').trim();
    return note ? h('p', {}, linked(all ? note : cut), all ? null : [' ', h('button.link', {id:'more-' + id, onclick:() => { whole.add(id); drawPanel(); }}, 'Read more')]) : null; };
  const topic = a => h('a', {href:`#/chat/${a.group}/${encodeURIComponent(a.topic)}`}, a.topic);
  function rolePanel(s) {
    const r = data.roles[s.id], did = r.did.slice(0, MOST), you = s.id === 'you';
    const act = a => { const part = outcomeOf.get(a.id);
      return h('div', {class:'w-step was-' + a.kind}, mark(a.kind), h('div', {}, h('b', {}, a.kind === 'failed' ? `Couldn’t finish: ${a.title}` : a.kind === 'closed' ? `Closed your task: ${a.title}` : a.title),
        a.kind === 'said' ? h('p', {}, `To ${a.to || 'everyone'} in `, topic(a)) : [you ? a.note ? h('p', {}, `Your answer: ${a.note}`) : null : say(a.id, a.note), forPart(part, a.title) ? h('p', {}, 'For ', h('button.link', {id:'for-' + a.id, onclick:() => jump(part)}, part.title)) : null]), h('time', {}, a.time)); };
    return {head:[face(s, 48), h('div.grow', {}, h('h2#work-name', {tabindex:-1}, s.label), h('p', {}, did.length ? `${r.did.length > MOST ? `Latest ${MOST} actions` : some(did.length, 'action')}, back to ${did.at(-1).ago < 2 ? did.at(-1).day.toLowerCase() : did.at(-1).day}` : 'No actions yet'))],
      body:[r.now.length ? [h('h3', {}, you ? 'Yours to do' : 'Now'), r.now.map(t => h('div', {class:'w-step w-live is-' + t.state}, mark('now'), h('div', {}, h('b', {}, t.title), h('p', {}, [t.state === 'stuck' ? `Stuck. ${t.why}` : t.why, t.job ? `Step ${t.step} of ${t.steps} of ${t.job}` : ''].filter(Boolean).join(t.state === 'stuck' ? ' ' : '. ') || (you ? 'Waiting for your answer' : t.since ? `Since ${start(t.since)}` : ''))))), you ? h('p.w-go', {}, h('a', {href:'#/tasks'}, 'Answer in Tasks')) : null] : null,
        [...new Set(did.map(a => a.day))].map(day => [h('h3', {}, day), did.filter(a => a.day === day).map(act)])]};
  }
  function donePanel(o) {
    return {head:[h('div.grow', {}, h('h2#work-name', {tabindex:-1}, o.title), h('p', {}, `Done ${lower(o.day)} at ${o.time}`))],
      body:[o.result || o.links.length ? h('div.w-outcome', {}, o.result ? h('p', {}, linked(whole.has(o.id) ? o.result : short(o.result, 420)), whole.has(o.id) || short(o.result, 420) === o.result.replace(/\s+/g, ' ').trim() ? null : [' ', h('button.link', {id:'more-' + o.id, onclick:() => { whole.add(o.id); drawPanel(); }}, 'Read more')]) : null,
        o.links.map(url => h('a', {href:url, target:'_blank', rel:'noreferrer noopener'}, url.replace(/^https?:\/\/(www\.)?/, '')))) : null,
        o.next.length ? [h('h3', {}, 'Still to do'), o.next.map(n => h('div.w-step', {}, h('div', {}, h('b', {}, n.title), n.yours ? h('p', {}, h('a', {href:'#/tasks/' + o.group}, 'Needs your answer')) : null)))] : null,
        h('h3', {}, 'Who did what'), o.steps.map(x => h('div.w-step.w-person', {}, face(who(x.who), 44), h('div', {}, h('b', {}, who(x.who).name), h('p', {}, x.closed ? `Closed your task: ${x.title}` : x.title), x.who === 'you' ? x.note ? h('p.w-note', {}, `Your answer: ${x.note}`) : null : x.note && x.note !== o.result ? h('div.w-note', {}, say('step-' + x.id, x.note)) : null), h('time', {}, x.day === o.day ? x.time : [x.day, h('br'), x.time])))]};
  }
  function drawPanel(fresh = false) {
    const o = open?.done && data.outcomes.find(x => x.id === open.done), s = open?.role && who(open.role), parts = o ? donePanel(o) : s ? rolePanel(s) : null;
    if (!parts) open = null;
    panel.hidden = !parts; panel.parentNode.classList.toggle('reading', Boolean(parts));
    for (const n of stage.querySelectorAll('.w-row, .w-result')) n.classList.toggle('w-chosen', Boolean(parts) && n.id === opener);
    if (!parts) { panel.replaceChildren(); return cover(panel, '.w-result, .w-parts button'); }
    paint(panel, h('header', {}, parts.head, h('button.shut#work-close', {'aria-label':'Close', onclick:() => shut()}, icon('close', 22))), h('div.talk', {'data-keep':'work', tabindex:0, role:'region', 'aria-labelledby':'work-name', style:s ? tone(s) : {}}, parts.body));
    panel.classList.toggle('fresh', fresh);
    if (fresh) panel.querySelector('.talk').scrollTop = 0;
    cover(panel, '.w-result, .w-parts button');
  }
  function read(what, node) {
    if (open && open.role === what.role && open.done === what.done) return shut();
    const fresh = !open;
    open = what; opener = node.id;
    // It opens on the side away from what you pressed, so you still see it.
    const r = node.getBoundingClientRect();
    panel.classList.toggle('left', Boolean(what.done) && r.left + r.width / 2 > innerWidth / 2);
    drawPanel(true); panel.classList.toggle('fresh', fresh);
    panel.querySelector('h2').focus({preventScroll:true});
  }
  function shut(back = true) { const node = document.getElementById(opener); open = null; drawPanel(); if (back) node?.focus({preventScroll:true}); }
  function jump(o) {
    shut(false); only = ''; if (o.ago >= WEEK) older = true;
    addEventListener('hashchange', () => { const node = document.getElementById('result-' + o.id); if (node) { node.scrollIntoView({block:'center'}); read({done:o.id}, node); } }, {once:true});
    location.hash = '#/dashboard/done';
  }

  const draw = () => { if (!data || stage.hidden) return; ({working, done})[view]?.(); drawPanel(); changed(); };
  return {
    words, draw,
    // New boxes each time the dashboard opens.
    make() { stage = h('div.stage', {hidden:true}); panel = h('section.peek.w-panel', {hidden:true, role:'dialog', 'aria-labelledby':'work-name'}); data = null; view = ''; open = null; only = ''; older = false; whole = new Set(); return [stage, panel]; },
    show(next) { if (open) shut(false); if (next !== 'done') only = ''; view = next; stage.hidden = !['working','done'].includes(view); if (stage.hidden) stage.replaceChildren(); else draw(); },
    feed(now, boards) { line = now; data = work(now, boards); outcomeOf = new Map(data.outcomes.flatMap(o => o.steps.map(s => [s.id, o]))); return data; },
    escape() { if (open) shut(); else if (only) { only = ''; pick(); } }
  };
}
