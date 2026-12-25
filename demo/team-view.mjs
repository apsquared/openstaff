// Screens for assistants, teammates and setup sheets. The owner's workspace loads this file
// directly. The demo loads workspace.mjs, which passes in fictional data and tasks.
import { templates, groups } from './templates.mjs';
import { teamKey, boardArea, hasBoard, sheetKey, change, convert, open, acceptConversion, teamIn, runningOn, chatFor } from './team.mjs';
import { setupSheets, copied, stopNotices, productFor, unitFor, suggestion, whereToPaste, privacyNote, setupFor, fileFor } from './sheets.mjs';
import { dialog, content, escape, field, primary, panel } from './dialog.mjs';
import { avatar, icon } from './portraits.mjs';
import { demo, loadActivity, boardNames, ownBoards, onThisComputer } from './crosswalk.mjs';
import { uuid } from './id.mjs';
import { isNewBoard, suggestName, boardText } from './new-board.mjs';
import { writeSetup, readSetup, maxSize } from './setup-file.mjs';
import { download } from './exports.mjs';

const $ = s => document.querySelector(s);
const controls = ['#areas','#add-area','#settings','#assistants','#add-agent','#move'];
const faces = ['reviewer','engineer','home','social','nutrition','mentor','curator','travel'];
const chatNames = {yes:'Yes', no:'No', unknown:'Not sure'};
// Quick picks only. Any name works, and nothing connects to these products.
const suggestions = ['Duet', 'Muse', 'Dot', 'Grok', 'Claude Code', 'Codex', 'Claude', 'ChatGPT', 'Gemini', 'My own agent'];
const sheetNames = {waiting:'Finish setup first', new:'Ready to copy', changed:'Needs copying again', current:'Copied'};
let state, saved, pending, lastKey;
let example; // Set only in the demo. See workspace.mjs.

const has = (names, name) => names.some(n => n.toLowerCase() === name.toLowerCase());
const split = value => value.split(',').map(n => n.trim()).filter((n, i, all) => n && !has(all.slice(0, i), n));
const badge = name => '<span class="badge" aria-hidden="true">' + escape([...name][0].toUpperCase()) + '</span>';
const areaOf = () => state.areas.find(a => a.id === state.selected);
const assistantName = id => state.assistants.find(a => a.id === id)?.name;
// Other areas an assistant already works in, beyond the one given.
const otherAreas = (assistantId, areaId) => state.areas.filter(a => a.id !== areaId &&
  teamIn(state, a.id).some(t => t.assistantId === assistantId)).map(a => a.name);
const face = mate => mate.template === 'custom' ? faces[state.teammates.indexOf(mate) % faces.length] : mate.template;
const options = (names, value) => Object.entries(names).map(([id, name]) =>
  '<option value="' + escape(id) + '"' + (id === value ? ' selected' : '') + '>' + escape(name) + '</option>').join('');

function restore() {
  try {
    saved = localStorage.getItem(storageKey());
    const opened = example ? {state:example.open(saved)} : open(localStorage);
    pending = opened.legacy ? opened : null;
    state = opened.state ?? convert(opened.legacy).state;
    if (!areaOf()) throw Error();
    render();
    activity();
  } catch {
    warn('Could not read your saved setup. Check browser storage and reload. Your data has not been overwritten.');
    for (const control of document.querySelectorAll('main button, header button, select')) control.disabled = true;
  }
}
export function warn(text) {
  $('#warning').hidden = false;
  $('#warning').textContent = text;
}
const storageKey = () => example?.key ?? teamKey;
const activity = view => loadActivity(areaOf(), view, example?.draw);
function save(...actions) {
  const next = actions.reduce(change, state);
  commit(example ? example.prepare(next, state) : next);
}
export function commit(next, view) {
  const data = JSON.stringify(next);
  if (localStorage.getItem(storageKey()) !== saved) throw Error('Setup changed in another tab. Reload before saving.');
  try { localStorage.setItem(storageKey(), data); }
  catch { throw Error('Could not save. Check available browser storage.'); }
  const before = areaOf();
  saved = data;
  state = next;
  render();
  if (example || before.id !== areaOf().id || before.board !== areaOf().board) activity(view);
}

function row(key, html, click) {
  const button = document.createElement('button');
  button.dataset.key = key;
  button.innerHTML = html;
  button.onclick = () => { lastKey = key; click(); };
  return button;
}
function render() {
  const area = areaOf();
  document.title = area.name + ' · OpenStaff';
  $('#title').textContent = area.name;
  $('#areas').replaceChildren(...state.areas.map(a => new Option(a.name, a.id, false, a.id === area.id)));
  if (example) $('#tasks').textContent = 'Tasks (' + example.openTasks(area.id).length + ')';
  for (const id of controls) if ($(id)) $(id).disabled = Boolean(pending);
  const root = $('#agents');
  root.replaceChildren();
  if (pending) {
    document.body.classList.add('setting-up');
    root.innerHTML = '<div class="empty"><h3>OpenStaff now works with teammates</h3>' +
      '<p>Each job becomes a teammate that runs on an assistant you choose. Check how your saved setup will look. Nothing changes until you accept.</p>' +
      '<div class="actions"><button class="primary" id="review">Review my setup</button></div></div>';
    $('#review').onclick = reviewConversion;
    return;
  }
  const team = teamIn(state);
  const sheets = setupSheets(state).filter(s => s.areaId === area.id);
  const guide = !sheets.some(s => ['current','changed'].includes(s.status));
  document.body.classList.toggle('setting-up', guide);
  if (guide) root.append(steps(team, sheets));
  if (!example && !state.teammates.length) {
    const load = row('load', 'Set up in another browser? Load it from a file', filePanel);
    load.className = 'load';
    root.append(load);
  }
  for (const mate of team) {
    const host = assistantName(mate.assistantId);
    const note = {ready:'', draft:' · setup unfinished', paused:' · paused'}[mate.status];
    const button = row('mate:' + mate.id, avatar(face(mate)) + '<span><strong>' + escape(mate.name) + '</strong><small>' +
      escape((host ? 'Runs on ' + host : 'Choose an assistant') + note) + '</small></span>' + icon('arrow'), () => teammateForm(mate));
    button.className = 'agent';
    button.dataset.face = face(mate); // Conversations reuse it for matching names.
    root.append(button);
  }
  if (sheets.length) {
    const heading = document.createElement('h3');
    heading.className = 'sheets';
    heading.textContent = 'Setup sheets';
    root.append(heading);
    for (const sheet of sheets) {
      const button = row('sheet:' + sheet.key, '<span>' + escape(assistantName(sheet.assistantId)) + '</span><small>' +
        sheetNames[sheet.status] + '&nbsp;→</small>', () => sheetPanel([sheet.key]));
      button.className = 'role';
      root.append(button);
    }
  }
}

