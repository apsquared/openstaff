import { h, face, icon, tick, alertMark, paint, linked, api, remember } from './dom.mjs';
import { plan, list, progress, aloneText, aloneHeads, aloneSince, startsByHand } from './plan.mjs';
import { answers, complete, signedAs, answerGaps } from './check.mjs';
import { jobOf } from './jobs.mjs';
import { RULE_LENGTH, isRuleTask, tidyRule, told } from './rules.mjs';
import { QUIET, sortTopics, topicName, unseen, shorten, restOf, rows, roster, recipient, suggestions, insert, jobs, choices, isChange, closedFor, status, onlyOpened, beforeEveryone, afterEveryone } from './talk.mjs';

const NEAR = 20000, FAR = 60000;
const phone = matchMedia('(max-width: 819px)');
const ABOUT = {general:'Anything that doesn’t fit another topic', agents:'Your agents talk to each other here. Nothing needs you.'};
const LANES = [['you','Needs you','Nothing needs you right now.'], ['agents','With your agents','Nobody is working on anything.'], ['done','Done','Nothing finished yet.']];

export function teamScreen(root, app) {
  const data = {}, drafts = {}, whole = {}, tasksWhole = {}, open = new Set(), added = {};
  let view = 'chat', group = '', topic = 'general', naming = false, newName = '', timer = 0, busy = '', oops = '', sent = '', picking = false, choice = 0;
  let adding = false, job = {title:'', to:'', once:''}, fixing = '', fix = '', fixOnce = '', allDone = false, rollNote = '', copied = '', rule = '', removing = '';
  let nav, main, log, box, hint, picker, shown = '';

  const groups = () => plan(app.team).groups.filter(g => app.team.boards[g]);
  const board = (g = group) => app.team.boards[g];
  const load = (g = group) => data[board(g)] ??= {board:null, error:'', at:0};
  const now = () => load().board;
  const crewOf = g => roster(plan(app.team).team(g), load(g).board?.people ?? []);
  const teamOf = g => { const mine = plan(app.team).team(g); return roster(mine, load(g).board?.people ?? []).slice(0, mine.length); };   // Without other agents that posted here.
  const seen = () => ({...app.seen, ...remember.get('seen', {})});
  const everyone = () => view === 'roll' || view === 'rules';   // These pages show both boards at once.
  const jobsOf = g => load(g).board ? jobs(load(g).board.tasks.filter(t => !isRuleTask(t))) : [];   // Team rules has its own page.
  const waiting = g => jobsOf(g).filter(j => j.lane === 'you').length;
  const topicsOf = g => sortTopics([...(load(g).board?.topics ?? []), ...(added[g] ?? [])]);
  const draft = () => drafts[group + '/' + topic] ??= {text:'', once:''};
  const go = (page, t = topic, g = group) => { location.hash = page === 'chat' ? `#/chat/${g}/${t}` : `#/${page}/${g}`; };
  // crypto.randomUUID is switched off on plain http addresses, such as another computer on your network.
  const once = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');

  // Reading. Peeking at the board never marks anything as read for your agents.
  async function refresh(g = group, soon = false) {
    const at = load(g);
    if (!board(g) || at.busy) { if (soon && at.busy) at.again = true; return; }
    at.busy = true;
    try {
      const fresh = await api('board?name=' + encodeURIComponent(board(g)));
      const marks = seen();
      // The first time a board opens, everything on it counts as already seen.
      if (!marks[fresh.name]) remember.set('seen', {...marks, [fresh.name]:Object.fromEntries(fresh.topics.map(t => [t, lastOf(fresh, t)]))});
      // Nothing new? Leave the page alone, so text you've selected stays selected.
      const print = JSON.stringify({...fresh, at:''}), same = at.print === print && !at.error;
      at.board = fresh; at.print = print; at.error = '';
      if (same && !soon) { at.busy = false; at.at = Date.now(); if (at.again) { at.again = false; return refresh(g, true); } return; }
    } catch (error) { at.error = error.message; }
    at.busy = false; at.at = Date.now();
    if (at.again) { at.again = false; return refresh(g, true); }
    draw();
  }
  const lastOf = (b, t) => { const p = b.posts.findLast(p => p.topic === t); return p ? {id:p.id, at:p.at} : {id:'', at:0}; };
  function markSeen() {
    const b = now();
    if (!b || view === 'tasks' || everyone() || view === 'topics' && phone.matches || document.hidden) return;
    const marks = seen(), last = lastOf(b, topic);
    if (marks[b.name]?.[topic]?.id !== last.id) remember.set('seen', {...marks, [b.name]:{...marks[b.name], [topic]:last}});
  }
  function tickOver() {
    clearTimeout(timer);
    if (!root.isConnected || !nav) return;
    if (!document.hidden) for (const g of groups()) if (Date.now() - load(g).at > (g === group || everyone() ? NEAR : FAR)) refresh(g);
    timer = setTimeout(tickOver, 5000);
  }
  const back = () => { if (!document.hidden && nav) tickOver(); };
  document.addEventListener('visibilitychange', back);

  // One write at a time. The board is read again straight after, so the screen shows what Crosswalk has.
  async function write(name, path, body) {
    if (busy) return false;
    busy = name; oops = ''; draw();
    try { const done = await api(path, body); busy = ''; await refresh(group, true); return done; }
    catch (error) { busy = ''; oops = error.message; draw(); if (error.status === 409) refresh(group, true); return false; }
  }

  function boardSwitch(id) {
    const all = groups();
    return all.length < 2 ? null : h('div.switch', {role:'group', 'aria-label':'Board'}, all.map(g => {
      const n = waiting(g) + topicsOf(g).reduce((sum, t) => sum + unseenIn(g, t).forYou, 0);
      return h(`button#${id}-${g}`, {'aria-pressed':g === group, 'aria-label':g === group || !n ? g : `${g}, something needs you`, onclick:() => go(everyone() ? 'chat' : view, 'general', g)}, g, g !== group && n ? h('span.dot') : null);
    }));
  }
  const unseenIn = (g, t) => { const b = load(g).board; return b ? unseen(b.posts, t, seen()[b.name]?.[t]) : {any:false, forYou:0}; };
  const count = (n, what) => n ? h('span.count', {title:what}, n) : null;

  function drawNav() {
    const n = waiting(group), names = topicsOf(group), {old, part} = progress(app.team);
    const add = () => { const name = topicName(newName); if (!name) return document.getElementById('topic-name').focus(); naming = false; newName = ''; if (!names.includes(name)) (added[group] ??= []).push(name); go('chat', name); draw(); };
    paint(nav, h('div.scroll', {'data-keep':'nav'}, h('div.brand', {}, 'openstaff'), app.demo ? h('p.demo', {}, 'Demo, with a made-up team') : null, boardSwitch('board'),
      h('button.nav.wide#go-dashboard', {onclick:() => { location.hash = '#/dashboard'; }}, icon('dashboard'), h('span.grow', {}, 'Dashboard')),
      h('button.nav.wide#go-tasks', {'aria-pressed':view === 'tasks', onclick:() => go('tasks')}, icon('tasks'), h('span.grow', {}, 'Tasks'), count(n, 'Needs you')),
      h('button.nav.wide#go-roll', {'aria-pressed':view === 'roll', onclick:() => go('roll')}, icon('roll'), h('span.grow', {}, 'Roll call')),
      h('button.nav.wide#go-rules', {'aria-pressed':view === 'rules', onclick:() => go('rules')}, icon('rules'), h('span.grow', {}, 'Team rules')),
      h('h2', {}, 'Topics'),
      h('div.topics', {}, names.map(t => {
        const u = unseenIn(group, t), on = ['chat','topics'].includes(view) && t === topic;
        return h(`button.nav#topic-${t}`, {'aria-current':on ? 'page' : null, class:u.any ? 'nav fresh' : 'nav', 'aria-label':`${t}${u.forYou ? `, ${u.forYou} for you` : u.any ? ', new messages' : ''}`, onclick:() => go('chat', t)}, h('span.hash', {'aria-hidden':'true'}, '#'), h('span.grow', {}, t), count(u.forYou, 'For you'));
      }),
      naming ? h('div.line', {}, h('input#topic-name', {'aria-label':'Topic name', placeholder:'Topic name', maxlength:40, value:newName, autocomplete:'off', oninput:e => { newName = e.target.value; }, onkeydown:e => { if (e.key === 'Enter') add(); if (e.key === 'Escape') { naming = false; draw(); } }}), h('button.dark', {onclick:add}, 'Add'))
        : h('button.nav.new#new-topic', {onclick:() => { naming = true; draw(); document.getElementById('topic-name').focus(); }}, h('span.hash', {'aria-hidden':'true'}, '+'), 'New topic')),
      old.length ? h('p.warn.update', {}, h('a', {href:'#/setup/connect'}, old.length === 1 ? `${old[0].name} needs new text` : `${old.length} agents need new text`)) : part.length ? h('p.warn.update', {}, h('a', {href:'#/setup/connect'}, `Finish setting up ${list(part.map(a => a.name))}`)) : null,
      h('div.links', {}, h('a', {href:'#/setup/agents'}, 'Team setup'), h('a', {href:'https://crosswalk.to', target:'_blank', rel:'noreferrer noopener'}, 'Crosswalk'))));
  }

  // Chat
  function words(text, to) {
    const tag = to && to !== 'you' ? '@' + to : '', at = tag ? text.indexOf(tag) : -1;
    return at < 0 ? linked(text) : [linked(text.slice(0, at)), h('span.tag', {}, tag), linked(text.slice(at + tag.length))];
  }
  async function readAll(id) {
    whole[id] = {text:'', note:'Opening…'}; drawLog(true);
    try {
      const {text} = await api(`message?board=${encodeURIComponent(board())}&id=${encodeURIComponent(id)}`), more = restOf(now().posts.find(p => p.id === id)?.text ?? '', text);
      whole[id] = {text:more, note:more ? '' : 'That’s the whole message.'};
    } catch (error) { whole[id] = {text:'', note:error.message, failed:true}; }
    drawLog(true);
  }
  function message(row) {
    const p = row.post, full = whole[p.id], short = full && !full.failed ? {text:p.text, cut:false} : shorten(p.text), name = p.from === 'you' ? 'You' : p.from;
    return [row.day ? h('div.day', {}, row.day) : null,
      h('article.post', {class:`post${row.head ? ' head' : ''}${row.lit ? ' lit' : ''}`},
        h('div.pic', {}, row.head ? face(p.from, 42) : null),
        h('div.body', {},
          row.quote ? h('div.quote', {}, icon('reply', 14), h('b', {}, row.quote.from === 'you' ? 'You' : row.quote.from), h('span', {}, row.quote.text)) : null,
          row.head ? h('div.by', {}, h('b', {}, name), h('time', {}, p.time)) : h('span.hidden', {}, name + ', ' + p.time),
          h('div.words', {}, row.tag ? [h('span.tag', {class:row.tagYou ? 'tag me' : 'tag'}, row.tag), ' '] : null, words(short.text, p.to)),
          full?.text ? h('div.words.more', {}, linked(full.text)) : null, full?.note ? h('div.note', {}, full.note) : null,
          h('div.acts', {},
            row.waiting ? h('button.link', {onclick:() => { open.add(p.task); go('tasks'); }}, 'See it in Tasks') : null,
            p.from !== 'you' && (!full || full.failed) ? h('button.link.read', {id:'read-' + p.id, class:short.cut || p.text.length > 120 ? 'link read' : 'link read shy', 'aria-label':'Read more from ' + name, onclick:() => readAll(p.id)}, 'Read more') : null),
          row.note ? h('div.note', {}, row.note) : null))];
  }
  function drawLog(stay = false) {
    if (!log) return;
    const near = log.scrollHeight - log.scrollTop - log.clientHeight < 80, top = log.scrollTop, b = now(), fresh = log.dataset.topic !== group + '/' + topic;
    const list = b ? rows(b.posts, topic, b.tasks) : [];
    log.dataset.topic = group + '/' + topic;
    const {error} = load();
    paint(log, h('div.push'), b?.more ? h('p.note.old', {}, 'Older messages are on ', h('a', {href:'https://crosswalk.to', target:'_blank', rel:'noreferrer noopener'}, 'Crosswalk'), '.') : null,
      !b ? h('p.empty', {}, error ? '' : 'Getting your messages…') : !list.length ? h('p.empty', {}, 'No messages here yet. Send the first one to start this topic.') : list.map(message),
      error ? h('p.warn', {role:'alert'}, (b ? 'These messages may be out of date. ' : '') + error, ' ', h('button.link', {onclick:() => refresh()}, 'Try again'), ' ', h('a', {href:'#/setup/openstaff'}, 'Team setup')) : null);
    log.scrollTop = !stay && (near || fresh) ? log.scrollHeight : top;
  }
  const whenText = p => p.when ? p.when.startsWith('Reads it') || p.when.startsWith('Not on') ? p.when : `${p.when}` : '';
  function drawComposer() {
    if (!box) return;
    const crew = crewOf(group), d = draft(), to = recipient(d.text, now()?.posts ?? [], topic, crew), found = suggestions(d.text, crew, picking), sending = busy === 'send';
    if (box.value !== d.text) box.value = d.text;
    box.disabled = sending || !now();
    box.placeholder = to.person ? `Message ${to.person.name}` : 'Message everyone';
    box.style.height = 'auto'; box.style.height = Math.min(box.scrollHeight, 160) + 'px';
    main.querySelector('#send').disabled = sending || !now();
    main.querySelector('#send').textContent = sending ? 'Sending…' : 'Send';
    main.querySelector('#at').setAttribute('aria-expanded', String(found.people.length > 0));
    choice = Math.min(choice, Math.max(0, found.people.length - 1));
    paint(picker, found.people.map((p, i) => h('button', {id:'who-' + i, class:i === choice ? 'on' : '', onclick:() => pick(p)}, face(p.name, 34), h('span.grow', {}, h('b', {}, p.name), h('small', {}, whenText(p))))));
    picker.hidden = !found.people.length;
    hint.className = oops ? 'hint bad' : 'hint';
    hint.textContent = oops ? oops : !d.text && sent ? sent : !crew.length ? 'Nobody is on this board yet. Set up your agents first.' : to.person ? `Goes to ${to.person.name}. ${whenText(to.person)}` : beforeEveryone(teamOf(group), to.answers);
  }
  function pick(person) {
    const d = draft(), {typed} = suggestions(d.text, crewOf(group), picking);
    d.text = insert(d.text, typed, person.name); picking = false; choice = 0;
    drawComposer(); box.focus(); box.setSelectionRange(d.text.length, d.text.length);
  }
  async function send() {
    const d = draft(), text = d.text.trim(), b = now(), key = group + '/' + topic;
    if (!text || busy || !b) return box.focus();
    const crew = crewOf(group), to = recipient(d.text, b.posts, topic, crew);
    if (!crew.length) return;
    d.once ||= once();   // Pressing Send again after a lost connection can't post it twice.
    sent = '';
    const ok = await write('send', 'send', {board:b.name, topic, text, to:to.person ? to.person.number || to.person.label : '', replyTo:to.replyTo, once:d.once});
    if (ok) { drafts[key] = {text:'', once:''}; sent = !to.person ? afterEveryone(teamOf(group), ok) : ok.reached ? `Sent to ${to.person.name}. ${whenText(to.person)}` : `Posted, but ${to.person.name} isn’t connected to Crosswalk yet, so it won’t see this. Finish its setup first.`; markSeen(); log.scrollTop = log.scrollHeight; }
    draw(); if (box && !phone.matches) box.focus();
  }
  function buildChat() {
    box = h('textarea#message', {rows:1, 'aria-label':'Message', maxlength:2000, autocomplete:'off',
      oninput:() => { const d = draft(); d.text = box.value; d.once = ''; picking = false; sent = ''; oops = ''; choice = 0; drawComposer(); },
      onkeydown:e => {
        if (e.isComposing) return;
        const {people} = suggestions(draft().text, crewOf(group), picking);
        if (people.length && ['ArrowDown','ArrowUp'].includes(e.key)) { e.preventDefault(); choice = (choice + (e.key === 'ArrowDown' ? 1 : -1) + people.length) % people.length; return drawComposer(); }
        if (people.length && ['Enter','Tab'].includes(e.key)) { e.preventDefault(); return pick(people[choice]); }
        if (e.key === 'Escape') { picking = false; return drawComposer(); }
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
      }});
    log = h('div.log', {tabindex:0, role:'log', 'aria-label':'Messages'});
    picker = h('div.picker', {role:'group', 'aria-label':'Who is it for?'}); hint = h('div.hint', {'aria-live':'polite'});
    main.className = 'chat';
    main.replaceChildren(h('header', {}, h('button.back', {'aria-label':'Back to topics', onclick:() => go('topics')}, icon('back', 24)), h('h1', {}, h('span.hash', {'aria-hidden':'true'}, '#'), topic), ABOUT[topic] ? h('span.about', {}, ABOUT[topic]) : null),
      log, h('div.composer', {}, picker, h('div.bar', {}, h('button#at', {'aria-label':'Pick who it is for', onclick:() => { picking = !picking; drawComposer(); box.focus(); }}, '@'), box, h('button.dark#send', {onclick:send}, 'Send')), hint));
  }

  // Tasks
  async function readTask(id) {
    tasksWhole[id] = 'Opening…'; draw();
    try { tasksWhole[id] = (await api(`task?board=${encodeURIComponent(board())}&id=${encodeURIComponent(id)}`)).details; } catch (error) { delete tasksWhole[id]; oops = error.message; }
    draw();
  }
  const text = task => tasksWhole[task.id] ?? task.details;
  async function answer(task, body) {
    if (await write(task.id, 'answer', {board:board(), id:task.id, updated:task.updated, ...body})) { fixing = ''; fix = ''; open.delete(task.id); draw(); }
  }
  function card(item) {
    const {now:task, steps, lane} = item, isOpen = open.has(item.id) || steps.some(s => open.has(s.id)), who = task.for || task.by, working = busy === task.id, yours = lane === 'you' && task.for === 'you', held = lane === 'you' && !yours;
    const from = now().posts.find(p => p.task && steps.some(s => s.id === p.task))?.topic, sendBack = () => fix.trim() ? answer(task, {changes:fix.trim()}) : document.getElementById('fix')?.focus();
    const reply = () => fix.trim() ? answer(task, {reply:fix.trim(), topic:from, once:fixOnce}) : document.getElementById('fix')?.focus();
    const earlier = steps[steps.indexOf(task) - 1], helper = earlier?.for, teller = earlier && closedFor(earlier) || helper;
    return h('article', {}, h('button.title', {id:'job-' + item.id, 'aria-expanded':isOpen, onclick:() => { const ids = steps.map(s => s.id); isOpen ? ids.forEach(id => open.delete(id)) : open.add(item.id); draw(); }}, h('b', {}, task.title), icon('down', 18)),
      h('div.state', {}, face(yours ? helper && helper !== 'you' ? helper : task.by === 'you' ? 'you' : task.by : closedFor(task) || who || 'you', 26), h('span', {}, status(item, crewOf(group)))),
      task.status === 'stuck' ? h('div.stuck', {}, h('b', {}, 'Stuck.'), ' ', task.stuck || 'It didn’t say why.') : null,
      yours && earlier?.note ? h('div.ask', {}, h('b', {}, `${teller === 'you' ? 'You' : teller || 'The step before'} said`), h('br'), linked(earlier.note)) : null,
      held ? fixing === task.id ? [h('input#fix', {'aria-label':`What should ${who} know?`, placeholder:`What should ${who} know?`, maxlength:1500, value:fix, autocomplete:'off', oninput:e => { fix = e.target.value; fixOnce = once(); }, onkeydown:e => { if (e.key === 'Enter') reply(); }}), h('p.note', {}, 'Everyone on this board can read it. It answers a question, and doesn’t count as your approval.'), h('div.choices', {}, h('button.dark', {disabled:working, onclick:reply}, working ? 'Sending…' : `Send to ${who}`), h('button.outline', {onclick:() => { fixing = ''; draw(); }}, 'Cancel'))]
        : h('div.choices', {}, h('button.dark', {id:'reply-' + task.id, disabled:Boolean(busy), onclick:() => { fixing = task.id; fix = ''; fixOnce = once(); draw(); document.getElementById('fix').focus(); }}, 'Answer')) : null,
      yours ? [text(task) ? h('div.ask', {}, linked(text(task)), task.cut && !tasksWhole[task.id] ? [h('br'), h('button.link', {id:'whole-' + task.id, onclick:() => readTask(task.id)}, 'Read all of it before you answer')] : null) : null,
        fixing === task.id ? [h('input#fix', {'aria-label':'What should change?', placeholder:'What should change?', maxlength:2000, value:fix, autocomplete:'off', oninput:e => { fix = e.target.value; }, onkeydown:e => { if (e.key === 'Enter') sendBack(); }}), h('div.choices', {}, h('button.dark', {disabled:working, onclick:sendBack}, working ? 'Sending…' : `Send back${helper && helper !== 'you' ? ' to ' + helper : ''}`), h('button.outline', {onclick:() => { fixing = ''; draw(); }}, 'Cancel'))]
          : h('div.choices', {}, choices(item).map((label, i) => h('button', {id:`do-${task.id}-${i}`, class:i ? 'outline' : 'dark', disabled:Boolean(busy), onclick:() => { if (isChange(label) && steps.length > 1) { fixing = task.id; fix = ''; draw(); document.getElementById('fix').focus(); } else answer(task, {choice:label}); }}, working && !i ? 'Sending…' : label)))] : null,
      isOpen ? [!yours && text(task) ? h('div.ask', {}, linked(text(task)), task.cut && !tasksWhole[task.id] ? [' ', h('button.link', {id:'whole-' + task.id, onclick:() => readTask(task.id)}, 'Read more')] : null) : null,
        h('ol.trail', {}, steps.map(s => h('li', {}, h('span.mark', {class:'mark ' + s.status, role:'img', 'aria-label':{done:'Done', failed:'Failed', stuck:'Stuck', waiting:'Not started', open:'Now'}[s.status]}), h('span', {}, h('b', {}, closedFor(s) ? `Closed by ${closedFor(s)}` : s.for === 'you' ? 'You' : s.for || 'Anyone'), h('br'), h('span.quiet', {}, steps.length > 1 ? s.title : '', steps.length > 1 && s.note ? '. ' : '', s.note || (steps.length > 1 ? '' : s.status === 'done' ? 'Done' : 'Not finished yet')))))),
        from ? h('button.link', {onclick:() => go('chat', from)}, 'Open #' + from) : null] : null);
  }
  function drawTasks() {
    const b = now(), all = jobsOf(group), crew = crewOf(group), {error} = load();
    const add = async () => {
      if (!job.title.trim()) return document.getElementById('job-title').focus();
      const person = crew.find(c => c.label === job.to) ?? crew[0];
      job.once ||= once();
      const done = await write('task', 'task', {board:board(), title:job.title.trim(), to:person ? person.number || person.label : '', once:job.once});
      if (done) { sent = done.reached ? '' : `Added, but ${person.name} isn’t connected to Crosswalk yet, so it won’t see this. Finish its setup first.`; adding = false; job = {title:'', to:'', once:''}; draw(); }
    };
    main.className = 'tasks'; log = box = null;
    paint(main, h('div.sheet', {'data-keep':'tasks'}, h('div.phone', {}, boardSwitch('tboard')), h('div.top', {}, h('h1', {}, 'Tasks'), adding || !b ? null : h('button.outline#add-task', {onclick:() => { adding = true; oops = ''; sent = ''; draw(); document.getElementById('job-title').focus(); }}, 'Add a task')),
      adding ? h('div.adder', {}, h('input#job-title', {'aria-label':'What needs doing?', placeholder:'What needs doing?', maxlength:500, autocomplete:'off', value:job.title, oninput:e => { job.title = e.target.value; job.once = ''; }, onkeydown:e => { if (e.key === 'Enter') add(); }}),
        h('select#job-to', {'aria-label':'Who does it?', onchange:e => { job.to = e.target.value; job.once = ''; }}, crew.map(c => h('option', {value:c.label, selected:c.label === job.to}, c.name))), h('button.dark', {disabled:busy === 'task', onclick:add}, busy === 'task' ? 'Adding…' : 'Add'), h('button.plain', {onclick:() => { adding = false; draw(); }}, 'Cancel')) : null,
      oops ? h('p.warn', {role:'alert'}, oops) : sent ? h('p.warn', {role:'status'}, sent) : null, error ? h('p.warn', {role:'alert'}, (b ? 'These tasks may be out of date. ' : '') + error, ' ', h('button.link', {onclick:() => refresh()}, 'Try again'), ' ', h('a', {href:'#/setup/openstaff'}, 'Team setup')) : null,
      !b ? error ? null : h('p.empty', {}, 'Getting your tasks…') : h('div.lanes', {}, LANES.map(([id, name, empty]) => {
        const mine = all.filter(j => j.lane === id);
        if (id === 'agents') mine.sort((x, y) => (y.now.status === 'stuck') - (x.now.status === 'stuck'));
        if (id === 'done') mine.sort((x, y) => (y.now.doneAt || '').localeCompare(x.now.doneAt || '') || (x.now.days ?? 0) - (y.now.days ?? 0));
        const some = id === 'done' && !allDone ? mine.slice(0, 6) : mine;
        return h('section', {class:'lane ' + id}, h('h2', {}, h('span', {}, name), h('span', {}, mine.length)), some.map(card), mine.length ? null : h('p', {}, empty), some.length < mine.length ? h('button.link#all-done', {onclick:() => { allDone = true; draw(); }}, `Show all ${mine.length}`) : null);
      }))));
  }

  // Roll call: every role on both boards, in its own words, next to what Crosswalk sees.
  async function takeRoll(missing) {
    if (busy) return;
    busy = 'roll'; oops = ''; rollNote = ''; draw();
    try {
      const {asked, missed} = await api('check', {missing});
      rollNote = `Asked ${asked} ${asked === 1 ? 'role' : 'roles'}.${missed.length ? ` Crosswalk couldn’t reach ${list(missed)}, so paste the setup text there again.` : ''} Answers show up here as they come in.`;
    } catch (error) { oops = error.message; }
    busy = '';
    await Promise.all(groups().map(g => refresh(g, true)));
    draw();
  }
  async function copy(words, name) {
    try { await navigator.clipboard.writeText(words); copied = name; } catch { copied = 'failed ' + name; }
    draw();
  }
  const answeredAt = at => { const date = new Date(at); return at && !Number.isNaN(date.getTime()) ? `Answered ${date.toLocaleDateString('en-US', {month:'short', day:'numeric'})}, ${date.toLocaleTimeString('en-US', {hour:'numeric', minute:'2-digit'})}` : 'Answered'; };
  const plain = words => words.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  // Puts the note away, because you'd rather start the role yourself (hand) or gave it the text (alone), or brings it back.
  async function putAway(path, role, on, next) {
    if (busy) return;
    busy = path + ' ' + role.id; oops = ''; rollNote = ''; draw();
    try { app.team = (await api(path, {role:role.id, on})).team; } catch (error) { oops = error.message; }
    busy = ''; draw();
    document.getElementById(next)?.focus({preventScroll:true});   // The button you pressed is gone, so move on to the one that undoes it.
  }
  function rollCard(role, seat) {
    const {said} = role, id = 'roll-' + role.id, mission = jobOf(app.team, role).mission, seen = seat?.here ? seat.when : '', shut = onlyOpened(seat), mine = shut && startsByHand(app.team, role.id), since = shut && !mine ? aloneSince(app.team, role) : '';
    const found = [...answerGaps(role), ...(shut && !mine && !since ? [{alone:true, say:'Doesn’t check by itself. That’s fine for a role you start yourself. If you want it to, paste this into its chat:', long:true, paste:aloneText(app.team, role), heads:aloneHeads(app.team, role)}] : [])];
    const away = (path, name, on, next, label) => h('button.link', {id:id + name, disabled:Boolean(busy), onclick:() => putAway(path, role, on, id + next)}, busy === `${path} ${role.id}` ? 'Saving…' : label);
    const line = (label, words, more = null) => h('div', {}, h('dt', {}, label), h('dd', {}, words || 'It didn’t say.', more));
    return h('li', {id}, h('div.who', {}, face(role.name, 42), h('div.grow', {}, h('b', {}, role.label), h('small', {}, said ? answeredAt(said.at) : role.asked ? 'Asked, no answer yet' : 'Not asked yet'))),
      said || seen ? h('dl', {}, said ? [said.name && !signedAs(said.name, role.label) ? line('Name', said.name) : null, line('Mission', said.mission, said.mission && plain(said.mission) !== plain(mission) ? h('small', {}, 'You gave it: ' + mission) : null), line('Checks in', said.every)] : null, seen ? line('Crosswalk sees', seen) : null) : null,
      found.map((g, i) => h('div.gap', {}, h('p', {}, g.say), g.paste ? h('div.fix', {}, h('q', g.long ? {class:'long', tabindex:0, 'data-keep':id + i} : {}, g.paste), h(`button.outline#${id}-copy-${i}`, {onclick:() => copy(g.paste, id + i)}, copied === id + i ? 'Copied' : copied === 'failed ' + id + i ? 'Select the text to copy it' : 'Copy')) : null, g.heads ? h('p', {}, g.heads) : null,
        g.alone ? h('div.row', {}, away('alone', '-told', true, '-note', 'I’ve pasted it'), away('hand', '-mine', true, '-note', 'I start this one myself')) : null)),
      mine ? h('p.mine', {}, 'You start this one yourself. ', away('hand', '-note', false, '-mine', 'Show the note again')) : null,
      since ? h('p.mine', {}, `You gave it the text on ${new Date(since + 'T12:00').toLocaleDateString('en-US', {month:'short', day:'numeric'})}. Crosswalk hasn’t seen it check by itself yet. `, away('alone', '-note', false, '-told', 'Show the text again')) : null);
  }
  function drawRoll() {
    const p = plan(app.team), boards = groups().map(g => ({g, ...load(g), roles:load(g).board ? answers(p.team(g), load(g).board.tasks) : []})), all = boards.flatMap(b => b.roles), ready = boards.every(b => b.board);
    const well = all.filter(complete).length, some = all.some(r => r.asked), left = all.some(r => r.asked !== 'open' && !complete(r)), errors = [...new Set(boards.map(b => b.error).filter(Boolean))];
    const shut = boards.flatMap(b => b.roles.filter(r => onlyOpened(crewOf(b.g).find(c => c.label === r.label)))).length;
    main.className = 'roll'; log = box = null;
    paint(main, h('div.sheet', {'data-keep':'roll'}, h('div.top', {}, h('h1', {}, 'Roll call'), ready && all.length && (left || well === all.length) ? h('button.dark#take-roll', {disabled:Boolean(busy), onclick:() => takeRoll(some && well < all.length)}, busy === 'roll' ? 'Asking…' : well === all.length ? 'Ask everyone again' : some ? 'Ask whoever’s missing' : 'Take roll call') : null),
      h('p.sub', {}, some ? `${well} of ${all.length} roles have answered in full.` : 'Each role answers with its name, its mission and how often it checks in.', shut ? ` ${shut} of ${all.length} ${shut === 1 ? 'reads' : 'read'} the board only when you open ${shut === 1 ? 'it' : 'them'}.` : ''),
      oops ? h('p.warn', {role:'alert'}, oops) : rollNote ? h('p.say', {role:'status'}, rollNote) : null,
      errors.map(error => h('p.warn', {role:'alert'}, error, ' ', h('button.link', {onclick:() => groups().forEach(g => refresh(g, true))}, 'Try again'), ' ', h('a', {href:'#/setup/openstaff'}, 'Team setup'))),
      boards.map(b => b.board ? h('section', {'aria-label':b.g}, boards.length > 1 ? h('h2', {}, b.g) : null, h('ul.cards', {}, b.roles.map(r => rollCard(r, crewOf(b.g).find(c => c.label === r.label))))) : b.error ? null : h('p.empty', {}, 'Getting your team…')),
      ready ? h('p.note', {}, 'An agent that doesn’t check by itself answers when you open it and say “Check Crosswalk”. Names and access are checked under ', h('a', {href:'#/setup/check'}, 'Team setup'), '.') : null));
  }

  // Team rules: say something once, and see which roles have said yes to it.
  async function sendRule(path, name, body) {
    if (busy) return;
    busy = name; oops = ''; rollNote = ''; draw();
    let done = null;
    try { done = await api(path, body); app.team = done.team; }
    catch (error) { oops = error.message; try { app.team = (await api('state')).team ?? app.team; } catch { /* The message above already says what's wrong. */ } }
    busy = '';
    await Promise.all(groups().map(g => refresh(g, true)));
    return done;
  }
  const skipped = left => left.length ? ` openstaff couldn’t change the pinned note on your ${left.join(' and ')} board, so it left that alone.` : '';
  async function announce(text, name) {
    const done = await sendRule('rule', name, {text, once:once()});   // Trying again is safe: only roles that haven't been told are.
    // Once it's in the list below, the box is free for the next one.
    if ((app.team.rules ?? []).includes(text) && tidyRule(rule) === text) rule = '';
    if (done) rollNote = `Told ${done.asked} ${done.asked === 1 ? 'role' : 'roles'}.${done.missed.length ? ` ${list(done.missed)} ${done.missed.length > 1 ? 'aren’t' : 'isn’t'} on Crosswalk yet.` : ''}${skipped(done.left)}${done.asked ? ' Answers show up here as they come in.' : ''}`;
    draw();
  }
  async function takeOut(text) {
    const done = await sendRule('unrule', 'out ' + text, {text});
    removing = '';
    if (done) rollNote = `Taken out.${done.closed ? ` Closed ${done.closed === 1 ? 'the one task' : `the ${done.closed} tasks`} nobody had answered.` : ''}${skipped(done.left)}`;
    draw();
  }
  function ruleRow(role) {
    const says = {'':'Not told yet', open:'Told, no answer yet', yes:'Said yes', no:'Said no', unclear:'Answered, but not with yes or no', other:`Answered as ${role.by || 'someone else'}`}[role.state], show = ['no','unclear'].includes(role.state) && role.note;
    return h('li', {}, role.state === 'yes' ? tick(true, 22) : ['no','unclear','other'].includes(role.state) ? alertMark(22) : tick(false, 22), h('div.grow', {}, h('b', {}, role.label), h('small', {}, says), show ? h('small', {}, '“' + shorten(role.note, 300).text + '”') : null));
  }
  function drawRules() {
    const p = plan(app.team), boards = groups().map(g => ({g, ...load(g)})), ready = boards.every(b => b.board), errors = [...new Set(boards.map(b => b.error).filter(Boolean))], rules = app.team.rules ?? [], several = boards.length > 1;
    const send = () => { const text = tidyRule(rule); if (text) announce(text, 'rule'); else document.getElementById('rule').focus(); };
    main.className = 'rules'; log = box = null;
    paint(main, h('div.sheet', {'data-keep':'rules'}, h('div.top', {}, h('h1', {}, 'Team rules')),
      h('p.sub', {}, 'Say it once here, and every role is told. New agents get it with their setup text.'),
      h('div.write', {}, h('label', {for:'rule'}, 'New rule'), h('textarea#rule', {rows:3, maxlength:RULE_LENGTH, value:rule, 'aria-describedby':'rule-about', placeholder:'Sharing drafts with teammates on our board never needs my yes.', oninput:e => { rule = e.target.value; }}),
        h('p.note#rule-about', {}, several ? 'It goes to all roles on both boards, so leave out private details.' : 'It goes to all roles on your board.'),
        h('button.dark#announce', {disabled:Boolean(busy), onclick:send}, busy === 'rule' ? 'Telling everyone…' : 'Tell everyone')),
      oops ? h('p.warn', {role:'alert'}, oops) : rollNote ? h('p.say', {role:'status'}, rollNote) : null,
      errors.map(error => h('p.warn', {role:'alert'}, error, ' ', h('button.link', {onclick:() => groups().forEach(g => refresh(g, true))}, 'Try again'), ' ', h('a', {href:'#/setup/openstaff'}, 'Team setup'))),
      !rules.length ? h('p.empty', {}, 'No rules yet.') : [...rules].reverse().map(text => {
        const n = rules.indexOf(text), roles = ready ? boards.flatMap(b => told(p.team(b.g), b.board.tasks, text)) : [], yes = roles.filter(r => r.state === 'yes').length, untold = roles.filter(r => !r.state).length;
        return h('section', {'aria-label':'Rule: ' + text}, h('h2', {}, text), ready ? [h('p.count-yes', {}, `${yes} of ${roles.length} roles have said yes.`), h('ul.checks', {}, roles.map(ruleRow))] : errors.length ? null : h('p.empty', {}, 'Getting your team…'),
          removing === text ? h('div.gap', {}, h('p', {}, 'It leaves the setup text and the pinned notes, and tasks nobody has answered are closed. Agents that saved it keep following it until you announce something else.'), h('div.choices', {}, h(`button.dark#out-${n}`, {disabled:Boolean(busy), onclick:() => takeOut(text)}, busy === 'out ' + text ? 'Taking it out…' : 'Take it out'), h('button.outline', {onclick:() => { removing = ''; draw(); }}, 'Keep it')))
            : h('div.line', {}, untold ? h(`button.outline#tell-${n}`, {disabled:Boolean(busy), onclick:() => announce(text, 'tell ' + text)}, busy === 'tell ' + text ? 'Telling them…' : `Tell the ${untold === 1 ? 'one' : untold} who ${untold === 1 ? 'hasn’t' : 'haven’t'} been told`) : null, h(`button.link#remove-${n}`, {onclick:() => { removing = text; draw(); }}, 'Take out')));
      }),
      rules.length ? h('p.note', {}, 'An agent that doesn’t check by itself answers when you open it and say “Check Crosswalk”. A yes means it has read the rule. It doesn’t prove that it follows it.') : null));
  }

  function draw() {
    if (!nav) return;
    markSeen();
    const page = view === 'tasks' || everyone() ? view : `${group}/${topic}`;
    root.firstChild.dataset.view = view;
    drawNav();
    if (view === 'tasks') drawTasks();
    else if (view === 'roll') drawRoll();
    else if (view === 'rules') drawRules();
    else { if (shown !== page || !log) buildChat(); drawLog(); drawComposer(); }
    shown = page;
    paint(root.querySelector('.tabs'), h('button#tab-chat', {'aria-pressed':view === 'topics' || view === 'chat', onclick:() => go('topics')}, 'Chat'), h('button#tab-tasks', {'aria-pressed':view === 'tasks', onclick:() => go('tasks')}, 'Tasks', count(waiting(group), 'Needs you')), h('button#tab-roll', {'aria-pressed':view === 'roll', onclick:() => go('roll')}, 'Roll call'), h('button#tab-rules', {'aria-pressed':view === 'rules', onclick:() => go('rules')}, 'Rules'));
    const n = groups().reduce((sum, g) => sum + waiting(g), 0);
    document.title = `${n ? `(${n}) ` : ''}${view === 'tasks' ? 'Tasks' : view === 'roll' ? 'Roll call' : view === 'rules' ? 'Team rules' : '#' + topic} · openstaff`;
  }
  return {
    show(page, g, t) {
      const all = groups(), before = view + group + topic;
      view = page; group = all.includes(g) ? g : all.includes(group) ? group : all[0];
      const last = remember.get('topic', {})[group];
      topic = t && topicName(t) === t ? t : page === 'chat' || group !== g ? last ?? 'general' : topic;
      if (page !== 'chat' && !topicsOf(group).includes(topic) && now()) topic = 'general';
      if (page === 'chat') remember.set('topic', {...remember.get('topic', {}), [group]:topic});
      if (before !== view + group + topic) { oops = ''; sent = ''; picking = false; fixing = ''; rollNote = ''; copied = ''; removing = ''; }
      if (!nav) {
        nav = h('nav', {'aria-label':'Topics and tasks'}); main = h('main');
        root.replaceChildren(h('div.team', {}, nav, main, h('div.tabs', {role:'group', 'aria-label':'Pages'})));
        shown = '';
      }
      draw(); tickOver();
    },
    hide() { clearTimeout(timer); nav = main = log = box = null; shown = ''; }
  };
}
