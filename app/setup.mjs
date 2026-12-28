import { plainName } from './catalog.mjs';
import { h, svg, face, icon, tick, alertMark, paint, api } from './dom.mjs';
import { plan, list, progress, standing, textsFor, wasShared, withDone, setupText, newText, boardRules, boardRequest, missing, suggestBoards, teamFile } from './plan.mjs';
import { gaps, needsNumber, toAsk } from './check.mjs';
import { QUESTIONS, LONGEST, defaults, jobOf, withJob } from './jobs.mjs';

const STEPS = [['agents','Agents'], ['roles','Roles'], ['match','Match'], ['connect','Set up']];

export function setupScreen(root, app) {
  let step = '', role = '', agent = null, copied = '', boards = null, boardsError = '', keyDraft = '', keyNote = '', newKey = false, width = 0, group = 'Work', problem = '', editing = '', part = '', making = '', makeNote = '', shown = false, saving = 0, access = null, accessFor = '', accessError = '', applying = false, applied = null, asking = false, askNote = '', leave = {}, oldBoards = null, fresh = false;
  const drafts = {};   // Answers being changed, by role. They stay if you look at something else first.
  const save = async change => {
    app.team = {...app.team, ...change}; saving++;
    draw();
    try { await api('team', app.team); problem = ''; } catch (error) { problem = 'Your last change wasn’t saved. ' + error.message; }
    saving--;
    if (problem || step === 'connect') draw();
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
      const field = root.querySelector('#own-' + kind), name = plainName(field.value).slice(0, 40).trim();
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
  // The list runs in the order you do things: your boards, each agent, then the final check. What's open shows beside its row, or under it on a phone.
  const opened = p => agent ?? (progress(app.team).ready ? 'check' : waiting(app.team)[0]?.id ?? p.crew[0].id);
  function openRow(id) {
    agent = id; editing = ''; copied = ''; part = '';
    draw(); bring();
  }
  // After a long panel closes, start at the top of the next one.
  function bring() {
    const row = root.querySelector('.seat[aria-pressed=true]'), panel = root.querySelector('.panel');
    if (!row || !panel) return;
    const top = panel.getBoundingClientRect().top > row.getBoundingClientRect().bottom - 1 ? row : panel, at = top.getBoundingClientRect().top;
    if (at < 0 || at > innerHeight * .7) top.scrollIntoView({block:'start'});
  }
  function connectStep(p) {
    const {crew} = p, {state} = progress(app.team), at = opened(p), now = crew.find(a => a.id === at), final = finalCheck(p);
    const row = (id, picture, label, about, mark) => h('button.seat#seat-' + id.replace(/[^\w-]/g, '_'), {'aria-pressed':id === at, 'aria-label':`${label}${{ready:', ready', old:', needs new text', part:', some roles still to set up', due:', needs you'}[mark] ?? ''}`, onclick:() => openRow(id)},
      picture, h('span.grow', {}, h('b', {}, label), h('small', {}, about)), mark === 'ready' ? tick(true) : mark === 'old' || mark === 'due' ? alertMark() : tick(false));
    const about = a => { const texts = textsFor(app.team, a), done = texts.filter(t => standing(app.team, a, t) === 'ready').length; return state[a.id] === 'old' ? 'Needs new text' : state[a.id] === 'part' ? `${done} of ${texts.length} roles set up` : p.rolesOf(a.id).map(r => r.name).join(', '); };
    const rows = [['openstaff', row('openstaff', face('you', 40), 'Your boards', linked(p) ? list(p.groups) : 'Start here', linked(p) ? 'ready' : 'new')],
      ...crew.map(a => [a.id, row(a.id, badge(a, 40), a.name, about(a), state[a.id])]),
      ['check', row('check', h('span.badge.final', {'aria-hidden':'true', style:{'--size':'40px'}}, icon('tasks', 22)), 'Final check', final.say, final.mark)]];
    const panel = at === 'openstaff' ? boardsPanel(p) : !now ? checkPanel(p) : p.rolesOf(now.id).some(r => r.id === editing) ? jobPanel(p, now) : standing(app.team, now, current(now)) === 'old' ? updatePanel(p, now) : agentPanel(p, now);
    return h('div.connect', {style:{'--rows':rows.length}}, rows.map(([id, button]) => [button, id === at || id === 'check' && at !== 'openstaff' && !now ? panel : null]));
  }
  const head = (picture, title, about) => h('div.head', {}, picture, h('div.grow', {}, h('h2', {}, title), h('p.quiet', {}, about)));
  // A finished step gets a green check in place of its number.
  const numbered = steps => h('ol.steps', {}, steps.filter(Boolean).map((s, i) => h('li', {}, s.done ? tick(true, 26) : h('span.num', {'aria-hidden':'true'}, i + 1), h('div.grow', {}, h('div', {}, h('b', {}, s.title), s.body ? [h('br'), s.body] : null), s.more))));
  const pasteBox = (text, name, label, more = null) => [h('div.paste', {tabindex:0, 'data-keep':'paste-' + name, role:'region', 'aria-label':'Text to paste'}, text), h('div.row', {}, copyButton(text, name, label), more)];

  // “Open crosswalk.to/keys, …” gets a link. Other addresses are for typing into an app, so they stay as text.
  const withLink = text => text.split(/(?<=^Open )([\w.-]+\/[\w/-]+)/).map((part, i) => i % 2 ? h('a', {href:'https://' + part, target:'_blank', rel:'noreferrer noopener'}, part) : part);

  // What each of the agent's roles will do. The answers are filled in, so nobody has to open this.
  const jobNote = r => { const n = Object.keys(app.team.jobs?.[r.id] ?? {}).length; return drafts[r.id] ? 'You have unsaved changes' : n ? `${n} ${n === 1 ? 'answer' : 'answers'} changed by you` : jobOf(app.team, r).mission; };
  const editJob = (now, r) => () => { agent = now.id; editing = r.id; copied = ''; draw(); root.querySelector('#job-mission')?.focus({preventScroll:true}); bring(); };
  const jobRows = (p, now) => h('div.jobs', {}, p.rolesOf(now.id).map(r => h('button.job#edit-' + r.id.replace(/[^\w-]/g, '_'), {'aria-label':'Change what ' + r.name + ' does', onclick:editJob(now, r)},
    face(r, 36), h('span.grow', {}, h('b', {}, r.name), h('small', {}, jobNote(r))), h('span.change', {'aria-hidden':'true'}, 'Change'))));
  const jobLink = (now, r) => h('button.link#edit-' + r.id.replace(/[^\w-]/g, '_'), {onclick:editJob(now, r)}, `Change what ${r.name} does`);
  function jobPanel(p, now) {
    const r = p.roles.find(r => r.id === editing), usual = defaults(r), answers = drafts[r.id] ?? jobOf(app.team, r);
    const close = () => { editing = ''; delete drafts[r.id]; };
    return h('section.panel', {'aria-label':'What ' + r.name + ' does'}, head(face(r, 48), 'What ' + r.name + ' does', `Write it the way you’d say it to ${now.name}. Leave an answer empty to use ours.`),
      QUESTIONS.map(([id, label, question]) => h('div.answer', {}, h('label', {for:'job-' + id}, label), h('small', {id:'about-' + id}, question + (id === 'schedule' ? ` openstaff can’t start an agent, so also set this in ${now.name} if it can run by itself.` : '')),
        h('textarea#job-' + id, {rows:2, maxlength:LONGEST, 'aria-describedby':'about-' + id, placeholder:usual[id], value:answers[id], oninput:e => { drafts[r.id] = {...(drafts[r.id] ?? answers), [id]:e.target.value}; }}))),
      h('button.go#save-job', {onclick:() => { const jobs = withJob(app.team, r, drafts[r.id] ?? answers); close(); save({jobs}); bring(); }}, 'Save'),
      h('div.row', {}, h('button.outline', {onclick:() => { close(); draw(); bring(); }}, 'Cancel'),
        h('button.link', {onclick:() => { drafts[r.id] = usual; draw(); }}, 'Use our answers')));
  }

  // The text being looked at. An agent with separate chats has one for each role, and starts at the first that still needs you.
  function current(now) {
    const texts = textsFor(app.team, now);
    return texts.find(t => t.key === part) ?? texts.find(t => standing(app.team, now, t) !== 'ready') ?? texts[0];
  }
  function pickText(now) {
    const texts = textsFor(app.team, now), open = current(now);
    return texts.length < 2 ? null : h('div.texts', {role:'group', 'aria-label':'Which role'}, texts.map(t => { const state = standing(app.team, now, t); return h('button#text-' + t.role.id.replace(/[^\w-]/g, '_'), {'aria-pressed':t.key === open.key, 'aria-label':t.role.name + ({ready:', ready', old:', needs new text'}[state] ?? ''), onclick:() => { agent = now.id; part = t.key; copied = ''; draw(); }},
      face(t.role, 36), h('span.grow', {}, h('b', {}, t.role.name), h('small', {}, jobNote(t.role))), state === 'old' ? alertMark(22) : tick(state === 'ready', 22)); }));
  }
  // After a text is pasted, stay with this agent while any of its roles still needs one. Then go to the next agent, and to You at the end.
  function pasted(now, text) {
    const done = withDone(app.team, now, text), left = textsFor(app.team, now).some(t => standing({...app.team, done}, now, t) !== 'ready');
    agent = left ? now.id : waiting({...app.team, done})[0]?.id ?? null; part = ''; copied = '';
    save({done}); bring();
  }
  const waiting = team => { const {state} = progress(team); return plan(team).crew.filter(a => state[a.id] !== 'ready'); };
  const ownPlace = (now, text, many) => now.place.replace(/^a new /, many ? text.role.name + '’s ' : 'its ');

  // For an agent that's already on the team, but has text that no longer matches your setup.
  function updatePanel(p, now) {
    const texts = textsFor(app.team, now), many = texts.length > 1, text = current(now), who = many ? text.role.name : now.name, shared = wasShared(app.team, now, text);
    return h('section.panel', {'aria-label':'Update ' + now.name}, head(badge(now, 48), 'Update ' + now.name, p.rolesOf(now.id).map(r => r.name).join(', ')),
      h('p.warn', {}, shared ? `Each role now gets its own ${now.space} in ${now.name}, with only its own text. Before, one text covered them all.` : `The setup text for ${who} has changed since you pasted it. Until you paste the new one, it works from the old one.`), pickText(now),
      h('div.step', {}, h('p', {}, shared ? `Paste this into a ${now.space} that’s only for ${who}. Make a new one if it doesn’t have its own yet.` : `Paste this into ${ownPlace(now, text, many)}. It replaces the old text.`), pasteBox(newText(app.team, now, text.role), 'setup', 'Copy new text', many ? jobLink(now, text.role) : null)),
      h('button.go#ready', {onclick:() => pasted(now, text)}, `${who} has the new text`), many ? null : jobRows(p, now));
  }

  function agentPanel(p, now) {
    const mine = p.rolesOf(now.id), roles = mine.map(r => r.name).join(', '), many = textsFor(app.team, now).length > 1, text = current(now), who = many ? text.role.name : now.name, words = setupText(app.team, now, text.role);
    // Already set up: only what you might come back for.
    if (standing(app.team, now, text) === 'ready') return h('section.panel', {'aria-label':now.name}, head(badge(now, 48), now.name, roles), many ? pickText(now) : jobRows(p, now),
      h('div.step', {}, h('p', {}, `This is the text ${who} has now.`), pasteBox(words, 'setup', 'Copy text', [many ? jobLink(now, text.role) : null, h('button.link#ready', {onclick:() => { agent = now.id; part = text.key; copied = ''; save({done:withDone(app.team, now, text, false)}); bring(); }}, `Set up ${who} again`)])));
    return h('section.panel', {'aria-label':'Set up ' + now.name}, head(badge(now, 48), 'Set up ' + now.name, roles),
      numbered([{title:'Connect it to Crosswalk', body:withLink(now.connect)},
        many ? null : {title:mine.length > 1 ? 'Look over its jobs' : 'Look over its job', body:`openstaff wrote ${mine.length > 1 ? 'these' : 'this'} for you. Use ${mine.length > 1 ? 'them as they are' : 'it as it is'}, or change anything you like.`, more:jobRows(p, now)},
        {title:many ? `Give each role its own ${now.space}` : `Give it its ${mine.length > 1 ? 'roles' : 'role'}`, body:many ? 'Do them one at a time. openstaff wrote each text, and you can change what a role does.' : `Paste this into ${now.place}.`,
          more:[many ? [pickText(now), h('p', {}, `For ${who}, paste this into ${now.place}.`)] : null, pasteBox(words, 'setup', many ? `Copy text for ${who}` : 'Copy setup text', many ? jobLink(now, text.role) : null)]},
        linked(p) ? null : {title:'Check that it worked', body:many ? `In that ${now.space}, ask: “What is your role, and which board do you use?”` : 'Ask: “What are your roles, and which boards can you see?”'}]),
      h('button.go#ready', {onclick:() => pasted(now, text)}, `${who} is ready`));
  }

  async function findBoards() {
    boards = null; boardsError = '';
    try { boards = (await api('boards')).boards; } catch (error) { boards = []; boardsError = error.message; }
    const guess = boardsError ? {} : suggestBoards(app.team, boards);
    if (Object.keys(guess).length) return save({boards:{...app.team.boards, ...guess}});
    draw();
  }
  // Makes a private board for each team that has none, one at a time, and chooses it.
  async function makeBoards() {
    makeNote = '';
    try {
      for (const g of missing(app.team)) {
        making = g; draw();
        const {name} = await api('make', {group:g});
        await save({boards:{...app.team.boards, [g]:name}});
      }
      making = ''; findBoards();
    } catch (error) { making = ''; makeNote = error.message; draw(); }
  }
  // Makes a new board for every team and switches to them together. The ones you had stay on Crosswalk.
  async function newBoards() {
    makeNote = '';
    oldBoards ??= [...new Set([...boards.map(b => b.name), ...Object.values(app.team.boards)])];   // Kept if a try fails, so the next one finds what it made.
    const made = {};
    try {
      for (const g of plan(app.team).groups) { making = g; draw(); made[g] = (await api('make', {group:g, old:oldBoards})).name; }
      making = ''; oldBoards = null;
      await save({boards:{...app.team.boards, ...made}}); findBoards();
    } catch (error) { making = ''; makeNote = error.message + ' You’re still using the same boards.'; draw(); }
  }
  async function saveKey() {
    if (!keyDraft.trim()) return root.querySelector('#key')?.focus();
    keyNote = 'Checking the key…'; draw();
    try { await api('key', {key:keyDraft.trim()}); app.key = true; keyDraft = ''; keyNote = ''; newKey = false; boardsPanel.asked = true; accessFor = ''; }
    catch (error) { keyNote = error.message; return draw(); }
    await findBoards();
    // Make what's missing, unless you have other boards. One of those may be the right one, so you choose.
    if (!boardsError && missing(app.team).length && boards.every(b => Object.values(app.team.boards).includes(b.name))) await makeBoards();
  }
  // Who has joined, and who can use each board. Asked again when your team, boards or what you've pasted changes.
  const accessKey = () => JSON.stringify([app.team.boards, app.team.agents, app.team.roles, app.team.match, app.team.done]);
  const oneBoard = p => p.groups.length > 1 && app.team.boards.Work === app.team.boards.Personal;
  // What the last row and the heading say. The team only counts as ready once Crosswalk shows it.
  function finalCheck(p) {
    if (!linked(p) || !progress(app.team).ready) return {say:'After your agents', mark:'new'};
    if (oneBoard(p)) return {say:'Work and Personal use the same board', mark:'due'};
    if (accessError) return {say:'Couldn’t reach your boards', mark:'due'};
    if (!access) return {say:'Checking…', mark:'new'};
    const {roles, boards} = access, out = roles.filter(r => !r.joined).length, right = roles.filter(r => r.asked === 'done' && !gaps(r).length).length;
    if (out) return {say:`${out} of ${roles.length} roles ${out === 1 ? 'hasn’t' : 'haven’t'} joined yet`, mark:'due'};
    if (!boards.every(b => b.apart)) return {say:`${boards.length > 1 ? 'Your boards aren’t' : 'Your board isn’t'} limited to your team yet`, mark:'due'};
    return right < roles.length ? {say:`${right} of ${roles.length} roles have confirmed`, mark:'due'} : {say:`All ${roles.length} roles confirmed`, mark:'ready'};
  }
  async function findAccess(quiet = false) {
    const asked = accessFor = accessKey();
    if (!quiet) { access = null; applied = null; askNote = ''; }
    accessError = '';
    try {
      const found = await api('access');
      if (asked !== accessFor) return;
      access = found; // A quiet look keeps the boxes the way you left them.
      leave = Object.fromEntries(found.boards.map(b => [b.group, quiet && leave[b.group] ? leave[b.group].filter(x => b.others.includes(x)) : b.made && !b.apart ? [...b.others] : []]));
    } catch (error) { if (asked !== accessFor) return; accessError = error.message; }
    draw();
  }
  async function keepApart() {
    applying = true; accessError = ''; draw();
    try { applied = await api('apart', {leave}); applying = false; return findAccess(true); } catch (error) { accessError = error.message; }
    applying = false; draw();
  }
  async function rollCall() {
    asking = true; askNote = ''; draw();
    try {
      const {asked, missed} = await api('check', {});
      askNote = `Asked ${asked} ${asked === 1 ? 'role' : 'roles'}.${missed.length ? ` Crosswalk couldn’t reach ${list(missed)}, so paste the setup text there again.` : ''} Give them a few minutes, then look for answers.`;
      asking = false; return findAccess(true);
    } catch (error) { askNote = error.message; }
    asking = false; draw();
  }
  // In the final check: each board gets its own agents.
  function apartStep(p) {
    const several = p.groups.length > 1, title = several ? 'Keep the boards apart' : 'Keep the board to your team', them = several ? 'both boards' : 'the board', again = h('button.link#check-access', {onclick:() => { findAccess(); draw(); }}, 'Check again'), pair = button => h('div.row', {}, button, again);
    if (!linked(p)) return {title, body:`One button here does it, once you’ve chosen your ${several ? 'boards' : 'board'} and your agents have joined.`};
    if (oneBoard(p)) return {title, body:'Choose two different boards first.'};
    const joined = () => list(applied.waiting.map(w => w.label));
    const refused = applied?.refused.length ? h('p.warn', {role:'alert'}, applied.refused.map(r => `${r.label} didn’t get its own number. Crosswalk said: ${r.said}`).join(' ')) : null;
    if (applied) return {title, done:!applied.waiting.length && !refused, body:applied.waiting.length ? `Done for the roles that have joined. Come back once ${joined()} ${applied.waiting.length > 1 ? 'are on Crosswalk with their own numbers' : 'is on Crosswalk with its own number'}, and press it again to keep other agents out too.` : `Done. ${several ? 'Each board is' : 'The board is'} now limited to the agents you chose. It can take a minute to start working.`, more:[refused, again]};
    const failed = accessError ? [h('p.warn', {role:'alert'}, accessError), h('p.note', {}, 'You can also paste this into any agent that’s connected to Crosswalk.'), pasteBox(boardRules(app.team), 'rules', 'Copy request')] : null;
    if (!access) return {title, body:failed ? null : 'Checking who has joined…', more:failed ? [failed, again] : null};
    const sharing = access.roles.filter(needsNumber), late = access.waiting.filter(w => !sharing.some(r => r.label === w.label)), button = (label = title) => h('button.outline#keep-apart', {disabled:applying, onclick:keepApart}, applying ? 'Changing it on Crosswalk…' : label);
    if (late.length) return {title, body:late.length === access.roles.length ? 'None of your roles have joined Crosswalk yet. Set up your agents first.' : `This can already limit each role that has joined to ${several ? 'its own board' : 'your board'}, and no other board on your account. Other agents on your account are kept out once everyone has joined.`, more:[
      late.length < access.roles.length ? h('p.note#late', {}, `Not on Crosswalk yet: ${list(late.map(w => w.label))}.`) : null, failed, pair(late.length < access.roles.length ? button() : null)]};
    const all = access.boards.every(b => b.apart), losing = access.boards.reduce((n, b) => n + leave[b.group].length, 0);
    const choice = b => b.others.length ? h('fieldset.others', {}, h('legend', {}, `Also on your ${b.group} board`), b.others.map((name, i) => h('label', {}, h(`input#other-${b.group}-${i}`, {type:'checkbox', checked:!leave[b.group].includes(name), onchange:e => { leave[b.group] = e.target.checked ? leave[b.group].filter(x => x !== name) : [...leave[b.group], name]; draw(); }}), name))) : null;
    return {title, done:all && !losing && !sharing.length, body:all && !sharing.length ? `Done. ${several ? 'Each board is' : 'The board is'} limited to the agents you chose.` : `Everyone has joined. ${several ? 'Each board will be limited to its own roles' : 'The board will be limited to your roles'} and openstaff, and each role to that one board.${access.boards.some(b => b.others.length) ? ' Other agents keep access only if they’re checked.' : ''}`,
      more:[sharing.length ? h('p.note#sharing', {}, `${list(sharing.map(w => w.label))} ${sharing.length > 1 ? 'don’t have their own numbers yet, and get them' : 'doesn’t have its own number yet, and gets one'}.`) : null, access.boards.map(choice), failed, pair(all && !losing && !sharing.length ? null : button(all ? 'Remove the unchecked agents' : title))]};
  }
  // The last step: ask every role to confirm its setup, and show what's still wrong with each.
  function checkStep(p) {
    const title = 'Check your team', body = 'One button takes a roll call. Each role gets a small task on its board, and answers with its name, its mission and how often it checks in.';
    if (!linked(p) || !access || !access.roles.some(r => r.joined || needsNumber(r))) return {title, body:body + ' Come back to it once your agents are set up.'};
    const roles = access.roles, ask = toAsk(roles), wrong = roles.filter(r => gaps(r).length), done = roles.every(r => r.asked === 'done') && !wrong.length;
    const row = (r, n) => { const found = gaps(r), key = 'fix-' + n; return h('li', {class:found.length ? 'todo' : null}, found.length ? alertMark(22) : tick(r.asked === 'done', 22), h('div.grow', {}, h('b', {}, r.label),
      found.length ? found.map((g, i) => [h('small', {}, g.say), g.paste ? h('div.fix', {}, h('q', {}, g.paste), copyButton(g.paste, key + '-' + i, 'Copy')) : null]) : r.asked === 'done' ? null : h('small', {}, 'Joined. Not asked yet.'))); };
    // Whoever needs something comes first.
    const rows = roles.map((r, n) => [gaps(r).length, row(r, n)]).sort((a, b) => Boolean(b[0]) - Boolean(a[0])).map(x => x[1]);
    return {title, done, body:done ? 'Every role has joined with its own name and number, and can open only its own board.' : body, more:[h('ul.checks', {}, rows), askNote ? h('p.note', {'aria-live':'polite'}, askNote) : null,
      h('div.row', {}, ask.length ? h('button.outline#roll-call', {disabled:asking, onclick:rollCall}, asking ? 'Asking…' : done ? 'Ask everyone again' : ask.length === roles.length ? 'Check your team' : `Ask ${ask.length} ${ask.length === 1 ? 'role' : 'roles'}`) : null,
        done ? null : h('button.link#look-again', {onclick:() => { askNote = ''; findAccess(true); }}, 'Look for answers'), roles.some(r => r.said) ? h('a.link', {href:'#/roll'}, 'See what they said') : null)]};
  }
  const checkPanel = p => h('section.panel', {'aria-label':'Final check'}, head(h('span.badge.final', {'aria-hidden':'true', style:{'--size':'48px'}}, icon('tasks', 26)), 'Final check', 'Make sure only your team can open your boards, and that every role got its setup.'), numbered([apartStep(p), checkStep(p)]));
  function boardsPanel(p) {
    const showKey = !app.key || newKey, none = missing(app.team), next = waiting(app.team)[0], several = p.groups.length > 1;
    if (app.key && boards === null && !boardsError && !boardsPanel.asked) { boardsPanel.asked = true; findBoards(); }
    const about = g => boards?.find(b => b.name === app.team.boards[g])?.about;
    const choose = g => h('div.choose', {}, h('label', {for:'board-' + g}, several ? g : `${g} board`), h('select#board-' + g, {onchange:e => { const next = {...app.team.boards}; if (e.target.value) next[g] = e.target.value; else delete next[g]; save({boards:next}); }},
      h('option', {value:''}, boards === null ? 'Looking for your boards…' : 'Choose a board'), [...new Set([...(boards ?? []).map(b => b.name), ...(app.team.boards[g] ? [app.team.boards[g]] : [])])].map(name => h('option', {value:name, selected:app.team.boards[g] === name}, name))), about(g) ? h('p.note', {}, about(g)) : null);
    const twice = oneBoard(p), look = h('button.link', {onclick:findBoards}, 'Look for other boards');
    return h('section.panel', {'aria-label':'Your boards'}, head(face('you', 48), 'Your boards', 'Where your agents share their work with you and each other, on Crosswalk.'),
      numbered([
        {title:showKey ? 'Give openstaff a key' : 'openstaff has its key', done:!showKey, body:showKey ? ['Open ', h('a', {href:'https://crosswalk.to/keys', target:'_blank', rel:'noreferrer noopener'}, 'crosswalk.to/keys'), ' and make a full-access key named openstaff. It’s saved only on this computer.', none.length ? ` openstaff then finds your ${several ? 'boards' : 'board'}. If you don’t have any, it makes private ones.` : ''] : 'It’s saved only on this computer.',
          more:showKey ? [h('div.line', {}, h('input#key', {type:'password', autocomplete:'off', 'aria-label':'Crosswalk key', placeholder:'Paste the key', value:keyDraft, oninput:e => { keyDraft = e.target.value; }, onkeydown:e => { if (e.key === 'Enter') saveKey(); }}), h('button.outline', {onclick:saveKey}, none.length ? 'Save and set up' : 'Save')), h('p.note', {'aria-live':'polite'}, keyNote)]
            : app.demo ? null : h('button.link', {onclick:() => { newKey = true; draw(); }}, 'Use a different key')},
        {title:`Choose your ${several ? 'boards' : 'board'}`, done:Boolean(linked(p)) && !twice, body:several ? 'Pick one for each team. Check that its description fits.' : 'Pick the one your team uses. Check that its description fits.',
          more:app.key ? [h('div.boards', {}, p.groups.map(choose)), twice ? h('p.warn', {}, 'Work and Personal use the same board, so every agent sees both.') : null, boardsError ? h('p.warn', {}, boardsError) : null, none.length && boards ? [h('p.note', {}, `Don’t have ${none.length > 1 ? 'them' : 'one'} yet? openstaff can make ${none.length > 1 ? 'them' : 'it'} on Crosswalk. Only you and your agents can see ${none.length > 1 ? 'them' : 'it'}.`),
            h('button.outline#make-boards', {disabled:Boolean(making), onclick:makeBoards}, making ? `Making your ${making} board…` : `Make ${none.length > 1 ? 'private ' + list(none) + ' boards' : `a private ${none[0]} board`}`)] : null,
          makeNote ? [h('p.warn', {role:'alert'}, makeNote), none.length ? [h('p.note', {}, 'You can also paste this into any agent that’s connected to Crosswalk.'), pasteBox(boardRequest(app.team), 'request', 'Copy request')] : null] : null,
          none.length || boardsError ? look : h('button.link#other-boards', {'aria-expanded':fresh, onclick:() => { fresh = !fresh; draw(); }}, `Use ${several ? 'different boards' : 'a different board'}`),
          !none.length && boards && !boardsError && fresh ? [h('p.note', {}, 'Made one on Crosswalk? Look again, then choose it above.'), look, h('p.note', {}, `Want a fresh start? openstaff can make ${several ? 'new private boards and switch to them. Your current ones stay' : 'a new private board and switch to it. Your current one stays'} on Crosswalk, and your agents will need new text.`),
            h('button.outline#new-boards', {disabled:Boolean(making), onclick:newBoards}, making ? `Making your new ${making} board…` : several ? 'Make new boards' : 'Make a new board')] : null] : h('p.note', {}, 'Your boards show up here once the key is saved.')}]),
      !linked(p) || finalCheck(p).mark === 'ready' ? null : h('button.go#next-agent', {onclick:() => openRow(next?.id ?? 'check')}, next ? `Next: ${progress(app.team).state[next.id] === 'old' ? 'update' : 'set up'} ${next.name}` : 'Next: final check'));
  }

  function draw() {
    if (!shown) return;   // An answer that arrives late must not draw over the chat.
    const p = plan(app.team);
    if (!open(step, p)) step = p.agents.length ? 'roles' : 'agents';
    if (step === 'connect') {
      // Your boards come first. They stay open while you work there, even once the last one is chosen.
      if (agent === null && !linked(p)) agent = 'openstaff';
      if (linked(p) && !oneBoard(p) && !saving && accessFor !== accessKey() && (opened(p) === 'check' || progress(app.team).ready)) findAccess();
    }
    const final = finalCheck(p), at = STEPS.findIndex(s => s[0] === step), next = STEPS[at + 1], {old, left, ready} = progress(app.team), n = p.crew.length;
    const [title, sub] = {agents:['Which agents do you have?', 'Pick the ones you already pay for or use.'], roles:['What do you want them to do?', 'Pick a few roles to start. You can add more later.'],
      match:['Who does what?', 'We’ve suggested a match. Tap a role, then tap the agent that should do it.'],
      connect:old.length ? [`${list(old.map(a => a.name))} ${old.length > 1 ? 'need' : 'needs'} new text`, 'You changed your team, or openstaff changed its wording. Paste the new text into each one marked in yellow.'] : ready ? !linked(p) ? ['One last step', 'Your agents are set up. Now add your key and choose your boards.'] : final.mark === 'ready' ? ['Your team is ready', 'Every role has confirmed its setup and can open only its own board.'] : ['Your agents are set up', final.mark === 'due' ? 'Finish with the final check.' : 'Checking your boards and roles…']
        : linked(p) ? ['Set up each agent', `${n - left} of ${n} ready. Do them in any order.`] : ['Set up your team', 'Add your key and choose your boards. Then set up each agent.']}[step];
    const nextLabel = {agents:p.agents.length ? 'Choose roles' : 'Pick at least one agent', roles:p.roles.length ? 'Match roles to agents' : 'Pick at least one role', match:old.length ? `Update ${left} ${left === 1 ? 'agent' : 'agents'}` : 'Set up your team'}[step];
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
  boardsPanel.asked = false;
  return {
    show(path) {
      const next = STEPS.some(s => s[0] === path) ? path : ['openstaff','check'].includes(path) ? 'connect' : 'agents';
      if (['openstaff','check'].includes(path)) { agent = path; editing = ''; part = ''; } else if (next !== step) { agent = null; editing = ''; part = ''; }
      const moved = next !== step; step = next; shown = true; accessFor = ''; width = 0; copied = '';
      document.title = 'Team setup · openstaff';
      draw();
      if (moved) { scrollTo(0, 0); root.querySelector('h1')?.focus({preventScroll:true}); }
    },
    hide() { shown = false; agent = null; editing = ''; part = ''; watch.disconnect(); }
  };
}
