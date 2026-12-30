// The dashboard: your whole team in one picture. It only shows, so nothing here writes to Crosswalk.
// This file draws Talking, who writes to whom. The Working and Done views are in workviews.mjs.
import { h, svg, face, icon, linked, paint, standing, api } from './dom.mjs';
import { lineup, arches, closest, exchange, inPair } from './lineup.mjs';
import { plan, list } from './plan.mjs';
import { restOf, shorten } from './talk.mjs';
import { workViews } from './workviews.mjs';

const EVERY = 20000, STEP = 900, REST = 3500, LATEST = 60, NARROWEST = 90;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const VIEWS = [['talking','Talking'],['working','Working'],['done','Done']];
const some = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const sinceText = day => !day ? '' : day === 'Today' ? ' today' : day === 'Yesterday' ? ' since yesterday' : ` since ${day}`;

export function dashboardScreen(root, app) {
  const boards = {}, errors = {}, whole = {};
  let view = 'talking', page = null, now = null, print = '', way = 'wide', drawn = [], over = '', held = '', near = '', open = '', paused = calm.matches, at = 0, arrived = true;
  let poll = 0, beat = 0, box, sky, strip, words, player, readout, peek, tabs, watcher;
  const views = workViews({changed:() => drawWords(), cover});

  const groups = () => plan(app.team).groups.filter(g => app.team.boards[g]);
  const seat = id => now.seats.find(s => s.id === id);
  const pairOf = key => now.pairs.find(p => p.key === key);
  const line = () => pairOf(near) ?? pairOf(open);   // The arch you point at, or the one you're reading.
  const lit = () => line() ? '' : over || held;
  const mine = p => { const at = line(), id = lit(); return at ? p.key === at.key : p.a === id || p.b === id; };
  const both = p => `${seat(p.a).name} and ${nameOf(p.b)}`;
  const nameOf = id => id === 'you' ? 'you' : seat(id).name;

  async function refresh() {
    clearTimeout(poll);
    const mine = page;
    if (!document.hidden) {
      await Promise.all(groups().map(async g => { try { boards[g] = await api('board?name=' + encodeURIComponent(app.team.boards[g])); errors[g] = ''; } catch (error) { errors[g] = error.message; } }));
      if (!page || page !== mine) return;
      const fresh = lineup(app.team, boards), next = JSON.stringify([fresh, errors, views.feed(fresh, boards)]);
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
  const trouble = () => [...new Set(Object.values(errors).filter(Boolean))].map(error => h('p.trouble', {role:'alert'}, (groups().some(g => boards[g]) ? 'This may be out of date. ' : '') + error, ' ', h('button', {onclick:() => { print = ''; refresh(); }}, 'Try again')));
  function drawWords() {
    if (!now) return;
    if (view !== 'talking') return paint(words, views.words(), trouble());
    const pair = way === 'wide' && line();
    if (pair) return paint(words, h('h1', {}, both(pair)), h('p', {}, `${some(pair.count, 'message')}. ${pair.key === open ? 'Press Esc to go back to the whole team.' : 'Press the line to read them.'}`));
    const s = lit() && way === 'wide' ? seat(lit()) : null, bad = trouble();
    if (s) { const [mission, talk, when] = about(s); return paint(words, h('h1', {}, s.label), h('p', {}, mission), h('p', {}, [talk, when].filter(Boolean).join(' '))); }
    paint(words, h('h1', {}, `${some(now.roles, 'role')}, ${some(now.crew, 'agent')} and you`),
      h('p', {}, now.messages ? `${some(now.messages, 'message')}${sinceText(now.since)}. ` : bad.length ? '' : 'No messages yet. When your team starts talking, you’ll see it here. ',
        now.todo + now.done + now.needYou ? `${some(now.todo, 'task')} to do, ${now.done} done.` : '', now.needYou ? [' ', h('a', {href:'#/tasks'}, `${now.needYou} ${now.needYou === 1 ? 'needs' : 'need'} you`), '.'] : null, now.pairs.length ? ' Press a line to read what they said.' : ''),
      bad);
  }
  function drawPlayer() {
    player.hidden = view !== 'talking' || !now.beats.length || calm.matches;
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
    return h(`button.who-card#at-${s.id}`, {'data-seat':s.id, 'aria-pressed':held === s.id, style:{'--ground':s.ground, '--ink':s.ink, '--at':i},
      onclick:() => { if (open) shut(false); held = held === s.id ? '' : s.id; over = ''; point(); }, onpointerenter:e => { if (e.pointerType === 'mouse') { over = s.id; point(); } }, onpointerleave:() => { over = ''; point(); }, onfocus:e => { if (e.target.matches(':focus-visible')) { over = s.id; point(); } }, onblur:() => { over = ''; point(); }},
      h('span.stand', {}, standing(s, 168)), h('span.plate', {}, h('b', {}, s.name), s.tool ? h('span.runs', {}, s.tool) : null, s.about ? h('span.does', {}, s.about) : null, tally(s), h('span.more', {}, about(s).filter(Boolean).map(text => h('span', {}, text)))));
  }
  function draw() {
    const {seats} = now;
    paint(strip, seats.map(card), now.agents.map(a => h('div.runner', {style:{'--from':a.from + 1, '--to':a.to + 1, '--tone':a.color}}, h('span.badge', {'aria-hidden':'true'}, a.mark), h('span.runner-name', {}, a.name))),
      now.groups.map(g => h('div.side', {style:{'--from':g.from + 1, '--to':g.to + 1}}, g.id)),
      h('ul.hidden', {}, now.pairs.map(p => h('li', {}, h('button', {id:'line-' + p.key.replace(' ', '-'), 'aria-expanded':open === p.key, onclick:() => read(p.key),
        onfocus:e => { if (e.target.matches(':focus-visible')) { near = p.key; point(); } }, onblur:() => { near = ''; point(); }}, `${both(p)}: ${some(p.count, 'message')}`)))));
    strip.style.setProperty('--seats', seats.length);
    if (open && !pairOf(open)) shut(false);   // Its messages are too old to be read any more.
    drawPlayer(); measure(true); views.draw();
  }

  // The arches are drawn from where the cards really are, so they fit any screen.
  function measure(force = false) {
    if (!page || !now) return;
    const width = page.clientWidth, next = width >= (view === 'talking' ? Math.max(820, now.seats.length * NARROWEST) : 1000) ? 'wide' : 'tall';
    if (next !== way || !page.dataset.way) { way = next; page.dataset.way = way; drawWords(); }
    if (view !== 'talking') return;
    // A wide screen says these at the top or in the row below, so there they're only for screen readers.
    for (const node of strip.querySelectorAll('.runs, .more')) node.classList.toggle('hidden', way === 'wide');
    const area = sky.getBoundingClientRect(), wide = way === 'wide', size = `${way} ${Math.round(area.width)} ${Math.round(area.height)}`;
    if (!force && size === box) return;
    box = size;
    const spots = [...strip.querySelectorAll('.who-card')].map(node => { const r = node.getBoundingClientRect(); return {id:node.dataset.seat, mid:wide ? r.left + r.width / 2 - area.left : r.top + r.height / 2 - area.top, size:wide ? r.width : Math.min(r.height, 130)}; });
    drawn = arches(now.pairs, spots, area[wide ? 'height' : 'width'] - (wide ? 14 : 20), wide ? 30 : 16);
    const curve = a => { const r = (a.to - a.from) / 2, y = area.height;
      return wide ? `M${a.from} ${y + 2}V${y}A${r} ${a.reach} 0 0 1 ${a.to} ${y}V${y + 2}` : `M-2 ${a.from}H0A${a.reach} ${r} 0 0 1 0 ${a.to}H-2`; };
    const tones = svg('defs', {}, ...drawn.map((a, i) => svg('linearGradient', {id:'tone-' + i, gradientUnits:'userSpaceOnUse', x1:wide ? a.from : 0, x2:wide ? a.to : 0, y1:wide ? 0 : a.from, y2:wide ? 0 : a.to},
      svg('stop', {offset:.12, 'stop-color':seat(a.a).ground}), svg('stop', {offset:.88, 'stop-color':seat(a.b).ground}))));
    const pic = svg('svg', {width:area.width, height:area.height, 'aria-hidden':'true'}, tones, ...drawn.map((a, i) => {
      const d = curve(a), mid = (a.from + a.to) / 2;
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
    point(); drawPeek();
  }
  function point() {
    if (!now || !page) return;
    const any = Boolean(line() || lit()), ends = new Set([lit(), ...drawn.filter(mine).flatMap(a => [a.a, a.b])]);
    page.classList.toggle('pointing', any);
    for (const a of drawn) { a.node.classList.toggle('on', mine(a)); a.tag.classList.toggle('on', mine(a)); }
    for (const node of strip.querySelectorAll('.who-card')) {
      node.setAttribute('aria-pressed', String(held === node.dataset.seat));
      node.classList.toggle('apart', any && !ends.has(node.dataset.seat));
    }
    drawWords();
  }

  // The replay: messages your team really sent, in the order they were sent. Nothing moves that didn't happen.
  const bust = id => strip.querySelector(`#at-${CSS.escape(id)} .bust`);
  const nod = (id, by, delay = 0) => bust(id)?.animate([{transform:'none'}, {transform:`translateY(${by}%)`}, {transform:'none'}], {duration:460, delay, easing:'cubic-bezier(.2,.8,.2,1)'});
  function send(b) {
    readout.replaceChildren(h('b', {}, `${b.day} ${b.time}`.trim()), h('span', {}, `${seat(b.from).name} to ${b.all ? 'everyone' : nameOf(b.to)}`));
    nod(b.from, -11);
    if (b.all) return now.seats.filter(s => s.group === b.group && s.id !== b.from).forEach((s, i) => nod(s.id, 5, 180 + i * 50));
    const a = drawn.find(x => [x.a, x.b].includes(b.from) && [x.a, x.b].includes(b.to));
    if (!a || (line() || lit()) && !mine(a)) return;
    const path = svg('path', {d:a.d, 'stroke-width':Math.max(7, a.width)});
    sky.querySelector('.mail').append(path);
    const long = path.getTotalLength(), part = Math.min(46, long * .3), ends = [{strokeDashoffset:part}, {strokeDashoffset:-long}];
    path.setAttribute('stroke-dasharray', `${part} ${long + part}`);
    const trip = path.animate(b.from === a.a ? ends : ends.reverse(), {duration:700 + Math.min(700, long * .7), easing:'cubic-bezier(.45,.05,.3,1)', fill:'both'});
    trip.finished.then(() => { path.remove(); if (page) nod(b.to, 5); }, () => path.remove());
  }
  function run() {
    clearTimeout(beat);
    if (!page || view !== 'talking' || !now?.beats.length || paused || calm.matches) return;
    beat = setTimeout(() => {
      if (!page || document.hidden) return;   // Coming back to the page starts it again.
      if (at >= now.beats.length) at = start();
      while (open && at < now.beats.length && !inPair(pairOf(open), now.beats[at])) at++;   // While you read one line, only its own messages play.
      if (at < now.beats.length) send(now.beats[at++]);
      clearTimeout(beat);
      beat = setTimeout(run, at >= now.beats.length ? REST : 0);
    }, STEP);
  }
  // Reading one line: what those two really wrote to each other. It only reads, so there's nowhere to answer.
  function nearest(e, slack) {
    const r = sky.getBoundingClientRect(), wide = way === 'wide', from = held && !open ? drawn.filter(mine) : drawn;
    return closest(from, wide ? e.clientX - r.left : e.clientY - r.top, wide ? r.bottom - e.clientY : e.clientX - r.left, slack)?.key ?? '';
  }
  function hover(key) { if (key === near) return; near = key; sky.classList.toggle('near', Boolean(key)); point(); }
  function read(key) {
    if (open === key) return shut();
    open = key; near = over = held = ''; at = start();
    const a = drawn.find(x => x.key === key);
    // It opens on the side away from the pair, so you still see them.
    peek.classList.toggle('left', way === 'wide' && (a.from + a.to) / 2 > page.clientWidth / 2);
    drawPeek(true); point(); run();
    peek.querySelector('h2').focus({preventScroll:true});
  }
  function shut(back = true) {
    const button = document.getElementById('line-' + open.replace(' ', '-'));
    open = near = ''; drawPeek(); point();
    if (back) button?.focus({preventScroll:true});
  }
  async function readAll(p) {
    const say = x => { whole[p.id] = x; if (page && open) drawPeek(); };
    say({text:'', note:'Opening…'});
    try {
      const {text} = await api(`message?board=${encodeURIComponent(app.team.boards[p.group])}&id=${encodeURIComponent(p.id)}`), more = restOf(p.text, text);
      say({text:more, note:more ? '' : 'That’s the whole message.'});
    } catch (error) { say({text:'', note:error.message, failed:true}); }
  }
  function said(p, prev, pair) {
    const s = seat(p.sender), full = whole[p.id], short = full && !full.failed ? {text:p.text, cut:false} : shorten(p.text), moved = !prev || prev.day !== p.day || prev.topic !== p.topic, head = moved || prev.sender !== p.sender || p.at - prev.at > 6e5;
    return [moved ? h('div.where', {}, p.day ? p.day + ' in ' : 'In ', h('a', {href:`#/chat/${p.group}/${encodeURIComponent(p.topic)}`}, p.topic)) : null,
      h('article', {class:`said${p.sender === pair.b ? ' right' : ''}${head ? ' first' : ''}`, style:{'--ground':s.ground, '--ink':s.ink}},
        head ? h('div.name', {}, h('b', {}, s.name), h('time', {}, p.time)) : h('span.hidden', {}, `${s.name}, ${p.time}`),
        h('div.bubble', {}, p.answers ? h('div.quote', {}, icon('reply', 14), h('b', {}, p.answers.from === 'you' ? 'You' : p.answers.from), h('span', {}, p.answers.text)) : null, h('div.words', {}, linked(short.text)), full?.text ? h('div.words.more', {}, linked(full.text)) : null, full?.note ? h('div.note', {}, full.note) : null,
          p.sender !== 'you' && (!full || full.failed) ? h('button.link', {id:'read-' + p.id, class:short.cut || p.text.length > 120 ? 'link' : 'link shy', 'aria-label':'Read more from ' + s.name, onclick:() => readAll(p)}, 'Read more') : null))];
  }
  function drawPeek(fresh = false) {
    const pair = open && pairOf(open);
    peek.hidden = !pair; page.classList.toggle('reading', Boolean(pair));
    if (!pair) { peek.replaceChildren(); return cover(peek, '.who-card'); }
    const old = peek.querySelector('.talk'), low = !old || fresh || old.scrollHeight - old.scrollTop - old.clientHeight < 60, posts = exchange(now, boards, pair), g = posts[0].group;
    paint(peek, h('header', {}, face(seat(pair.a), 48), h('div.grow', {}, h('h2', {id:'peek-name', tabindex:-1}, both(pair)), h('p', {}, `${some(pair.count, 'message')}${sinceText(posts[0].day)}`)), face(seat(pair.b), 48),
        h('button.shut', {id:'peek-close', 'aria-label':'Close', onclick:() => shut()}, icon('close', 22))),
      h('div.talk', {'data-keep':'talk', tabindex:0, role:'log', 'aria-label':'Messages'}, h('div.push'), boards[g].more ? h('p.older', {}, 'Older messages are on ', h('a', {href:'https://crosswalk.to', target:'_blank', rel:'noreferrer noopener'}, 'Crosswalk'), '.') : null,
        posts.map((p, i) => said(p, posts[i - 1], pair))));
    const talk = peek.querySelector('.talk');
    if (low) talk.scrollTop = talk.scrollHeight;
    peek.classList.toggle('fresh', fresh);
    if (fresh) [...talk.querySelectorAll('.said')].slice(-9).forEach((node, i) => { node.classList.add('pop'); node.style.setProperty('--turn', i); });
    cover(peek, '.who-card');
  }

  // What an open panel covers can't be reached with Tab either.
  function cover(panel, what) {
    const r = panel.getBoundingClientRect();
    for (const node of page.querySelectorAll('.home, ' + what)) { const c = node.getBoundingClientRect(), x = c.left + c.width / 2, y = c.top + c.height / 2; node.inert = !panel.hidden && page.dataset.way === 'wide' && x > r.left && x < r.right && y > r.top; }
  }
  // Going from one view to another, the faces walk to where they stand next.
  function turn(next) {
    const stands = () => [...page.querySelectorAll('[data-seat] > .stand')].filter(n => n.getClientRects().length), was = new Map(stands().map(n => [n.parentNode.dataset.seat, n.getBoundingClientRect()]));
    if (open) shut(false);
    held = over = near = ''; view = next; page.dataset.view = view; box = '';
    sky.hidden = strip.hidden = view !== 'talking';
    paint(tabs, VIEWS.map(([id, name]) => h('a', {id:'view-' + id, href:'#/dashboard' + (id === 'talking' ? '' : '/' + id), 'aria-current':view === id ? 'page' : null}, name)));
    if (now) { measure(true); drawPlayer(); }
    views.show(view); drawWords(); scrollTo(0, 0); run();
    if (calm.matches || !was.size) return;
    page.classList.add('turning'); setTimeout(() => page?.classList.remove('turning'), 450);
    stands().forEach((n, i) => { const a = was.get(n.parentNode.dataset.seat), b = n.getBoundingClientRect(); if (a) n.animate([{transform:`translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${a.height / b.height})`, transformOrigin:'0 0', zIndex:2}, {transform:'none', transformOrigin:'0 0', zIndex:2}], {duration:620, delay:i * 14, easing:'cubic-bezier(.16,1,.3,1)', fill:'backwards'}); });
  }

  document.addEventListener('visibilitychange', () => { if (page && !document.hidden) { refresh(); run(); } });
  calm.addEventListener('change', () => { if (page && now) { paused = calm.matches; drawPlayer(); run(); } });
  addEventListener('keydown', e => { if (!page || !now || e.key !== 'Escape') return; if (view !== 'talking') views.escape(); else if (open) shut(); else if (lit()) { held = over = ''; point(); } });

  return {
    show(which) {
      const next = VIEWS.some(([id]) => id === which) ? which : 'talking';
      document.title = 'Dashboard · openstaff';
      if (page) { if (next !== view) turn(next); return; }
      words = h('div.words-top'); readout = h('p.readout'); player = h('div.player', {hidden:true}, h('div'), readout); tabs = h('nav.views', {'aria-label':'What to show'}); strip = h('div.strip');
      sky = h('div.sky', {onpointermove:e => { if (e.pointerType === 'mouse') hover(nearest(e, 10)); }, onpointerleave:() => hover(''), onclick:e => { const key = nearest(e, e.pointerType === 'mouse' ? 10 : 24); if (key) read(key); else if (open) shut(false); }});
      peek = h('section.peek', {hidden:true, role:'dialog', 'aria-labelledby':'peek-name'});
      page = h('main.dash', {}, h('header', {}, h('a.home', {href:'#/', 'aria-label':'Back to chat'}, icon('back', 24)), words, h('div.side-tools', {}, tabs, player)), sky, strip, peek, views.make());
      root.replaceChildren(page);
      print = ''; box = ''; now = null; arrived = true; held = over = near = open = ''; turn(next);
      words.append(h('p', {}, 'Getting your team…'));
      watcher = new ResizeObserver(() => measure()); watcher.observe(page); watcher.observe(sky);
      refresh();
    },
    hide() { clearTimeout(poll); clearTimeout(beat); if (page) views.show(''); watcher?.disconnect(); page = null; now = null; drawn = []; }
  };
}