// Shown until something has been copied, so setup can stop and resume between steps.
function steps(team, sheets) {
  const toCopy = sheets.filter(s => s.parts.length);
  const next = team.length ? 1 : 0;
  const unfinished = team.find(t => t.status !== 'ready' || !t.assistantId);
  const items = [
    ['Choose your team', team.length ? team.map(t => t.name).join(', ')
      : 'Pick the jobs you want done and which of your assistants does each one. Several jobs can share one assistant.', 'Set up your team', addTeam],
    ['Copy the setup sheets', example ? 'See what you would paste into each assistant.' : 'Paste one into each assistant. It then asks you anything it still needs to know.',
      toCopy.length ? 'Open setup sheets' : 'Finish ' + (unfinished?.name ?? 'setup'),
      () => toCopy.length ? sheetPanel(toCopy.map(s => s.key)) : teammateForm(unfinished)]
  ];
  const list = document.createElement('ol');
  list.className = 'steps';
  items.forEach(([title, detail, label, click], i) => {
    const item = document.createElement('li');
    item.innerHTML = '<strong>' + title + (i < next ? ' <span class="done">✓ Done</span>' : '') + '</strong><p>' + escape(detail) + '</p>';
    if (i === next) {
      item.setAttribute('aria-current', 'step');
      const button = row('step', escape(label), click);
      button.className = 'primary';
      item.append(button);
    }
    list.append(item);
  });
  return list;
}

function areaForm(add) {
  const area = areaOf();
  const note = example ? 'Each area has its own simulated Crosswalk. Teammates belong to one area. Assistants can be used in all of them.'
    : add ? 'Teammates belong to one area. Assistants can be used in all of them.' : '';
  const id = add ? uuid() : area.id;
  let menu;
  panel(add ? 'Add area' : 'Area settings', field('Area name', add ? '' : area.name, 'Business') +
    (example ? '' : '<div id="board"><p role="status">Checking for Crosswalk boards…</p></div>') +
    (note ? '<p>' + note + '</p>' : '') + '<div class="actions">' + primary(add ? 'Next: choose the team' : 'Save area') +
    (add || state.areas.length === 1 ? '' : removeButton('area')) + '</div>', data => {
    const rename = {type:add ? 'addArea' : 'renameArea', id, name:data.get('name')};
    const {actions, request} = menu?.(data) ?? {actions:[]};
    const form = $('form');
    const finish = () => {
      save(rename, ...actions);
      if (request) activity(); // The same board may only now be readable.
      if (!form.isConnected) return;
      if (add) addTeam();
      else dialog.close();
    };
    if (!request) return finish();
    // Check everything here first, so a board isn't created for an area that can't be saved.
    [rename, ...actions].reduce(change, state);
    askServer(form, request, finish);
  });
  if ($('#remove')) $('#remove').onclick = () => removeArea(area);
  if (!example) chooseBoard(add ? {id} : area).then(result => { menu = result; });
}
async function askServer(form, {body, done}, finish) {
  const button = form.querySelector('.primary');
  const label = button.textContent;
  button.disabled = true;
  button.textContent = body.action === 'create' ? 'Creating board…' : 'Connecting…';
  $('#error').textContent = '';
  try {
    await ownBoards(body);
    done();
    finish();
  } catch (error) {
    if (form.isConnected) $('#error').textContent = error.message;
    else warn(error.message);
  }
  button.disabled = false;
  button.textContent = label;
}
// Fills in the board menu once the server has said which boards there are. Returns a
// function that reads the form: what to save, and what the server must do first.
const newBoard = ':new'; // Not a possible board name.
async function chooseBoard(area) {
  const box = $('#board');
  const form = $('form');
  const original = state.areas.find(a => a.id === boardArea);
  let list, own, problem = '';
  try {
    [list, own] = await Promise.all([boardNames(), ownBoards().catch(error => { problem = error.message; return null; })]);
  } catch (error) {
    box.innerHTML = '<p>' + escape(error.message) + ' You can still save the name.</p>';
    return;
  }
  if (!box.isConnected) return;
  if (own?.refused) problem = 'Your Crosswalk key can’t list or create boards. It may be read-only. To do that here, replace CROSSWALK_KEY in .env.local with a key that isn’t.';
  const canCreate = own && !own.refused;
  const current = a => a.board === undefined && a.id === boardArea ? list.first : a.board ?? null;
  const taken = state.areas.filter(a => a.id !== area.id).map(current);
  const free = [...new Set([...list.boards, ...(own?.boards ?? [])])].filter(b => !taken.includes(b));
  const now = current(area);
  const how = canCreate ? '' : problem || (onThisComputer ? 'To add one, put its name in .env.local as CROSSWALK_BOARD_2, then _3 and so on. Reopen this panel afterwards.'
    : 'Boards are added in the server’s settings, or by opening OpenStaff on the computer it runs on.');
  if (!free.length && !now && !canCreate) {
    box.innerHTML = '<p>No Crosswalk board is free for this area. ' + escape(how) + '</p>';
    return;
  }
  const names = {'':'No board', ...Object.fromEntries(free.map(b => [b, b]))};
  if (now && !free.includes(now)) names[now] = now + ' (not set up on this server)';
  if (canCreate) names[newBoard] = '+ Create a new board';
  box.innerHTML = '<label>Crosswalk board<select name="board">' + options(names, now ?? '') + '</select></label>' +
    '<div id="new-board" hidden><label>New board’s name<input name="newBoard" maxlength="63" autocapitalize="none" spellcheck="false"></label>' +
    '<p>Lowercase letters and digits. It must be unique on all of Crosswalk.</p>' +
    '<div class="note"><p><strong>Creates a private board in your Crosswalk account.</strong> Assistants already on that account can use it. It will say:</p><blockquote id="board-text"></blockquote></div></div>' +
    '<p>Each area has its own board. ' + escape(how) + '</p>';
  const [select, input, areaName, button] = ['[name=board]', '[name=newBoard]', '[name=name]', '.primary'].map(s => form.querySelector(s));
  const label = button.textContent;
  const digits = String(1000 + Math.floor(Math.random() * 9000));
  let edited = false, created;
  const draw = () => {
    const making = select.value === newBoard;
    $('#new-board').hidden = !making;
    input.required = making;
    if (!edited) input.value = suggestName(areaName.value, digits);
    const {description, charter} = boardText(areaName.value);
    $('#board-text').textContent = description + '\n\n' + charter;
    button.textContent = making ? 'Create board' : label;
  };
  input.oninput = () => { edited = true; };
  select.onchange = areaName.oninput = draw;
  draw();
  return data => {
    const making = data.get('board') === newBoard;
    const board = (making ? data.get('newBoard').trim() : data.get('board')) || null;
    if (making && !isNewBoard(board)) throw Error('Use 2 to 63 lowercase letters and digits for the board name.');
    if (making && board !== created && Object.hasOwn(names, board)) throw Error('You already have a board with that name. Choose it from the list.');
    const actions = [];
    // Fix the original area's board once another area has one, so they can't end up sharing.
    if (area.id !== boardArea && board && original && original.board === undefined) actions.push({type:'setBoard', id:boardArea, board:list.first});
    if (board !== now || (area.id === boardArea && board)) actions.push({type:'setBoard', id:area.id, board});
    // The server already reads listed boards. Others it must create, or accept from the owner's account.
    if (!board || list.boards.includes(board) || !(making || own?.boards.includes(board))) return {actions};
    return {actions, request:{
      body:{action:making ? 'create' : 'use', board, area:data.get('name')},
      done:() => { list.boards.push(board); created = board; } // If saving here fails, trying again won't create it twice.
    }};
  };
}

