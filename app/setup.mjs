import { h, svg, face, tick, alertMark, paint, api } from './dom.mjs';
import { plan, list, progress, stamp, setupText, newText, boardRules, boardRequest, teamFile } from './plan.mjs';
import { QUESTIONS, LONGEST, defaults, jobOf, withJob } from './jobs.mjs';

const STEPS = [['agents','Agents'], ['roles','Roles'], ['match','Match'], ['connect','Set up']];

export function setupScreen(root, app) {
  let step = '', role = '', agent = null, copied = '', boards = null, boardsError = '', keyDraft = '', keyNote = '', newKey = false, width = 0, group = 'Work', problem = '', editing = '';
  const drafts = {};   // Answers being changed, by role. They stay if you look at something else first.
  const save = async change => {
    app.team = {...app.team, ...change};
    draw();
    try { await api('team', app.team); problem = ''; } catch (error) { problem = 'Your last change wasn’t saved. ' + error.message; draw(); }
  };
  const go = next => { location.hash = '#/setup/' + next; };
  const watch = new ResizeObserver(() => { const next = root.querySelector('[data-measure]')?.clientWidth; if (next && Math.abs(next - width) > 1) { width = next; draw(); } });
  async function copy(text, name) {
    try { await navigator.clipboard.writeText(text); copied = name; } catch { copied = 'failed ' + name; }
    draw();
  }
  const copyButton = (text, name, label) => h('button.outline#copy-' + name, {onclick:() => copy(text, name)}, copied === name ? 'Copied' : copied === 'failed ' + name ? 'Select the text to copy it' : label);

  // Which of the four steps can be opened yet.
  const open = (name, p) => name === 'agents' || p.agents.length > 0 && (name === 'roles' || p.roles.length > 0);

  function pickCard(item, on, flip, picture) {
    return h('button.pick#pick-' + item.id.replace(/[^\w-]/g, '_'), {'aria-pressed':on, onclick:flip}, picture, h('span.grow', {}, h('b', {}, item.name), h('small', {}, item.about)), tick(on));
  }
  const badge = (a, size) => h('span.badge', {'aria-hidden':'true', style:{background:a.color, '--size':size + 'px'}}, a.mark);
  const flip = (key, id) => () => save({[key]:app.team[key].includes(id) ? app.team[key].filter(x => x !== id) : [...app.team[key], id]});

  function own(kind, label, hint, extra) {
    const key = kind === 'agents' ? 'moreAgents' : 'moreRoles';
    const add = () => {
      const field = root.querySelector('#own-' + kind), name = field.value.trim().replace(/\s+/g, ' ').slice(0, 40);
      if (!name) return field.focus();
      const p = plan(app.team), had = (kind === 'agents' ? p.allAgents : p.allRoles).find(x => x.name.toLowerCase() === name.toLowerCase()), id = had?.id ?? 'own-' + name.toLowerCase();
      field.value = '';
      save({[kind]:[...new Set([...app.team[kind], id])], ...(had ? {} : {[key]:[...app.team[key], {id, name, ...(kind === 'roles' ? {group} : {})}]})});
    };
    return h('div.own', {}, h('label', {for:'own-' + kind}, label), h('div.line', {},
      h('input#own-' + kind, {placeholder:hint, maxlength:40, autocomplete:'off', onkeydown:e => { if (e.key === 'Enter') add(); }}), extra, h('button.outline', {onclick:add}, 'Add')));
  }

  function agentsStep(p) {
    return [h('div.grid', {}, p.allAgents.map(a => pickCard(a, app.team.agents.includes(a.id), flip('agents', a.id), badge(a, 48)))), own('agents', 'Using something else?', 'Its name')];
  }
  function rolesStep(p) {
    return [['Work','Personal'].map(g => h('section', {}, h('h2', {}, g), h('div.grid', {}, p.allRoles.filter(r => r.group === g).map(r => pickCard(r, app.team.roles.includes(r.id), flip('roles', r.id), face(r, 44)))))),
      own('roles', 'Need a different role?', 'What it should do', h('select#own-group', {'aria-label':'Which team', onchange:e => { group = e.target.value; }}, ['Work','Personal'].map(g => h('option', {value:g, selected:g === group}, g))))];
  }
  function matchStep(p) {
    const picked = p.roles.find(r => r.id === role) ?? p.roles[0], host = p.agents.find(a => a.id === p.match[picked.id]);
    const w = width || 1072, slim = w < 560, lw = Math.round(slim ? w * .46 : Math.min(340, w * .36)), rw = Math.round(slim ? w * .4 : Math.min(340, w * .36));
    const height = Math.max(p.roles.length * 72, p.agents.length * 80), y = (i, n) => (i + .5) * height / n;
    const lines = p.roles.map((r, i) => {
      const at = p.agents.findIndex(a => a.id === p.match[r.id]), y1 = y(i, p.roles.length), y2 = y(at, p.agents.length), x1 = lw + 6, x2 = w - rw - 6, mid = (x1 + x2) / 2, on = r === picked;
      return svg('path', {d:`M${x1} ${y1}C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}`, stroke:p.agents[at].color, 'stroke-width':on ? 5 : 3, opacity:on ? 1 : .45});
    });
    return [h('p.say', {'aria-live':'polite'}, `${picked.name} is matched with ${host.name}. ${app.team.match[picked.id] === host.id ? 'You chose this.' : host.good}`),
      h('div.match', {'data-measure':'', style:{height:height + 'px'}},
        svg('svg', {width:w, height, 'aria-hidden':'true', class:'lines'}, ...lines),
        p.roles.map((r, i) => h('button.left#role-' + r.id.replace(/[^\w-]/g, '_'), {'aria-pressed':r === picked, style:{top:y(i, p.roles.length) - 30 + 'px', width:lw + 'px'}, onclick:() => { role = r.id; draw(); }}, face(r, 36), h('span.grow', {}, r.name))),
        p.agents.map((a, i) => { const count = p.rolesOf(a.id).length; return h('button.right#agent-' + a.id.replace(/[^\w-]/g, '_'), {'aria-label':`Give ${picked.name} to ${a.name}`, class:a === host ? 'right on' : 'right', style:{top:y(i, p.agents.length) - 32 + 'px', width:rw + 'px', '--tone':a.color}, onclick:() => { role = picked.id; save({match:{...app.team.match, [picked.id]:a.id}}); }},
          badge(a, 36), h('span.grow', {}, h('b', {}, a.name), h('small', {}, count === 0 ? 'None yet' : count === 1 ? '1 role' : count + ' roles'))); })),
      p.mixed.length ? h('p.warn', {}, `${list(p.mixed.map(a => a.name))} ${p.mixed.length > 1 ? 'have' : 'has'} both work and personal roles, so private details could turn up in work answers. Move one if that matters to you.`) : null];
  }

  const linked = p => app.key && p.groups.every(g => app.team.boards[g]);
  function connectStep(p) {
    const {crew} = p, n = crew.length, {state, ready:all} = progress(app.team);
    const fin = agent === 'openstaff' || agent === null && all, now = fin ? null : crew.find(a => a.id === agent) ?? crew.find(a => state[a.id] !== 'ready') ?? crew[0];
    const w = width || 640, tight = w < 520, rowsCount = Math.ceil(n / 2), many = n > 5, height = tight ? rowsCount * 130 + 130 : n > 7 ? 780 : many ? 620 : 520, cx = w / 2, cy = tight ? rowsCount * 65 + 6 : height / 2 - 10, rx = w / 2 - 58, ry = height / 2 - 72, you = height - 62;
    const seat = i => {
      if (tight) return {x:i % 2 ? w - 54 : 54, y:Math.floor(i / 2) * 130 + 44};
      const from = many ? 168 : 188, sweep = many ? 204 : 164, turn = (n > 1 ? from + i * sweep / (n - 1) : 270) * Math.PI / 180;
      return {x:cx + rx * Math.cos(turn), y:cy + ry * Math.sin(turn)};
    };
    const spokes = on => crew.map((a, i) => ({a, at:seat(i)})).filter(x => (state[x.a.id] !== 'new') === on).map(x => `M${x.at.x} ${x.at.y}L${cx} ${cy}`).join('') + (Boolean(linked(p)) === on ? `M${cx} ${you}L${cx} ${cy}` : '') || 'M0 0';
    const node = (id, x, y, label, picture, extra, on, state) => h('button.seat#seat-' + id.replace(/[^\w-]/g, '_'), {'aria-pressed':on, 'aria-label':`${label}${{ready:', ready', old:', needs new text'}[state] ?? ''}`, style:{left:x + 'px', top:y + 'px'}, onclick:() => { agent = id; editing = ''; copied = ''; draw(); }},
      h('span.stand', {}, picture, state === 'ready' ? tick(true) : state === 'old' ? alertMark() : null), h('b', {}, label), extra);
    return [h('div.connect', {},
      h('div.room', {'data-measure':'', style:{height:height + 'px'}},
        svg('svg', {width:w, height, 'aria-hidden':'true', class:'lines'}, svg('path', {d:spokes(false), stroke:'#a9b5c6', 'stroke-width':2, 'stroke-dasharray':'2 7'}), svg('path', {d:spokes(true), stroke:'#167350', 'stroke-width':3.5}), svg('ellipse', {cx, cy, rx:tight ? 48 : rx * .5, ry:tight ? rowsCount * 50 : ry * .42, fill:'#dfe9f3'})),
        h('div.hub', {style:{left:cx + 'px', top:cy + 'px'}}, h('b', {}, 'Crosswalk'), h('small', {}, p.groups.length > 1 ? 'Work and Personal' : p.groups[0] + ' board')),
        crew.map((a, i) => { const at = seat(i); return node(a.id, at.x, at.y, a.name, badge(a, 56), h('span.faces', {}, p.rolesOf(a.id).slice(0, 4).map(r => face(r, 22))), a === now, state[a.id]); }),
        node('openstaff', cx, you, 'You', face('you', 56), null, fin, linked(p) ? 'ready' : 'new')),
      fin ? openstaffPanel(p) : p.rolesOf(now.id).some(r => r.id === editing) ? jobPanel(p, now) : state[now.id] === 'old' ? updatePanel(p, now) : agentPanel(p, now))];
  }
  const numbered = steps => h('ol.steps', {}, steps.filter(Boolean).map((s, i) => h('li', {}, h('span.num', {'aria-hidden':'true'}, i + 1), h('div.grow', {}, h('div', {}, h('b', {}, s.title), h('br'), s.body), s.more))));
  const pasteBox = (text, name, label) => [h('div.paste', {tabindex:0, 'data-keep':'paste-' + name, role:'region', 'aria-label':'Text to paste'}, text), copyButton(text, name, label)];

  // What each of the agent's roles will do. The answers are filled in, so nobody has to open this.
  function jobRows(p, now) {
    const mine = p.rolesOf(now.id);
    return h('div.jobs', {}, h('p', {}, `openstaff wrote ${mine.length > 1 ? 'job descriptions' : 'a job description'} for you. Use ${mine.length > 1 ? 'them as they are' : 'it as it is'}, or change anything you like.`),
      mine.map(r => { const n = Object.keys(app.team.jobs?.[r.id] ?? {}).length; return h('button.job#edit-' + r.id.replace(/[^\w-]/g, '_'), {'aria-label':'Change what ' + r.name + ' does', onclick:() => { agent = now.id; editing = r.id; copied = ''; draw(); root.querySelector('#job-mission')?.focus(); }},
        face(r, 36), h('span.grow', {}, h('b', {}, r.name), h('small', {}, drafts[r.id] ? 'You have unsaved changes' : n ? `${n} ${n === 1 ? 'answer' : 'answers'} changed by you` : jobOf(app.team, r).mission)), h('span.change', {'aria-hidden':'true'}, 'Change')); }));
  }
  function jobPanel(p, now) {
    const r = p.roles.find(r => r.id === editing), usual = defaults(r), answers = drafts[r.id] ?? jobOf(app.team, r);
    const close = () => { editing = ''; delete drafts[r.id]; };
    return h('section.panel', {'aria-label':'What ' + r.name + ' does'}, h('div', {}, h('h2', {}, 'What ' + r.name + ' does'), h('p.quiet', {}, `Write it the way you’d say it to ${now.name}. Leave an answer empty to use ours.`)),
      QUESTIONS.map(([id, label, question]) => h('div.answer', {}, h('label', {for:'job-' + id}, label), h('small', {id:'about-' + id}, question + (id === 'schedule' ? ` openstaff can’t start an agent, so also set this in ${now.name} if it can run by itself.` : '')),
        h('textarea#job-' + id, {rows:2, maxlength:LONGEST, 'aria-describedby':'about-' + id, placeholder:usual[id], value:answers[id], oninput:e => { drafts[r.id] = {...(drafts[r.id] ?? answers), [id]:e.target.value}; }}))),
      h('button.go#save-job', {onclick:() => { const jobs = withJob(app.team, r, drafts[r.id] ?? answers); close(); save({jobs}); }}, 'Save'),
      h('div.line', {}, h('button.outline', {onclick:() => { close(); draw(); }}, 'Cancel'),
        h('button.outline', {onclick:() => { drafts[r.id] = usual; draw(); }}, 'Use our answers')));
  }

  const keeper = p => p.crew.find(a => a.id === 'dot') ?? p.crew[0];   // Who gets the board rules.
  // For an agent that's already on the team, but has text that no longer matches your setup.
  function updatePanel(p, now) {
    return h('section.panel', {'aria-label':'Update ' + now.name}, h('div', {}, h('h2', {}, 'Update ' + now.name), h('p.quiet', {}, list(p.rolesOf(now.id).map(r => r.name)))),
      h('p.warn', {}, `The setup text for ${now.name} has changed since you pasted it. Until you paste the new one, it works from the old one.`),
      numbered([{title:'Give it the new text', body:`Paste this into ${now.place.replace(/^a new /, 'its ')}. It replaces the old text.`, more:pasteBox(newText(app.team, now), 'setup', 'Copy new text')},
        now === keeper(p) ? {title:'Give it the board rules again', body:'They name everyone who can use your board, so they may have changed too.', more:pasteBox(boardRules(app.team), 'rules', 'Copy board rules')} : null]),
      h('button.go#ready', {onclick:() => { agent = null; copied = ''; save({done:{...app.team.done, [now.id]:stamp(app.team, now)}}); }}, `${now.name} has the new text`), jobRows(p, now));
  }

  function agentPanel(p, now) {
    const mine = p.rolesOf(now.id), isDone = Boolean(app.team.done[now.id]), text = setupText(app.team, now), request = boardRequest(app.team), noBoards = p.groups.some(g => !app.team.boards[g]);
    return h('section.panel', {'aria-label':'Set up ' + now.name}, h('div', {}, h('h2', {}, 'Set up ' + now.name), h('p.quiet', {}, list(mine.map(r => r.name)))), jobRows(p, now),
      numbered([{title:'Connect it to Crosswalk', body:now.connect},
        now === p.crew[0] && noBoards ? {title:`Ask it to make your ${p.groups.length > 1 ? 'boards' : 'board'}`, body:'Skip this if you already have them. Plain names like “work” are usually taken.', more:pasteBox(request, 'request', 'Copy request')} : null,
        {title:`Give it its ${mine.length > 1 ? 'roles' : 'role'}`, body:`Paste this into ${now.place}.`, more:pasteBox(text, 'setup', 'Copy setup text')},
        {title:'Check that it worked', body:'Ask: “What are your roles, and which boards can you see?”'}]),
      h('button.go#ready', {class:isDone ? 'go again' : 'go', onclick:() => { const after = {...app.team.done, [now.id]:isDone ? false : stamp(app.team, now)}; agent = isDone ? now.id : null; copied = ''; save({done:after}); }}, isDone ? `Set up ${now.name} again` : `${now.name} is ready`));
  }

  async function findBoards() {
    boards = null; boardsError = '';
    try { boards = (await api('boards')).boards; } catch (error) { boards = []; boardsError = error.message; }
    // Suggest a board only when its description makes it clear.
    const p = plan(app.team), guess = Object.fromEntries(p.groups.filter(g => !app.team.boards[g]).map(g => [g, boards.filter(b => new RegExp(`\\b${g}\\b`, 'i').test(b.about))]).filter(([, found]) => found.length === 1).map(([g, found]) => [g, found[0].name]));
    if (Object.keys(guess).length && new Set(Object.values(guess)).size === Object.keys(guess).length && !Object.values(guess).some(b => Object.values(app.team.boards).includes(b))) return save({boards:{...app.team.boards, ...guess}});
    draw();
  }
  async function saveKey() {
    if (!keyDraft.trim()) return root.querySelector('#key')?.focus();
    keyNote = 'Checking the key…'; draw();
    try { await api('key', {key:keyDraft.trim()}); app.key = true; keyDraft = ''; keyNote = ''; newKey = false; findBoards(); }
    catch (error) { keyNote = error.message; draw(); }
  }
  function openstaffPanel(p) {
    const showKey = !app.key || newKey, rules = boardRules(app.team), ask = keeper(p);
    if (app.key && boards === null && !boardsError && !openstaffPanel.asked) { openstaffPanel.asked = true; findBoards(); }
    const choose = g => h('label.choose', {}, g, h('select#board-' + g, {onchange:e => { const next = {...app.team.boards}; if (e.target.value) next[g] = e.target.value; else delete next[g]; save({boards:next}); }},
      h('option', {value:''}, boards === null ? 'Looking for your boards…' : 'Choose a board'), [...new Set([...(boards ?? []).map(b => b.name), ...(app.team.boards[g] ? [app.team.boards[g]] : [])])].map(name => h('option', {value:name, selected:app.team.boards[g] === name}, name))));
    const twice = p.groups.length > 1 && app.team.boards.Work && app.team.boards.Work === app.team.boards.Personal;
    return h('section.panel', {'aria-label':'Connect openstaff'}, h('div', {}, h('h2', {}, 'Connect openstaff'), h('p.quiet', {}, 'So team chat can show your boards and send what you type')),
      numbered([
        {title:'Give openstaff a key', body:showKey ? ['Open ', h('a', {href:'https://crosswalk.to/keys', target:'_blank', rel:'noreferrer noopener'}, 'crosswalk.to/keys'), ' and make a full-access key named openstaff. It’s saved only on this computer.'] : 'Your key is saved on this computer.',
          more:showKey ? [h('div.line', {}, h('input#key', {type:'password', autocomplete:'off', 'aria-label':'Crosswalk key', placeholder:'Paste the key', value:keyDraft, oninput:e => { keyDraft = e.target.value; }, onkeydown:e => { if (e.key === 'Enter') saveKey(); }}), h('button.outline', {onclick:saveKey}, 'Save')), h('p.note', {'aria-live':'polite'}, keyNote)]
            : app.demo ? null : h('button.link', {onclick:() => { newKey = true; draw(); }}, 'Use a different key')},
        {title:`Choose your ${p.groups.length > 1 ? 'boards' : 'board'}`, body:p.groups.length > 1 ? 'Pick the Crosswalk board for each team.' : 'Pick the Crosswalk board your team uses.',
          more:app.key ? [p.groups.map(choose), twice ? h('p.warn', {}, 'Work and Personal use the same board, so every agent sees both.') : null, boardsError ? h('p.warn', {}, boardsError) : null, h('button.link', {onclick:findBoards}, 'Look for new boards')] : h('p.note', {}, 'Your boards show up here once the key is saved.')},
        {title:p.groups.length > 1 ? 'Keep the boards apart' : 'Keep the board to your team', body:`Paste this to ${ask.name}. Until you do, every agent on your account can read ${p.groups.length > 1 ? 'both boards' : 'the board'}.`, more:pasteBox(rules, 'rules', 'Copy board rules')}]),
      linked(p) ? h('a.go', {href:'#/chat'}, 'Open team chat') : null);
  }

  function draw() {
    const p = plan(app.team);
    if (!open(step, p)) step = p.agents.length ? 'roles' : 'agents';
    const at = STEPS.findIndex(s => s[0] === step), next = STEPS[at + 1], {old, left, ready} = progress(app.team), n = p.crew.length;
    const [title, sub] = {agents:['Which agents do you have?', 'Pick the ones you already pay for or use.'], roles:['What do you want them to do?', 'Pick a few roles to start. You can add more later.'],
      match:['Who does what?', 'We’ve suggested a match. Tap a role, then tap the agent that should do it.'],
      connect:old.length ? [`${list(old.map(a => a.name))} ${old.length > 1 ? 'need' : 'needs'} new text`, 'You changed your team, or openstaff changed its wording. Paste the new text into each one marked in yellow.'] : ready ? [linked(p) ? 'Your team is ready' : 'One last step', 'All of your agents are set up. Tap one to see its setup again.'] : ['Set up each agent', `${n - left} of ${n} ready. Each line turns green as an agent joins the team.`]}[step];
    const nextLabel = {agents:p.agents.length ? 'Choose roles' : 'Pick at least one agent', roles:p.roles.length ? 'Match roles to agents' : 'Pick at least one role', match:old.length ? `Update ${left} ${left === 1 ? 'agent' : 'agents'}` : `Set up ${n} ${n === 1 ? 'agent' : 'agents'}`}[step];
    paint(root, h('div.setup', {'data-keep':'setup'}, h('header', {}, h('a.brand', {href:linked(p) ? '#/chat' : '#/setup/agents'}, 'openstaff'),
        h('nav', {'aria-label':'Steps'}, STEPS.map(([id, label]) => h('button#step-' + id, {disabled:!open(id, p), 'aria-current':id === step ? 'step' : null, onclick:() => go(id)}, label)))),
      h('main', {}, app.demo ? h('p.say', {}, 'This is the demo. The team is made up, and changes are gone when you stop the app.') : null, problem ? h('p.warn', {role:'alert'}, problem) : null,
        h('div', {}, h('h1', {tabindex:-1}, title), h('p.sub', {}, sub)),
        {agents:agentsStep, roles:rolesStep, match:matchStep, connect:connectStep}[step](p),
        h('div.foot', {}, at > 0 ? h('button.outline.big', {onclick:() => go(STEPS[at - 1][0])}, 'Back') : null,
          next ? h('button.dark.big#next', {disabled:!open(next[0], p), onclick:() => go(next[0])}, nextLabel) : copyButton(teamFile(app.team), 'team', 'Copy team file'),
          !next && linked(p) ? h('a.dark.big', {href:'#/chat'}, 'Open team chat') : null))));
    watch.disconnect();
    const box = root.querySelector('[data-measure]');
    if (box) watch.observe(box);
  }
  openstaffPanel.asked = false;
  return {
    show(path) {
      const next = STEPS.some(s => s[0] === path) ? path : path === 'openstaff' ? 'connect' : 'agents';
      if (path === 'openstaff') agent = 'openstaff'; else if (next !== step) { agent = null; editing = ''; }
      const moved = next !== step; step = next; width = 0; copied = '';
      document.title = 'Team setup · openstaff';
      draw();
      if (moved) { scrollTo(0, 0); root.querySelector('h1')?.focus({preventScroll:true}); }
    },
    hide() { agent = null; editing = ''; watch.disconnect(); }
  };
}
