import { plainName } from './catalog.mjs';
import { h, svg, face, tick, alertMark, paint, api } from './dom.mjs';
import { plan, list, progress, standing, textsFor, wasShared, withDone, setupText, newText, boardRules, boardRequest, missing, suggestBoards, teamFile } from './plan.mjs';
import { gaps, needsNumber, toAsk } from './check.mjs';
import { QUESTIONS, LONGEST, defaults, jobOf, withJob } from './jobs.mjs';

const STEPS = [['agents','Agents'], ['roles','Roles'], ['match','Match'], ['connect','Set up']];

export function setupScreen(root, app) {
  let step = '', role = '', agent = null, copied = '', boards = null, boardsError = '', keyDraft = '', keyNote = '', newKey = false, width = 0, group = 'Work', problem = '', editing = '', part = '', making = '', makeNote = '', shown = false, saving = 0, access = null, accessFor = '', accessError = '', applying = false, applied = null, asking = false, askNote = '', leave = {}, oldBoards = null;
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
  function connectStep(p) {
    const {crew} = p, n = crew.length, {state, ready:all} = progress(app.team);
    // You come first. This stays open while you work in it, even once the last board is chosen.
    if (agent === null && !linked(p)) agent = 'openstaff';
    const fin = agent === 'openstaff' || agent === null && all, now = fin ? null : crew.find(a => a.id === agent) ?? crew.find(a => state[a.id] !== 'ready') ?? crew[0];
    const w = width || 640, tight = w < 520, rowsCount = Math.ceil(n / 2), many = n > 5, height = tight ? rowsCount * 130 + 130 : n > 7 ? 780 : many ? 620 : 520, cx = w / 2, cy = tight ? rowsCount * 65 + 136 : height / 2 + 4, rx = w / 2 - 58, ry = height / 2 - 92, you = 44;
    const seat = i => {
      if (tight) return {x:i % 2 ? w - 54 : 54, y:Math.floor(i / 2) * 130 + 174};
      const from = many ? 192 : 172, sweep = many ? 204 : 164, turn = (n > 1 ? from - i * sweep / (n - 1) : 90) * Math.PI / 180;
      return {x:cx + rx * Math.cos(turn), y:cy + ry * Math.sin(turn)};
    };
    const spokes = on => crew.map((a, i) => ({a, at:seat(i)})).filter(x => (['ready','old'].includes(state[x.a.id])) === on).map(x => `M${x.at.x} ${x.at.y}L${cx} ${cy}`).join('') + (Boolean(linked(p)) === on ? `M${cx} ${you}L${cx} ${cy}` : '') || 'M0 0';
    const node = (id, x, y, label, picture, extra, on, state) => h('button.seat#seat-' + id.replace(/[^\w-]/g, '_'), {'aria-pressed':on, 'aria-label':`${label}${{ready:', ready', old:', needs new text', part:', some roles still to set up'}[state] ?? ''}`, style:{left:x + 'px', top:y + 'px'}, onclick:() => { agent = id; editing = ''; copied = ''; part = ''; draw(); }},
      h('span.stand', {}, picture, state === 'ready' ? tick(true) : state === 'old' ? alertMark() : null), h('b', {}, label), extra);
    return [h('div.connect', {},
      h('div.room', {'data-measure':'', style:{height:height + 'px'}},
        svg('svg', {width:w, height, 'aria-hidden':'true', class:'lines'}, svg('path', {d:spokes(false), stroke:'#a9b5c6', 'stroke-width':2, 'stroke-dasharray':'2 7'}), svg('path', {d:spokes(true), stroke:'#167350', 'stroke-width':3.5}), svg('ellipse', {cx, cy, rx:tight ? 48 : rx * .5, ry:tight ? rowsCount * 50 : ry * .42, fill:'#dfe9f3'})),
        h('div.hub', {style:{left:cx + 'px', top:cy + 'px'}}, h('b', {}, 'Crosswalk'), h('small', {}, p.groups.length > 1 ? 'Work and Personal' : p.groups[0] + ' board')),
        node('openstaff', cx, you, 'You', face('you', 56), null, fin, linked(p) ? 'ready' : 'new'),
        crew.map((a, i) => { const at = seat(i); return node(a.id, at.x, at.y, a.name, badge(a, 56), h('span.faces', {}, p.rolesOf(a.id).slice(0, 4).map(r => face(r, 22))), a === now, state[a.id]); })),
      fin ? openstaffPanel(p) : p.rolesOf(now.id).some(r => r.id === editing) ? jobPanel(p, now) : standing(app.team, now, current(now)) === 'old' ? updatePanel(p, now) : agentPanel(p, now))];
  }
  const numbered = steps => h('ol.steps', {}, steps.filter(Boolean).map((s, i) => h('li', {}, h('span.num', {'aria-hidden':'true'}, i + 1), h('div.grow', {}, h('div', {}, h('b', {}, s.title), h('br'), s.body), s.more))));
  const pasteBox = (text, name, label) => [h('div.paste', {tabindex:0, 'data-keep':'paste-' + name, role:'region', 'aria-label':'Text to paste'}, text), copyButton(text, name, label)];

  // “Open crosswalk.to/keys, …” gets a link. Other addresses are for typing into an app, so they stay as text.
  const withLink = text => text.split(/(?<=^Open )([\w.-]+\/[\w/-]+)/).map((part, i) => i % 2 ? h('a', {href:'https://' + part, target:'_blank', rel:'noreferrer noopener'}, part) : part);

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

  // The text being looked at. An agent with separate chats has one for each role, and starts at the first that still needs you.
  function current(now) {
    const texts = textsFor(app.team, now);
    return texts.find(t => t.key === part) ?? texts.find(t => standing(app.team, now, t) !== 'ready') ?? texts[0];
  }
  function pickText(now) {
    const texts = textsFor(app.team, now), open = current(now);
    return texts.length < 2 ? null : h('div.texts', {role:'group', 'aria-label':'Which role'}, texts.map(t => { const state = standing(app.team, now, t); return h('button#text-' + t.role.id.replace(/[^\w-]/g, '_'), {'aria-pressed':t.key === open.key, 'aria-label':t.role.name + ({ready:', ready', old:', needs new text'}[state] ?? ''), onclick:() => { agent = now.id; part = t.key; copied = ''; draw(); }},
      face(t.role, 28), h('span.grow', {}, t.role.name), state === 'old' ? alertMark(22) : tick(state === 'ready', 22)); }));
  }
  // After a text is pasted, stay with this agent while any of its roles still needs one. Then go to the next agent, and to You at the end.
  function pasted(now, text) {
    const done = withDone(app.team, now, text), left = textsFor(app.team, now).some(t => standing({...app.team, done}, now, t) !== 'ready');
    agent = left ? now.id : waiting({...app.team, done})[0]?.id ?? null; part = ''; copied = '';
    save({done});
  }
  const waiting = team => { const {state} = progress(team); return plan(team).crew.filter(a => state[a.id] !== 'ready'); };
  const ownPlace = (now, text, many) => now.place.replace(/^a new /, many ? text.role.name + '’s ' : 'its ');

  // For an agent that's already on the team, but has text that no longer matches your setup.
  function updatePanel(p, now) {
    const texts = textsFor(app.team, now), many = texts.length > 1, text = current(now), who = many ? text.role.name : now.name, shared = wasShared(app.team, now, text);
    return h('section.panel', {'aria-label':'Update ' + now.name}, h('div', {}, h('h2', {}, 'Update ' + now.name), h('p.quiet', {}, list(p.rolesOf(now.id).map(r => r.name)))),
      h('p.warn', {}, shared ? `Each role now gets its own ${now.space} in ${now.name}, with only its own text. Before, one text covered them all.` : `The setup text for ${who} has changed since you pasted it. Until you paste the new one, it works from the old one.`), pickText(now),
      numbered([{title:many ? `Give ${who} the new text` : 'Give it the new text', body:shared ? `Paste this into a ${now.space} that’s only for ${who}. Make a new one if it doesn’t have its own yet.` : `Paste this into ${ownPlace(now, text, many)}. It replaces the old text.`, more:pasteBox(newText(app.team, now, text.role), 'setup', 'Copy new text')}]),
      h('button.go#ready', {onclick:() => pasted(now, text)}, `${who} has the new text`), jobRows(p, now));
  }

  function agentPanel(p, now) {
    const mine = p.rolesOf(now.id), many = textsFor(app.team, now).length > 1, text = current(now), who = many ? text.role.name : now.name, isDone = standing(app.team, now, text) === 'ready';
    return h('section.panel', {'aria-label':'Set up ' + now.name}, h('div', {}, h('h2', {}, 'Set up ' + now.name), h('p.quiet', {}, list(mine.map(r => r.name)))), jobRows(p, now),
      numbered([{title:'Connect it to Crosswalk', body:withLink(now.connect)},
        {title:many ? `Give each role its own ${now.space}` : `Give it its ${mine.length > 1 ? 'roles' : 'role'}`, body:many ? `For ${who}, paste this into ${now.place}.` : `Paste this into ${now.place}.`, more:[pickText(now), pasteBox(setupText(app.team, now, text.role), 'setup', many ? `Copy text for ${who}` : 'Copy setup text')]},
        {title:'Check that it worked', body:linked(p) ? 'Nothing to do here. Once your agents are set up, one button under You checks them all.' : many ? `In that ${now.space}, ask: “What is your role, and which board do you use?”` : 'Ask: “What are your roles, and which boards can you see?”'}]),
      h('button.go#ready', {class:isDone ? 'go again' : 'go', onclick:() => { if (!isDone) return pasted(now, text); agent = now.id; part = text.key; copied = ''; save({done:withDone(app.team, now, text, false)}); }}, isDone ? `Set up ${who} again` : `${who} is ready`));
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
    try { await api('key', {key:keyDraft.trim()}); app.key = true; keyDraft = ''; keyNote = ''; newKey = false; openstaffPanel.asked = true; accessFor = ''; }
    catch (error) { keyNote = error.message; return draw(); }
    await findBoards();
    // Make what's missing, unless you have other boards. One of those may be the right one, so you choose.
    if (!boardsError && missing(app.team).length && boards.every(b => Object.values(app.team.boards).includes(b.name))) await makeBoards();
  }
  // Who has joined, and who can use each board. Asked again when your team, boards or what you've pasted changes.
  const accessKey = () => JSON.stringify([app.team.boards, app.team.agents, app.team.roles, app.team.match, app.team.done]);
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
  // Under You, after the agents are set up: each board gets its own agents.
  function apartStep(p) {
    const several = p.groups.length > 1, title = several ? 'Keep the boards apart' : 'Keep the board to your team', them = several ? 'both boards' : 'the board', again = h('button.link#check-access', {onclick:() => { findAccess(); draw(); }}, 'Check again');
    if (!linked(p)) return {title, body:`One button here does it, once you’ve chosen your ${several ? 'boards' : 'board'} and your agents have joined.`};
    if (several && app.team.boards.Work === app.team.boards.Personal) return {title, body:'Choose two different boards first.'};
    if (accessFor !== accessKey() && !saving) findAccess();
    const joined = () => list(applied.waiting.map(w => w.label));
    const refused = applied?.refused.length ? h('p.warn', {role:'alert'}, applied.refused.map(r => `${r.label} didn’t get its own number. Crosswalk said: ${r.said}`).join(' ')) : null;
    if (applied) return {title, body:applied.waiting.length ? `Done for the roles that have joined. Come back once ${joined()} ${applied.waiting.length > 1 ? 'are on Crosswalk with their own numbers' : 'is on Crosswalk with its own number'}, and press it again to keep other agents out too.` : `Done. ${several ? 'Each board is' : 'The board is'} now limited to the agents you chose. It can take a minute to start working.`, more:[refused, again]};
    const failed = accessError ? [h('p.warn', {role:'alert'}, accessError), h('p.note', {}, 'You can also paste this into any agent that’s connected to Crosswalk.'), pasteBox(boardRules(app.team), 'rules', 'Copy request')] : null;
    if (!access) return {title, body:failed ? null : 'Checking who has joined…', more:failed ? [failed, again] : null};
    const sharing = access.roles.filter(needsNumber), late = access.waiting.filter(w => !sharing.some(r => r.label === w.label)), button = (label = title) => h('button.outline#keep-apart', {disabled:applying, onclick:keepApart}, applying ? 'Changing it on Crosswalk…' : label);
    if (late.length) return {title, body:late.length === access.roles.length ? 'None of your roles have joined Crosswalk yet. Set up your agents first.' : `This can already limit each role that has joined to ${several ? 'its own board' : 'your board'}, and no other board on your account. Other agents on your account are kept out once everyone has joined.`, more:[
      late.length < access.roles.length ? h('p.note#late', {}, `Not on Crosswalk yet: ${list(late.map(w => w.label))}.`) : null, failed, late.length < access.roles.length ? button() : null, again]};
    const all = access.boards.every(b => b.apart), losing = access.boards.reduce((n, b) => n + leave[b.group].length, 0);
    const choice = b => b.others.length ? h('fieldset.others', {}, h('legend', {}, `Also on your ${b.group} board`), b.others.map((name, i) => h('label', {}, h(`input#other-${b.group}-${i}`, {type:'checkbox', checked:!leave[b.group].includes(name), onchange:e => { leave[b.group] = e.target.checked ? leave[b.group].filter(x => x !== name) : [...leave[b.group], name]; draw(); }}), name))) : null;
    return {title, body:all && !sharing.length ? `Done. ${several ? 'Each board is' : 'The board is'} limited to the agents you chose.` : `Everyone has joined. ${several ? 'Each board will be limited to its own roles' : 'The board will be limited to your roles'} and openstaff, and each role to that one board.${access.boards.some(b => b.others.length) ? ' Other agents keep access only if they’re checked.' : ''}`,
      more:[sharing.length ? h('p.note#sharing', {}, `${list(sharing.map(w => w.label))} ${sharing.length > 1 ? 'don’t have their own numbers yet, and get them' : 'doesn’t have its own number yet, and gets one'}.`) : null, access.boards.map(choice), failed, all && !losing && !sharing.length ? null : button(all ? 'Remove the unchecked agents' : title), again]};
  }
  // The last step: ask every role to confirm its setup, and show what's still wrong with each.
  function checkStep(p) {
    const title = 'Check your team', body = 'One button takes a roll call. Each role gets a small task on its board, and answers with its name, its mission and how often it checks in.';
    if (!linked(p) || !access || !access.roles.some(r => r.joined || needsNumber(r))) return {title, body:body + ' Come back to it once your agents are set up.'};
    const roles = access.roles, ask = toAsk(roles), wrong = roles.filter(r => gaps(r).length), done = roles.every(r => r.asked === 'done') && !wrong.length;
    const row = (r, n) => { const found = gaps(r), key = 'fix-' + n; return h('li', {}, found.length ? alertMark(22) : tick(r.asked === 'done', 22), h('div.grow', {}, h('b', {}, r.label),
      found.length ? found.map((g, i) => [h('small', {}, g.say), g.paste ? h('div.fix', {}, h('q', {}, g.paste), copyButton(g.paste, key + '-' + i, 'Copy')) : null]) : h('small', {}, r.asked === 'done' ? `Set up correctly. Checks in: ${r.said.every}` : 'Joined. Not asked yet.'))); };
    return {title, body:done ? 'Every role has joined with its own name and number, and can open only its own board.' : body, more:[roles.some(r => r.said) ? h('a', {href:'#/roll'}, 'See what they said') : null, h('ul.checks', {}, roles.map(row)), askNote ? h('p.note', {'aria-live':'polite'}, askNote) : null,
      ask.length ? h('button.outline#roll-call', {disabled:asking, onclick:rollCall}, asking ? 'Asking…' : done ? 'Ask everyone again' : ask.length === roles.length ? 'Check your team' : `Ask ${ask.length} ${ask.length === 1 ? 'role' : 'roles'}`) : null,
      h('button.link#look-again', {onclick:() => { askNote = ''; findAccess(true); }}, 'Look for answers')]};
  }
  function openstaffPanel(p) {
    const showKey = !app.key || newKey, {ready:all} = progress(app.team), none = missing(app.team), next = waiting(app.team)[0], several = p.groups.length > 1;
    if (app.key && boards === null && !boardsError && !openstaffPanel.asked) { openstaffPanel.asked = true; findBoards(); }
    const about = g => boards?.find(b => b.name === app.team.boards[g])?.about;
    const choose = g => [h('label.choose', {}, g, h('select#board-' + g, {onchange:e => { const next = {...app.team.boards}; if (e.target.value) next[g] = e.target.value; else delete next[g]; save({boards:next}); }},
      h('option', {value:''}, boards === null ? 'Looking for your boards…' : 'Choose a board'), [...new Set([...(boards ?? []).map(b => b.name), ...(app.team.boards[g] ? [app.team.boards[g]] : [])])].map(name => h('option', {value:name, selected:app.team.boards[g] === name}, name)))), about(g) ? h('p.note', {}, about(g)) : null];
    const twice = several && app.team.boards.Work && app.team.boards.Work === app.team.boards.Personal;
    return h('section.panel', {'aria-label':'You'}, h('div', {}, h('h2', {}, 'You'), h('p.quiet', {}, `Your ${several ? 'boards' : 'board'} on Crosswalk, where your agents share their work with you and each other`)),
      numbered([
        {title:'Give openstaff a key', body:showKey ? ['Open ', h('a', {href:'https://crosswalk.to/keys', target:'_blank', rel:'noreferrer noopener'}, 'crosswalk.to/keys'), ' and make a full-access key named openstaff. It’s saved only on this computer.', none.length ? ` openstaff then finds your ${several ? 'boards' : 'board'}. If you don’t have any, it makes private ones.` : ''] : 'Your key is saved on this computer.',
          more:showKey ? [h('div.line', {}, h('input#key', {type:'password', autocomplete:'off', 'aria-label':'Crosswalk key', placeholder:'Paste the key', value:keyDraft, oninput:e => { keyDraft = e.target.value; }, onkeydown:e => { if (e.key === 'Enter') saveKey(); }}), h('button.outline', {onclick:saveKey}, none.length ? 'Save and set up' : 'Save')), h('p.note', {'aria-live':'polite'}, keyNote)]
            : app.demo ? null : h('button.link', {onclick:() => { newKey = true; draw(); }}, 'Use a different key')},
        {title:`Choose your ${several ? 'boards' : 'board'}`, body:several ? 'Pick one for each team. Check that its description fits.' : 'Pick the one your team uses. Check that its description fits.',
          more:app.key ? [p.groups.map(choose), twice ? h('p.warn', {}, 'Work and Personal use the same board, so every agent sees both.') : null, boardsError ? h('p.warn', {}, boardsError) : null, none.length && boards ? [h('p.note', {}, `Don’t have ${none.length > 1 ? 'them' : 'one'} yet? openstaff can make ${none.length > 1 ? 'them' : 'it'} on Crosswalk. Only you and your agents can see ${none.length > 1 ? 'them' : 'it'}.`),
            h('button.outline#make-boards', {disabled:Boolean(making), onclick:makeBoards}, making ? `Making your ${making} board…` : `Make ${none.length > 1 ? 'private ' + list(none) + ' boards' : `a private ${none[0]} board`}`)] : null,
          makeNote ? [h('p.warn', {role:'alert'}, makeNote), none.length ? [h('p.note', {}, 'You can also paste this into any agent that’s connected to Crosswalk.'), pasteBox(boardRequest(app.team), 'request', 'Copy request')] : null] : null, h('button.link', {onclick:findBoards}, 'Look for other boards'),
          !none.length && boards && !boardsError ? [h('p.note', {}, `Want a fresh start? openstaff can make ${several ? 'new private boards and switch to them. Your current ones stay' : 'a new private board and switch to it. Your current one stays'} on Crosswalk, and your agents will need new text.`),
            h('button.outline#new-boards', {disabled:Boolean(making), onclick:newBoards}, making ? `Making your new ${making} board…` : several ? 'Make new boards' : 'Make a new board')] : null] : h('p.note', {}, 'Your boards show up here once the key is saved.')},
        apartStep(p), checkStep(p)]),
      !linked(p) ? null : all ? h('a.go', {href:'#/chat'}, 'Open team chat') : h('button.go#next-agent', {onclick:() => { agent = next.id; part = ''; copied = ''; draw(); }}, `Next: ${progress(app.team).state[next.id] === 'old' ? 'update' : 'set up'} ${next.name}`));
  }

  function draw() {
    if (!shown) return;   // An answer that arrives late must not draw over the chat.
    const p = plan(app.team);
    if (!open(step, p)) step = p.agents.length ? 'roles' : 'agents';
    const at = STEPS.findIndex(s => s[0] === step), next = STEPS[at + 1], {old, left, ready} = progress(app.team), n = p.crew.length;
    const [title, sub] = {agents:['Which agents do you have?', 'Pick the ones you already pay for or use.'], roles:['What do you want them to do?', 'Pick a few roles to start. You can add more later.'],
      match:['Who does what?', 'We’ve suggested a match. Tap a role, then tap the agent that should do it.'],
      connect:old.length ? [`${list(old.map(a => a.name))} ${old.length > 1 ? 'need' : 'needs'} new text`, 'You changed your team, or openstaff changed its wording. Paste the new text into each one marked in yellow.'] : ready ? [linked(p) ? 'Your team is ready' : 'One last step', 'All of your agents are set up. Tap one to see its setup again.'] : linked(p) ? ['Set up each agent', `${n - left} of ${n} ready. Each line turns green as an agent joins the team.`] : ['Set up your team', 'Start with You: add your key and choose your boards. Then set up each agent.']}[step];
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
  openstaffPanel.asked = false;
  return {
    show(path) {
      const next = STEPS.some(s => s[0] === path) ? path : path === 'openstaff' ? 'connect' : 'agents';
      if (path === 'openstaff') agent = 'openstaff'; else if (next !== step) { agent = null; editing = ''; part = ''; }
      const moved = next !== step; step = next; shown = true; accessFor = ''; width = 0; copied = '';
      document.title = 'Team setup · openstaff';
      draw();
      if (moved) { scrollTo(0, 0); root.querySelector('h1')?.focus({preventScroll:true}); }
    },
    hide() { shown = false; agent = null; editing = ''; part = ''; watch.disconnect(); }
  };
}