// Everything about assistants is on this one screen. Each change is saved as it is made.
function assistantsPanel(focus) {
  const sheets = setupSheets(state);
  const unused = suggestions.filter(n => !has(state.assistants.map(a => a.name), n));
  panel('Your assistants', '<p>The AI products and agents you use, shared by all your areas. OpenStaff keeps their names but doesn’t connect to them.</p>' +
    '<div class="cards">' + state.assistants.map((a, i) => {
      const places = state.areas.map(area => ({area, team:teamIn(state, area.id).filter(t => t.assistantId === a.id),
        sheet:sheets.find(s => s.key === sheetKey(area.id, a.id))})).filter(p => p.team.length || p.sheet);
      return '<section class="card" data-index="' + i + '" aria-label="' + escape(a.name) + '"><div class="bar who-is">' + badge(a.name) + '<h3>' + escape(a.name) +
        '</h3><button data-rename aria-label="Rename ' + escape(a.name) + '">Rename</button><button class="danger" data-remove aria-label="Remove ' + escape(a.name) + '…">Remove…</button></div>' +
        (places.length ? '<ul class="places">' + places.map(({area, team, sheet}) => '<li><strong>' + escape(area.name) + '</strong> ' +
          escape(team.map(t => t.name).join(', ') || 'No teammates now') + '<small>Setup sheet · ' + sheetNames[sheet.status] + '</small></li>').join('') + '</ul>'
          : '<p>No teammates yet.</p>') +
        '<fieldset class="choice"><legend>Can it keep separate chats, projects or folders?</legend>' + Object.entries(chatNames).map(([id, name]) =>
          '<label><input type="radio" name="chats' + i + '" value="' + id + '"' + (a.separateChats === id ? ' checked' : '') + '><span>' + name + '</span></label>').join('') +
        '</fieldset>' + (suggestion(a) ? '<p>' + escape(suggestion(a)) + '</p>' : '') +
        (places.filter(p => p.team.length).length > 1 ? '<p class="note">' + escape(a.name + ' works in more than one area. ' +
          (productFor(a)?.separateChats === 'no' ? 'Keep it to one area if you can.' : 'Leave out anything that must not cross between them.')) + '</p>' : '') + '</section>';
    }).join('') + '</div>' +
    '<section class="add"><h3>' + (state.assistants.length ? 'Add another' : 'Which ones do you use?') + '</h3><div class="chips">' +
    unused.map(n => '<button class="chip" data-add="' + escape(n) + '">+ ' + escape(n) + '</button>').join('') +
    '</div><form id="add-assistant" class="inline"><label>Another name<input name="name" maxlength="64" required placeholder="Any assistant or agent"></label><button>Add assistant</button></form></section>' +
    '<div class="actions">' + (state.assistants.length && !state.teammates.length ? '<button class="primary" id="next">Next: choose your team</button>' : '<button class="primary" id="done">Done</button>') + '</div>',
    undefined, 'wide');
  // Saves, then redraws with the keyboard where it was.
  const edit = (action, focus) => {
    try { save(action); }
    catch (error) { $('#error').textContent = error.message; return false; }
    assistantsPanel(focus);
    return true;
  };
  const add = name => edit({type:'addAssistant', id:uuid(), name}, '#add-assistant input');
  content.querySelectorAll('[data-add]').forEach(b => b.onclick = () => add(b.dataset.add));
  $('#add-assistant').onsubmit = event => { event.preventDefault(); add(event.target.elements.name.value); };
  content.querySelectorAll('.card').forEach(card => {
    const a = state.assistants[card.dataset.index];
    const at = '.card[data-index="' + card.dataset.index + '"] ';
    card.querySelector('[data-remove]').onclick = () => removeAssistant(a);
    card.querySelectorAll('[type=radio]').forEach(r => {
      r.onchange = () => edit({type:'editAssistant', id:a.id, separateChats:r.value}, at + '[value=' + r.value + ']');
    });
    card.querySelector('[data-rename]').onclick = () => {
      const form = document.createElement('form');
      form.className = 'inline';
      form.innerHTML = '<label>Name<input name="name" maxlength="64" required value="' + escape(a.name) + '"></label><button class="primary">Save name</button><button type="button">Cancel</button>';
      form.onsubmit = event => { event.preventDefault(); edit({type:'editAssistant', id:a.id, name:form.elements.name.value}, at + '[data-rename]'); };
      form.lastChild.onclick = () => assistantsPanel(at + '[data-rename]');
      card.firstChild.replaceWith(form);
      form.elements.name.select();
    };
  });
  if ($('#next')) $('#next').onclick = addTeam;
  if ($('#done')) $('#done').onclick = () => dialog.close();
  if (focus) content.querySelector(focus)?.focus();
}

