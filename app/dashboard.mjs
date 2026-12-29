// The dashboard: your whole team in one picture. It only shows, so nothing here writes to Crosswalk.
import { h, svg, icon, paint, api } from './dom.mjs';
import { lineup, arches } from './lineup.mjs';
import { plan, list } from './plan.mjs';

const EVERY = 20000, STEP = 900, REST = 3500, LATEST = 60, NARROWEST = 90;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const some = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const sinceText = day => !day ? '' : day === 'Today' ? ' today' : day === 'Yesterday' ? ' since yesterday' : ` since ${day}`;

export function dashboardScreen(root, app) {
  const boards = {}, errors = {};
  let page = null, now = null, print = '', way = 'wide', drawn = [], over = '', held = '', paused = calm.matches, at = 0, arrived = true;
  let poll = 0, beat = 0, box, sky, strip, words, player, readout, watcher;

  const groups = () => plan(app.team).groups.filter(g => app.team.boards[g]);
  const seat = id => now.seats.find(s => s.id === id);
  const lit = () => over || held;
  const nameOf = id => id === 'you' ? 'you' : seat(id).name;

  async function refresh() {
    clearTimeout(poll);
    const mine = page;
    if (!document.hidden) {
      await Promise.all(groups().map(async g => { try { boards[g] = await api('board?name=' + encodeURIComponent(app.team.boards[g])); errors[g] = ''; } catch (error) { errors[g] = error.message; } }));
      if (!page || page !== mine) return;
      const fresh = lineup(app.team, boards), next = JSON.stringify([fresh, errors]);
      if (next !== print) {
        const known = now && new Set(now.beats.map(b => b.id)), news = known ? fresh.beats.findIndex(b => !known.has(b.id)) : -1;
        print = next; now = fresh; draw();
        at = news >= 0 ? news : known ? Math.min(at, now.beats.length) : start();   // A message that just came in plays right away.
        run();
      }
    }
    poll = setTimeout(refresh, EVERY);
  }
  const start = () => Math.max(0, now.beats.length - LATEST);

  // The words at the top: the whole team, or the role you point at.
  function partners(s) {
    return now.pairs.filter(p => p.a === s.id || p.b === s.id).sort((x, y) => y.count - x.count).map(p => ({count:p.count, name:nameOf(p.a === s.id ? p.b : p.a)}));
  }
  function about(s) {
    const with_ = partners(s), top = with_.slice(0, 3), left = with_.length - top.length;
    return [s.id === 'you' ? 'You decide what goes out. Your agents bring it to you.' : s.mission,
      !with_.length ? 'No messages with a teammate yet.' : `Messages: ${list([...top.map(x => `${x.count} with ${x.name}`), ...(left ? [`${with_.slice(3).reduce((n, x) => n + x.count, 0)} with ${left === 1 ? 'one other' : left + ' others'}`] : [])])}.`,
      s.when];
  }
  function drawWords() {
    const s = lit() && way === 'wide' ? seat(lit()) : null, bad = [...new Set(Object.values(errors).filter(Boolean))];
    if (s) { const [mission, talk, when] = about(s); return paint(words, h('h1', {}, s.label), h('p', {}, mission), h('p', {}, [talk, when].filter(Boolean).join(' '))); }
    paint(words, h('h1', {}, `${some(now.roles, 'role')}, ${some(now.crew, 'agent')} and you`),
      h('p', {}, now.messages ? `${some(now.messages, 'message')}${sinceText(now.since)}. ` : bad.length ? '' : 'No messages yet. When your team starts talking, you’ll see it here. ',
        now.todo + now.done + now.needYou ? `${some(now.todo, 'task')} to do, ${now.done} done.` : '', now.needYou ? [' ', h('a', {href:'#/tasks'}, `${now.needYou} ${now.needYou === 1 ? 'needs' : 'need'} you`), '.'] : null),
      bad.map(error => h('p.trouble', {role:'alert'}, (groups().some(g => boards[g]) ? 'This may be out of date. ' : '') + error, ' ', h('button', {onclick:() => { print = ''; refresh(); }}, 'Try again'))));
  }
  function drawPlayer() {
    player.hidden = !now.beats.length || calm.matches;
    paint(player.firstChild, h('button#play', {onclick:() => { paused = !paused; drawPlayer(); run(); }}, icon(paused ? 'play' : 'pause', 18), paused ? 'Replay messages' : 'Pause'));
    if (paused) readout.replaceChildren();
  }

  function tally(s) {
    const {open, waiting, stuck, failed, done} = s.tasks, you = s.id === 'you', left = you ? open + stuck : open + waiting + stuck;
    const squares = [['stuck', stuck], ['open', open], ['next', waiting], ['done', done]].flatMap(([kind, n]) => Array(n).fill(kind)), shown = squares.slice(0, 40);
    return h('span.tally', {}, h('span.squares', {'aria-hidden':'true'}, shown.map(kind => h('i', {class:'is-' + kind}))),
      h('span', {}, !squares.length && !failed ? 'No tasks yet' : [you ? `${left} for you` : `${left} to do`, you && waiting ? `${waiting} later` : '', stuck ? `${stuck} stuck` : '', failed ? `${failed} failed` : '', done ? `${done} done` : ''].filter(Boolean).join(', ')));
  }
  function card(s, i) {
    const bust = svg('svg', {viewBox:'4 8 56 56', 'aria-hidden':'true'}, svg('g', {class:'bust'}, svg('path', {d:'M8 64q2-17 24-17t24 17v14H8Z', fill:s.ink}),
      svg('path', {d:s.face, fill:'#f9f3e1', stroke:s.ink, 'stroke-width':2}), svg('path', {d:s.look, fill:'none', stroke:s.ink, 'stroke-width':2.6, 'stroke-linecap':'round'})));
    return h(`button.who-card#at-${s.id}`, {'data-seat':s.id, 'aria-pressed':held === s.id, style:{'--ground':s.ground, '--ink':s.ink, '--at':i},
      onclick:() => { held = held === s.id ? '' : s.id; over = ''; point(); }, onpointerenter:e => { if (e.pointerType === 'mouse') { over = s.id; point(); } }, onpointerleave:() => { over = ''; point(); }, onfocus:e => { if (e.target.matches(':focus-visible')) { over = s.id; point(); } }, onblur:() => { over = ''; point(); }},
      h('span.stand', {}, bust), h('span.plate', {}, h('b', {}, s.name), s.tool ? h('span.runs', {}, s.tool) : null, s.about ? h('span.does', {}, s.about) : null, tally(s), h('span.more', {}, about(s).filter(Boolean).map(text => h('span', {}, text)))));
  }
  function draw() {
    const {seats} = now;
    paint(strip, seats.map(card), now.agents.map(a => h('div.runner', {style:{'--from':a.from + 1, '--to':a.to + 1, '--tone':a.color}}, h('span.badge', {'aria-hidden':'true'}, a.mark), h('span.runner-name', {}, a.name))),
      now.groups.map(g => h('div.side', {style:{'--from':g.from + 1, '--to':g.to + 1}}, g.id)),
      h('ul.hidden', {}, now.pairs.map(p => h('li', {}, `${seat(p.a).name} and ${nameOf(p.b)}: ${some(p.count, 'message')}`))));
    strip.style.setProperty('--seats', seats.length);
    drawWords(); drawPlayer(); measure(true);
  }

  // The arches are drawn from where the cards really are, so they fit any screen.
  function measure(force = false) {
    if (!page || !now) return;
    const width = page.clientWidth, next = width >= Math.max(820, now.seats.length * NARROWEST) ? 'wide' : 'tall';
    if (next !== way || !page.dataset.way) { way = next; page.dataset.way = way; drawWords(); }
    // A wide screen says these at the top or in the row below, so there they're only for screen readers.
    for (const node of strip.querySelectorAll('.runs, .more')) node.classList.toggle('hidden', way === 'wide');
    const area = sky.getBoundingClientRect(), wide = way === 'wide', size = `${way} ${Math.round(area.width)} ${Math.round(area.height)}`;
    if (!force && size === box) return;
    box = size;
    const spots = [...strip.querySelectorAll('.who-card')].map(node => { const r = node.getBoundingClientRect(); return {id:node.dataset.seat, mid:wide ? r.left + r.width / 2 - area.left : r.top + r.height / 2 - area.top, size:wide ? r.width : Math.min(r.height, 130)}; });
    drawn = arches(now.pairs, spots, area[wide ? 'height' : 'width'] - (wide ? 14 : 20), wide ? 30 : 16);
    const line = a => { const r = (a.to - a.from) / 2, y = area.height;
      return wide ? `M${a.from} ${y + 2}V${y}A${r} ${a.reach} 0 0 1 ${a.to} ${y}V${y + 2}` : `M-2 ${a.from}H0A${a.reach} ${r} 0 0 1 0 ${a.to}H-2`; };
    const tones = svg('defs', {}, ...drawn.map((a, i) => svg('linearGradient', {id:'tone-' + i, gradientUnits:'userSpaceOnUse', x1:wide ? a.from : 0, x2:wide ? a.to : 0, y1:wide ? 0 : a.from, y2:wide ? 0 : a.to},
      svg('stop', {offset:.12, 'stop-color':seat(a.a).ground}), svg('stop', {offset:.88, 'stop-color':seat(a.b).ground}))));
    const pic = svg('svg', {width:area.width, height:area.height, 'aria-hidden':'true'}, tones, ...drawn.map((a, i) => {
      const d = line(a), mid = (a.from + a.to) / 2;
      a.node = svg('g', {class:'arch'}, svg('path', {class:'edge', d, 'stroke-width':a.width + 5}), svg('path', {class:'band', d, pathLength:1, 'stroke-width':a.width, stroke:`url(#tone-${i})`}));
      a.node.style.setProperty('--turn', i);
      a.d = d;
      const x = wide ? mid : a.reach, y = wide ? area.height - a.reach : mid;
      a.tag = svg('g', {class:'much', transform:`translate(${x} ${y})`}, svg('rect', {x:-17, y:-13, width:34, height:26, rx:13}), svg('text', {y:5, 'text-anchor':'middle'}, String(a.count)));
      return a.node;
    }), svg('g', {class:'mail'}), ...drawn.map(a => a.tag));
    pic.classList.toggle('rise', arrived && !calm.matches);
    if (drawn.length) arrived = false;
    sky.replaceChildren(pic);
    point();
  }
  function point() {
    if (!now || !page) return;
    const id = lit(), mine = a => a.a === id || a.b === id;
    page.classList.toggle('pointing', Boolean(id));
    for (const a of drawn) { a.node.classList.toggle('on', mine(a)); a.tag.classList.toggle('on', mine(a)); }
    for (const node of strip.querySelectorAll('.who-card')) {
      node.setAttribute('aria-pressed', String(held === node.dataset.seat));
      node.classList.toggle('apart', Boolean(id) && node.dataset.seat !== id && !drawn.some(a => mine(a) && (a.a === node.dataset.seat || a.b === node.dataset.seat)));
    }
    drawWords();
  }

  // The replay: messages your team really sent, in the order they were sent. Nothing moves that didn't happen.
  const bust = id => strip.querySelector(`#at-${CSS.escape(id)} .bust`);
  const nod = (id, by, delay = 0) => bust(id)?.animate([{transform:'none'}, {transform:`translateY(${by}px)`}, {transform:'none'}], {duration:460, delay, easing:'cubic-bezier(.2,.8,.2,1)'});
  function send(b) {
    readout.replaceChildren(h('b', {}, `${b.day} ${b.time}`.trim()), h('span', {}, `${seat(b.from).name} to ${b.all ? 'everyone' : nameOf(b.to)}`));
    nod(b.from, -6);
    if (b.all) return now.seats.filter(s => s.group === b.group && s.id !== b.from).forEach((s, i) => nod(s.id, 3, 180 + i * 50));
    const a = drawn.find(x => [x.a, x.b].includes(b.from) && [x.a, x.b].includes(b.to));
    if (!a || lit() && ![b.from, b.to].includes(lit())) return;
    const path = svg('path', {d:a.d, 'stroke-width':Math.max(7, a.width)});
    sky.querySelector('.mail').append(path);
    const long = path.getTotalLength(), part = Math.min(46, long * .3), ends = [{strokeDashoffset:part}, {strokeDashoffset:-long}];
    path.setAttribute('stroke-dasharray', `${part} ${long + part}`);
    const trip = path.animate(b.from === a.a ? ends : ends.reverse(), {duration:700 + Math.min(700, long * .7), easing:'cubic-bezier(.45,.05,.3,1)', fill:'both'});
    trip.finished.then(() => { path.remove(); if (page) nod(b.to, 3); }, () => path.remove());
  }
  function run() {
    clearTimeout(beat);
    if (!page || !now?.beats.length || paused || calm.matches) return;
    beat = setTimeout(() => {
      if (!page || document.hidden) return;   // Coming back to the page starts it again.
      if (at >= now.beats.length) at = start();
      send(now.beats[at++]);
      clearTimeout(beat);
      beat = setTimeout(run, at >= now.beats.length ? REST : 0);
    }, STEP);
  }
  document.addEventListener('visibilitychange', () => { if (page && !document.hidden) { refresh(); run(); } });
  calm.addEventListener('change', () => { if (page && now) { paused = calm.matches; drawPlayer(); run(); } });
  addEventListener('keydown', e => { if (page && e.key === 'Escape' && lit()) { held = over = ''; point(); } });

  return {
    show() {
      document.title = 'Dashboard · openstaff';
      if (page) return;
      words = h('div.words-top'); readout = h('p.readout'); player = h('div.player', {hidden:true}, h('div'), readout); sky = h('div.sky'); strip = h('div.strip');
      page = h('main.dash', {}, h('header', {}, h('a.home', {href:'#/', 'aria-label':'Back to chat'}, icon('back', 24)), words, player), sky, strip);
      root.replaceChildren(page);
      print = ''; box = ''; now = null; arrived = true; held = over = '';
      words.append(h('p', {}, 'Getting your team…'));
      watcher = new ResizeObserver(() => measure()); watcher.observe(page); watcher.observe(sky);
      refresh();
    },
    hide() { clearTimeout(poll); clearTimeout(beat); watcher?.disconnect(); page = null; now = null; drawn = []; }
  };
}