// Adds any number of assistants and teammates at once. Nothing else is needed before
// copying a sheet, because the assistant asks for whatever is still unanswered.
export function addTeam() {
  const team = teamIn(state);
  const known = state.assistants.map(a => a.name);
  const jobs = Object.entries(templates).filter(([id, t]) => id !== 'custom' && !team.some(m => m.template === id) && !has(team.map(m => m.name), t.name));
  // What is picked so far. Nothing is saved until the form is sent.
  const hosts = known.map(name => ({name, on:true}));
  const own = [];
  const chosen = {};
  const jobCard = (name, about, face, attributes) => '<div class="job"><label><input type="checkbox" ' + attributes + '>' + avatar(face) +
    '<span>' + escape(name) + '<small>' + escape(about) + '</small></span></label><select data-host="' + escape(name) + '" aria-label="Assistant for ' + escape(name) + '" hidden></select></div>';
  const adder = (name, label, placeholder) => '<div class="inline"><label>' + label + '<input name="' + name + '" maxlength="300" placeholder="' + placeholder +
    '"></label><button type="button" data-adds="' + name + '" aria-label="Add ' + label.toLowerCase() + '">Add</button></div>';
  panel((team.length ? 'Add to ' : 'Set up ') + areaOf().name,
    '<section class="stage"><h3><span>1</span>Which assistants do you use?</h3><p>Paid or your own. OpenStaff keeps their names but doesn’t connect to them.</p>' +
    '<div class="chips" role="group" aria-label="Assistants"></div>' + adder('assistants', 'Another assistant', 'Any assistant or agent') + '</section>' +
    '<section class="stage"><h3><span>2</span>What should they do?</h3><p>Each job becomes a teammate. One assistant can do several.</p>' +
    Object.entries(groups).map(([group, title]) => {
      const list = jobs.filter(([, t]) => t.group === group);
      return (list.length ? '<fieldset class="jobs"><legend>' + title + '</legend><div class="cards">' + list.map(([id, t]) =>
        jobCard(t.name, t.about, id, 'name="job" value="' + id + '"')).join('') + '</div></fieldset>' : '') +
        (group === 'personal' ? '<div id="host-notes" role="status"></div>' : ''); // Beside Health, which it is about.
    }).join('') +
    '<fieldset class="jobs"><legend>Something else</legend><div class="cards" id="own"></div>' + adder('custom', 'Another job', 'Garden helper, Book club…') + '</fieldset><div id="area-notes" role="status"></div></section>' +
    '<div class="actions"><span id="summary" role="status"></span>' + primary('Add to my team') + '</div>', () => {
      // Include a name that was typed but not added yet.
      addHosts();
      addJobs();
      const {names, mates} = read();
      if (!names.length) throw Error('Choose at least one assistant.');
      if (!mates.length) throw Error('Choose at least one job.');
      const added = names.filter(n => !has(known, n)).map(name => ({type:'addAssistant', id:uuid(), name}));
      const idOf = name => [...state.assistants, ...added].find(a => a.name === name).id;
      save(...pin, ...added, ...mates.map(m => ({type:'addTeammate', id:uuid(), areaId:state.selected,
        assistantId:idOf(m.host), name:m.name, template:m.template, status:'ready'})));
      sheetPanel(setupSheets(state).filter(s => s.areaId === state.selected && s.parts.some(p => p.changed)).map(s => s.key));
    }, 'wide');
  // Name the original area's board now, so its first setup sheets can say which one it is.
  let pin = [];
  if (!example && areaOf().id === boardArea && areaOf().board === undefined)
    boardNames().then(({first}) => { if (first) pin = [{type:'setBoard', id:boardArea, board:first}]; }).catch(() => {});
  const form = $('form');
  const chips = $('.chips');

  function read() {
    const names = hosts.filter(h => h.on).map(h => h.name);
    const picked = [...form.querySelectorAll('[name=job]:checked')].map(box => ({template:box.value, name:templates[box.value].name}));
    const typed = own.filter(o => o.box.checked).map(({name}) => ({template:'custom', name}));
    return {names, mates:[...picked, ...typed].map(m => ({...m, host:names.includes(chosen[m.name]) ? chosen[m.name] : names[0]}))};
  }
  // Reads the names typed in a box and empties it. A name that can't be used stays there.
  function take(name) {
    const input = form.elements[name];
    const values = split(input.value);
    if (values.some(n => n.length > 64)) throw Error('Keep each name under 65 characters.');
    return {values, clear:() => { input.value = ''; }};
  }
  function addHost(name, on) {
    const old = hosts.find(h => has([h.name], name));
    if (old) return old.show?.(true);
    const host = {name, on};
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.textContent = name;
    host.show = value => { host.on = value; chip.setAttribute('aria-pressed', value); };
    host.show(on);
    chip.onclick = () => { host.show(!host.on); draw(); };
    hosts.push(host);
    chips.append(chip);
  }
  function addHosts() {
    const {values, clear} = take('assistants');
    values.forEach(name => addHost(name, true));
    clear();
    draw();
  }
  function addJobs() {
    const {values, clear} = take('custom');
    const there = values.find(name => has(team.map(m => m.name), name));
    if (there) throw Error(there + ' is already on this team.');
    for (const name of values) {
      // A typed name that matches a job above picks that one.
      const match = jobs.find(([, t]) => has([t.name], name));
      const box = match ? form.querySelector('[name=job][value="' + match[0] + '"]') : own.find(o => has([o.name], name))?.box;
      if (box) { box.checked = true; continue; }
      $('#own').insertAdjacentHTML('beforeend', jobCard(name, 'Your own job', faces[own.length % faces.length], 'checked'));
      own.push({name, box:$('#own').lastChild.querySelector('input')});
    }
    clear();
    draw();
  }
  function draw() {
    const {names, mates} = read();
    // Each chosen job says who does it. With one assistant there is nothing to decide.
    form.querySelectorAll('[data-host]').forEach(select => {
      const mate = mates.find(m => m.name === select.dataset.host);
      select.hidden = !mate || names.length < 2;
      if (mate) select.innerHTML = options(Object.fromEntries(names.map(n => [n, n])), mate.host);
      select.onchange = () => { chosen[select.dataset.host] = select.value; draw(); };
    });
    const used = new Set(mates.map(m => m.host)).size;
    $('#summary').textContent = !names.length ? 'No assistant chosen yet' : !mates.length ? 'No jobs chosen yet'
      : count(mates.length, 'new teammate') + ' on ' + (used === 1 ? mates[0].host : used + ' assistants');
    const all = [...mates, ...team.map(m => ({...m, host:assistantName(m.assistantId)}))];
    const health = all.find(m => m.template === 'health-advisor');
    const others = health?.host ? all.filter(m => m !== health && m.host === health.host) : [];
    const show = (box, notes) => {
      const html = notes.map(n => '<p class="note">' + escape(n) + '</p>').join('');
      if ($(box).innerHTML !== html) $(box).innerHTML = html;
    };
    show('#host-notes', others.length ? [privacyNote({name:health.host}, {beside:others.map(m => m.name)})] : []);
    // Only for assistants given a job here that already work in another area.
    show('#area-notes', state.assistants.filter(a => mates.some(m => m.host === a.name))
      .map(a => privacyNote(a, {areas:otherAreas(a.id, state.selected)})).filter(Boolean));
    $('#error').textContent = '';
  }
  for (const name of known) chips.insertAdjacentHTML('beforeend', '<span class="chip have">' + escape(name) + '</span>');
  suggestions.forEach(name => { if (!has(known, name)) addHost(name, false); });
  for (const [name, add] of [['assistants', addHosts], ['custom', addJobs]]) {
    const attempt = () => {
      try { add(); } catch (error) { $('#error').textContent = error.message; }
      form.elements[name].focus();
    };
    form.querySelector('[data-adds=' + name + ']').onclick = attempt;
    form.elements[name].onkeydown = event => {
      if (event.key !== 'Enter' || event.isComposing) return;
      event.preventDefault(); // Adds the name instead of sending the form.
      attempt();
    };
  }
  form.onchange = event => { if (event.target.type === 'checkbox') draw(); };
  draw();
}
export function teammateForm(mate) {
  const {questions} = templates[mate.template];
  const host = mate.assistantId;
  const choices = Object.fromEntries(state.assistants.map(a => [a.id, a.name]));
  panel(mate.name, '<div class="halves"><div>' + field('Name', mate.name) +
    '<label>Runs on<select name="assistant" required>' + (host ? '' : '<option value="">Choose an assistant</option>') +
    options(choices, host) + '</select></label>' +
    (state.assistants.length ? '' : '<button type="button" id="first-assistant">Add an assistant</button>') + '<div id="host-notes" role="status"></div>' +
    '<label id="chat">Chat<select name="chat">' + options({own:'Its own chat', shared:'Shared with other teammates'}, mate.chat) + '</select></label>' +
    (areaOf().board ? '<label>Crosswalk<select name="board">' + options({on:'Uses ' + areaOf().board, off:'Doesn’t use it. I’ll pass messages'}, mate.offBoard ? 'off' : 'on') + '</select></label>' : '') + '</div><div>' +
    '<p>Leave a question blank and ' + escape(assistantName(host) ?? 'the assistant') + ' will ask you in its own chat.</p>' +
    questions.map((q, i) => '<label>' + q + '<textarea name="answer" rows="2" maxlength="1000">' + escape(mate.answers[i]) + '</textarea></label>').join('') +
    '<p>Saved in this browser. ' + (example ? 'Use made-up details.' : 'Leave out passwords and keys.') + '</p></div></div><div class="actions">' +
    primary(mate.status === 'paused' ? 'Save & resume' : 'Save & review') +
    (mate.status === 'ready' ? '<button value="paused">Pause</button>' : '') + removeButton('teammate') + '</div>',
    (data, status) => {
      const id = mate.id;
      const assistantId = data.get('assistant');
      const setup = {id, name:data.get('name'), chat:data.get('chat'), ...(data.has('board') ? {offBoard:data.get('board') === 'off'} : {}),
        answers:data.getAll('answer').map(a => a.trim()), status:status || 'ready'};
      save({type:'move', id, assistantId}, {type:'editTeammate', ...setup});
      if (setup.status === 'ready') sheetPanel([sheetKey(state.selected, assistantId)]);
      else dialog.close();
    }, 'wide');
  $('#remove').onclick = () => removeTeammate(mate);
  if ($('#first-assistant')) $('#first-assistant').onclick = () => assistantsPanel();
  example?.addTasks(content, mate);
  const select = $('[name=assistant]');
  const describe = () => {
    const assistant = state.assistants.find(a => a.id === select.value);
    $('#chat').hidden = assistant?.separateChats !== 'yes';
    $('[name=chat]').options[0].textContent = 'Its own ' + unitFor(assistant);
    const others = assistant ? runningOn(state, assistant.id).filter(t => t.id !== mate.id) : [];
    const health = [mate, ...others].some(t => t.template === 'health-advisor');
    const notes = [];
    if (mate.assistantId && assistant?.id !== mate.assistantId)
      notes.push('Moving keeps the name and answers. You’ll copy new sheets for both assistants and check access again.');
    const note = assistant && privacyNote(assistant, {areas:otherAreas(assistant.id, mate.areaId),
      beside:health ? [mate, ...others].filter(t => t.template !== 'health-advisor').map(t => t.name) : []});
    if (note) notes.push(note);
    $('#host-notes').innerHTML = notes.map(n => '<p class="note">' + escape(n) + '</p>').join('');
  };
  select.onchange = describe;
  describe();
}

const removeButton = kind => '<button type="button" class="danger" id="remove">Remove ' + kind + '…</button>';
const noticeList = notices => notices.length ? '<h3>Tell the old chats to stop</h3>' +
  '<p>Copy these before removing. OpenStaff can’t reach those chats, and won’t show the notices again.</p>' + notices.map((n, i) =>
    '<section class="part"><label>' + escape(n.label) + '<textarea readonly rows="4">' + escape(marked(n.text)) +
    '</textarea></label><button type="button" data-notice="' + i + '">Copy</button></section>').join('') : '';
function confirmRemoval(title, html, back, remove) {
  panel(title, html + '<div class="actions"><button class="danger">' + escape(title.replace(/\?$/, '')) +
    '</button><button type="button" id="cancel">Cancel</button></div>', remove);
  content.querySelectorAll('[data-notice]').forEach(button => button.onclick = async () => {
    const done = await copyText(button.parentElement.querySelector('textarea'));
    button.textContent = done ? 'Copied ✓' : 'Copy';
    $('#error').textContent = done ? '' : 'Copying is blocked here. Copy the selected text with your keyboard.';
  });
  $('#cancel').onclick = back;
  $('#cancel').focus();
}
// Only the demo's tasks belong to teammates, so only there can open work be listed.
const taskNote = (area, mate) => {
  if (!example) return taskReminder(area);
  const tasks = example.openTasks(area.id, mate?.id);
  return !tasks.length ? '<p>No open tasks.</p>' : (mate ? '<p>These open tasks and their conversations stay. Hand them to someone else afterwards.</p>'
    : '<p>These open tasks are deleted too.</p>') + '<ul>' + tasks.map(t => '<li>' + escape(t.title) + '</li>').join('') + '</ul>';
};
const taskReminder = area => '<p>' + (hasBoard(area) ? 'OpenStaff can’t tell which Crosswalk tasks belong to a teammate. Check for open work and reassign it first.'
  : 'Check for open work and reassign it first. OpenStaff doesn’t track it.') + '</p>';

function removeTeammate(mate) {
  confirmRemoval('Remove ' + mate.name + '?', '<p>This deletes its setup and answers from this browser. It can’t be undone. Pause it instead to keep them.</p>' +
    taskNote(areaOf(), mate), () => teammateForm(mate), () => {
    save({type:'removeTeammate', id:mate.id});
    const sheet = setupSheets(state).find(s => s.key === sheetKey(mate.areaId, mate.assistantId));
    if (sheet?.status === 'changed') sheetPanel([sheet.key]);
    else dialog.close();
  });
}
function removeAssistant(assistant) {
  const mates = runningOn(state, assistant.id);
  const others = Object.fromEntries(state.assistants.filter(a => a !== assistant).map(a => [a.id, a.name]));
  confirmRemoval('Remove ' + assistant.name + '?', (mates.length ? '<p>These teammates run on it. They keep their names, answers and limits.</p><ul>' +
    mates.map(t => '<li>' + escape(t.name) + ' · ' + escape(state.areas.find(a => a.id === t.areaId).name) + '</li>').join('') +
    '</ul><label>Move them to<select name="target"><option value="">Decide later</option>' + options(others) + '</select></label>' +
    '<p>Until they have an assistant, they get no setup sheet.</p>' : '<p>No teammates run on it.</p>') +
    '<p>This only removes it from your list. Your account and its chats aren’t touched.</p>' +
    noticeList(stopNotices(state, {assistantId:assistant.id})), () => assistantsPanel(), data => {
    save({type:'removeAssistant', id:assistant.id, assistantId:data.get('target') || null});
    dialog.close();
  });
}
function removeArea(area) {
  const team = teamIn(state, area.id);
  confirmRemoval('Remove ' + area.name + '?', (team.length ? '<p>This also deletes these teammates and their answers from this browser. It can’t be undone.</p><ul>' +
    team.map(t => '<li>' + escape(t.name) + '</li>').join('') + '</ul>' : '<p>It has no teammates.</p>') +
    (team.length || example ? taskNote(area) : '') +
    '<p>Your assistants stay on your list.</p>' + noticeList(stopNotices(state, {areaId:area.id})), () => areaForm(false), () => {
    save({type:'removeArea', id:area.id});
    dialog.close();
  });
}

// Copied demo text says what it is, in case it ends up in a real assistant.
const marked = text => (example ? 'FICTIONAL EXAMPLE. Do not act on this.\n\n' : '') + text;

function sheetPanel(keys) {
  const sheets = setupSheets(state).filter(s => keys.includes(s.key));
  const buttons = [];
  const finished = new Set();
  panel(sheets.length === 1 ? 'Setup sheet for ' + assistantName(sheets[0].assistantId) : 'Setup sheets for ' + areaOf().name,
    '<p>' + (!sheets.some(s => s.parts.length) ? 'No teammate is ready yet.'
      : example ? 'This is what you would paste. The example is made up, so keep it out of your real assistants.'
      : 'Copy ' + (sheets.reduce((n, s) => n + s.parts.length, 0) > 1 ? 'each one' : 'it') + ' and ' + (sheets.every(s => fileFor(state.assistants.find(a => a.id === s.assistantId))) ? 'save it in the folder yourself.' : 'paste it into the assistant yourself.') + ' OpenStaff can’t send it or tell whether it was read.') + '</p>' +
    sheets.map(sheet => {
      const host = escape(assistantName(sheet.assistantId));
      const missing = sheet.notReady.map(t => t.name + (t.status === 'paused' ? ' (paused)' : ' (setup unfinished)')).join(', ');
      const assistant = state.assistants.find(a => a.id === sheet.assistantId);
      const found = productFor(assistant);
      // Ask once there is something to separate, here or in another area.
      const split = assistant.separateChats === 'unknown' && found?.separateChats !== 'no' &&
        runningOn(state, assistant.id).filter(t => t.status === 'ready').length > 1;
      return (sheets.length > 1 ? '<h3 class="sheets who-is">' + badge(assistantName(sheet.assistantId)) + host + '</h3>' : '') + (missing ? '<p>Not included: ' + escape(missing) + '</p>' : '') +
        (split ? '<div class="note"><p>' + (found ? host + ' can keep separate ' + found.unit + 's. Give each teammate its own?'
          : 'Can you keep separate chats or projects in ' + host + '? Then each teammate can have its own.') + '</p><button data-split="' +
          escape(sheet.assistantId) + '">Yes, split them up</button></div>' : '') +
        // Only the owner can connect Crosswalk, so it comes before pasting.
        (sheet.parts.some(p => p.text.includes('## Set up Crosswalk'))
          ? '<details class="connect"><summary>First, connect Crosswalk to ' + host + ' if you haven’t</summary><p>' + escape(setupFor(assistant).connect.replaceAll('`', '')) +
            ' Once is enough for every ' + (fileFor(assistant) ? 'folder' : 'chat') + ' there. The sheet guides the rest.</p></details>' : '') +
        (fileFor(assistant) && sheet.parts.some(p => !p.stop) ? '<p>' + host + ' reads ' + fileFor(assistant) + ' from the folder you open it in. It may also read the ones in folders above, so don’t put one teammate’s folder inside another’s. ' +
          'If the folder already has that file, add the sheet to it instead of replacing it.</p>' : '') +
        sheet.parts.map(part => {
          const where = whereToPaste(assistant, state.areas.find(a => a.id === sheet.areaId).name, part);
          const index = buttons.push([sheet.key, part.id]) - 1;
          if (!part.changed) finished.add(index);
          return '<section class="part"><div class="bar"><strong>' + escape(where) + '</strong><button data-part="' + index + '"' + (part.changed ? ' class="primary"' : '') + '>' +
            (part.changed ? 'Copy for ' + (part.stop || part.id === 'shared' ? host : escape(part.label)) : 'Copy again') + '</button>' +
            (fileFor(assistant) && !part.stop ? '<button data-file="' + index + '" data-name="' + fileFor(assistant) + '" aria-label="Download ' + fileFor(assistant) + ' for ' + escape(part.label) + '">Download</button>' : '') + '</div><textarea readonly aria-label="' +
            escape(where) + '" rows="' + (part.stop || buttons.length > 1 || sheets.length > 1 ? 5 : 12) + '">' + escape(marked(part.text)) + '</textarea></section>';
        }).join('');
    }).join('') +
    (sheets.some(s => s.parts.some(p => !p.stop)) && !example ? '<p class="note"><strong>Check that it worked.</strong> ' + (sheets.some(s => fileFor(state.assistants.find(a => a.id === s.assistantId))) ? 'After pasting, or in a new session in the folder, say' : 'After pasting, say') + ' “Who are you here, what are your limits, and what do you still need from me?” If the sheet names a Crosswalk board, also ask for its name and number there. If the answer doesn’t match, add the sheet again.</p>' : '') +
    '<div class="actions"><span id="summary" role="status"></span><button id="done">Done</button></div>', undefined, 'wide');
  const progress = () => {
    $('#summary').textContent = buttons.length ? finished.size + ' of ' + buttons.length + ' copied' : '';
    $('#done').className = finished.size === buttons.length ? 'primary' : '';
  };
  progress();
  content.querySelector('[data-part].primary')?.focus();
  $('#done').onclick = () => dialog.close();
  content.querySelectorAll('[data-split]').forEach(button => button.onclick = () => {
    try { save({type:'editAssistant', id:button.dataset.split, separateChats:'yes'}); sheetPanel(keys); }
    catch (error) { $('#error').textContent = error.message; }
  });
  const record = (index, button) => {
    const [key, partId] = buttons[index];
    try {
      save(copied(state, setupSheets(state).find(s => s.key === key), partId));
      button.textContent = button.dataset.file ? 'Downloaded ✓' : 'Copied ✓';
      const copy = content.querySelector('[data-part="' + index + '"]');
      copy.classList.remove('primary');
      delete copy.dataset.manual;
      finished.add(Number(index));
      progress();
    } catch (error) { $('#error').textContent = error.message; }
  };
  content.querySelectorAll('[data-file]').forEach(button => button.onclick = () => {
    $('#error').textContent = '';
    download(new Blob([button.closest('.part').querySelector('textarea').value + '\n'], {type:'text/markdown'}), button.dataset.name);
    record(button.dataset.file, button);
  });
  content.querySelectorAll('[data-part]').forEach(button => button.onclick = async () => {
    const area = button.closest('.part').querySelector('textarea');
    $('#error').textContent = '';
    if (!button.dataset.manual && !await copyText(area)) {
      button.dataset.manual = 'yes';
      button.textContent = 'I copied it';
      $('#error').textContent = 'Copying is blocked here. Copy the selected text with your keyboard, then choose “I copied it”.';
      return;
    }
    record(button.dataset.part, button);
  });
}
async function copyText(area) {
  try { await navigator.clipboard.writeText(area.value); return true; }
  catch {
    // The clipboard API is unavailable over plain HTTP on a LAN.
    area.focus();
    area.select();
    return document.execCommand('copy');
  }
}

// Setup lives in one browser. A file is how the owner keeps a copy or moves it.
function saveFile() {
  const now = new Date();
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');
  download(new Blob([writeSetup(state)], {type:'application/json'}), 'openstaff-setup-' + day + '.json');
}
const count = (n, name) => n + ' ' + name + (n === 1 ? '' : 's');
function filePanel() {
  panel('Back up or move', '<p>Your setup is only in this browser. A file lets you keep a copy or use it in another browser or device.</p>' +
    '<h3 class="sheets">Save</h3><p>The file holds every area, your answers and the sheets you copied. Anyone who opens it can read them, so keep it private. Board names are included. Tasks and keys aren’t.</p>' +
    '<div class="actions"><button class="primary" id="save-file">Save to a file</button></div>' +
    '<h3 class="sheets">Load</h3><label>Setup file<input type="file" id="load-file" accept=".json,application/json"></label>' +
    '<p>You’ll see what’s in it before anything changes.</p>');
  $('#save-file').onclick = () => {
    saveFile();
    $('#save-file').textContent = 'Save again';
  };
  $('#load-file').onchange = async event => {
    const input = event.target;
    const [file] = input.files;
    if (!file) return;
    $('#error').textContent = '';
    try {
      if (file.size > maxSize) throw Error('This file is too large to be a setup file.');
      const next = readSetup(await file.text());
      if (input.isConnected) reviewFile(next);
    } catch (error) {
      if (!input.isConnected) return;
      input.value = ''; // So the same file can be chosen again.
      $('#error').textContent = error.message;
    }
  };
}
function reviewFile(next) {
  const used = state.assistants.length || state.teammates.length || state.areas.length > 1;
  panel('Use this setup?', teamList(next) + (used ? '<div class="note"><p><strong>This replaces everything set up in this browser:</strong> ' +
    count(state.areas.length, 'area') + ', ' + count(state.assistants.length, 'assistant') + ' and ' + count(state.teammates.length, 'teammate') +
    '. It can’t be undone.</p><button type="button" id="save-first">Save the current setup first</button></div>' : '') +
    '<p>Only use a file you saved yourself. Its text goes into your setup sheets. Later changes don’t carry over between browsers.</p>' +
    '<div class="actions">' + primary(used ? 'Replace my setup' : 'Use this setup') + '<button type="button" id="cancel">Cancel</button></div>', () => {
      commit(next);
      dialog.close();
    });
  if (used) $('#save-first').onclick = () => {
    saveFile();
    $('#save-first').textContent = 'Save it again';
  };
  $('#cancel').onclick = filePanel;
  $('#cancel').focus();
}
const teamList = next => next.areas.map(area => '<p><strong>' + escape(area.name) + '</strong>' + (area.board ? ' · board ' + escape(area.board) : '') + '</p><ul>' +
  (teamIn(next, area.id).map(t => '<li>' + escape(t.name) + ' · ' +
    escape(t.assistantId ? 'runs on ' + next.assistants.find(a => a.id === t.assistantId).name : 'needs an assistant') +
    (t.status === 'ready' ? '' : ' · ' + (t.status === 'paused' ? 'paused' : 'unfinished')) + '</li>').join('') || '<li>No teammates yet</li>') + '</ul>').join('') +
  '<p>Assistants: ' + escape(next.assistants.map(a => a.name).join(', ') || 'none yet') + '</p>';

function reviewConversion() {
  const {confirm} = convert(pending.legacy);
  const read = () => Object.fromEntries(confirm.flatMap(({agentId}, i) => {
    const input = $('[name=host' + i + ']');
    return $('[name=type' + i + ']').value === 'teammate' ? [[agentId, input.value.trim() || null]] : [];
  }));
  panel('Review your setup', '<p>Your original setup is kept in this browser either way.</p>' +
    confirm.map((c, i) => '<fieldset><legend>What is ' + escape(c.name) + '?</legend><label>' + escape(c.name) + ' is<select name="type' + i + '">' +
      '<option value="assistant">an assistant I use</option><option value="teammate">a teammate</option></select></label>' +
      '<label id="host' + i + '" hidden>It runs on<input name="host' + i + '" maxlength="64" placeholder="Duet, Muse… or leave blank"></label></fieldset>').join('') +
    '<h3>Your team will be</h3><div id="preview" role="status"></div><div class="actions">' + primary('Use this setup') +
    '<button type="button" id="cancel">Not now</button></div>', () => {
      const next = convert(pending.legacy, read()).state;
      acceptConversion(localStorage, next, pending.raw);
      dialog.close();
      restore();
    });
  const draw = () => {
    confirm.forEach((_, i) => { $('#host' + i).hidden = $('[name=type' + i + ']').value !== 'teammate'; });
    $('#preview').innerHTML = teamList(convert(pending.legacy, read()).state);
  };
  $('form').oninput = draw;
  $('#cancel').onclick = () => dialog.close();
  draw();
}

// Rows are redrawn on save, so return focus to the same item by key.
dialog.addEventListener('close', () => {
  if (document.activeElement && document.activeElement !== document.body) return;
  ([...document.querySelectorAll('[data-key]')].find(b => b.dataset.key === lastKey) ?? $('#agents button') ?? $('#add-agent')).focus();
});
$('#add-area').onclick = () => areaForm(true);
$('#settings').onclick = () => areaForm(false);
$('#assistants').onclick = () => assistantsPanel();
$('#add-agent').onclick = addTeam;
$('#areas').onchange = e => {
  try { save({type:'select', id:e.target.value}); }
  catch (error) { e.target.value = state.selected; warn(error.message); }
};
$('#refresh').onclick = () => activity();
$('#tasks').onclick = () => activity('tasks');
$('#talk').onclick = () => activity('talk');

export const current = () => state;
export function start(options) {
  example = options;
  if (!example) {
    const move = row('move', 'Back up or move', filePanel);
    move.id = 'move';
    $('footer').append(move);
  }
  window.addEventListener('pageshow', restore);
}
if (!demo) start();
