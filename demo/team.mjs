// Assistants are what the owner has access to. Teammates each have one job,
// belong to one area and run on one assistant. See docs/ARCHITECTURE.md.
// team-view.mjs shows it, in the owner's workspace and in the demo.
import { storageKey as legacyKey } from './staff.mjs';
import { templates } from './templates.mjs';

export const teamKey = 'openstaff.team.v2';
export const kinds = ['unknown', 'subscription', 'custom'];
export const chatSupport = ['unknown', 'yes', 'no'];
export const statuses = ['draft', 'ready', 'paused'];
// Each area may have its own Crosswalk board, stored by name. Keys stay on the server.
// The original area reads the server's first board until one is chosen for it.
// It can be removed like any other, so never assume it exists.
export const boardArea = 'life';
export const hasBoard = area => Boolean(area.board) || (area.board === undefined && area.id === boardArea);
// One setup sheet per assistant per area.
export const sheetKey = (areaId, assistantId) => JSON.stringify([areaId, assistantId]);

const legacyIds = {
  'Chief of staff':'chief-of-staff', 'Trainer':'fitness-coach',
  'Calendar assistant':'calendar-assistant', 'Custom role':'custom'
};

export function initial() {
  return { version:2, selected:'life', assistants:[], areas:[{id:'life', name:'Life'}], teammates:[], copied:{} };
}

const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

function cleanName(items, name, kind) {
  const value = name?.trim();
  if (!value) throw Error('Enter a name.');
  if (items.some(i => same(i.name, value))) throw Error('That ' + kind + ' already exists. Choose another name.');
  return value;
}
function find(items, id, kind) {
  const item = items.find(i => i.id === id);
  if (!item) throw Error(kind + ' unavailable.');
  return item;
}
function newId(items, id) {
  if (!id || items.some(i => i.id === id)) throw Error('Choose a new ID.');
  return id;
}
function oneOf(values, value) {
  if (!values.includes(value)) throw Error('Unknown option.');
  return value;
}
// Blank answers are fine. The setup sheet tells the assistant to ask for them.
function checkSetup({template, answers, status, offBoard}) {
  if (!Object.hasOwn(templates, template) || !Array.isArray(answers) ||
      answers.length !== templates[template].questions.length ||
      answers.some(a => typeof a !== 'string') || !statuses.includes(status) || ![undefined, true].includes(offBoard)) throw Error('Unknown teammate setup.');
}

export const teamIn = (state, areaId = state.selected) => state.teammates.filter(t => t.areaId === areaId);
export const runningOn = (state, assistantId) => state.teammates.filter(t => t.assistantId === assistantId);

// A separate chat is a preference. It applies only if the assistant is known to support it.
export function chatFor(state, teammate) {
  const assistant = state.assistants.find(a => a.id === teammate.assistantId);
  return teammate.chat === 'own' && assistant?.separateChats === 'yes' ? 'own' : 'shared';
}

export function change(state, action) {
  const next = structuredClone(state);
  const { type, id } = action;
  switch (type) {
    case 'select':
      next.selected = find(next.areas, id, 'Area').id;
      break;
    case 'addArea':
      next.areas.push({id:newId(next.areas, id), name:cleanName(next.areas, action.name, 'area')});
      next.selected = id;
      break;
    case 'renameArea': {
      const area = find(next.areas, id, 'Area');
      area.name = cleanName(next.areas.filter(a => a !== area), action.name, 'area');
      break;
    }
    // null means no board. Two areas never share one.
    case 'setBoard': {
      const area = find(next.areas, id, 'Area');
      if (action.board === null) {
        if (id === boardArea) area.board = null;
        else delete area.board;
        break;
      }
      if (typeof action.board !== 'string' || !/^[a-z0-9_-]{1,100}$/i.test(action.board)) throw Error('Unknown board.');
      const other = next.areas.find(a => a !== area && a.board && same(a.board, action.board));
      if (other) throw Error('That board belongs to ' + other.name + '. Choose another.');
      area.board = action.board;
      break;
    }
    case 'addAssistant':
      next.assistants.push({
        id:newId(next.assistants, id), name:cleanName(next.assistants, action.name, 'assistant'),
        kind:oneOf(kinds, action.kind ?? 'unknown'),
        separateChats:oneOf(chatSupport, action.separateChats ?? 'unknown')
      });
      break;
    case 'editAssistant': {
      const assistant = find(next.assistants, id, 'Assistant');
      if (action.name !== undefined)
        assistant.name = cleanName(next.assistants.filter(a => a !== assistant), action.name, 'assistant');
      if (action.kind !== undefined) assistant.kind = oneOf(kinds, action.kind);
      if (action.separateChats !== undefined) assistant.separateChats = oneOf(chatSupport, action.separateChats);
      break;
    }
    case 'addTeammate': {
      const areaId = find(next.areas, action.areaId, 'Area').id;
      if (!Object.hasOwn(templates, action.template)) throw Error('Unknown teammate setup.');
      const teammate = {
        id:newId(next.teammates, id), areaId,
        assistantId:find(next.assistants, action.assistantId, 'Assistant').id,
        name:cleanName(teamIn(next, areaId), action.name, 'teammate'),
        template:action.template,
        answers:[...(action.answers ?? templates[action.template].questions.map(() => ''))],
        status:action.status ?? 'draft', chat:oneOf(['own', 'shared'], action.chat ?? 'own'),
        // Present only when this teammate should not use the area's Crosswalk.
        ...(action.offBoard ? {offBoard:true} : {})
      };
      checkSetup(teammate);
      next.teammates.push(teammate);
      break;
    }
    case 'editTeammate': {
      const teammate = find(next.teammates, id, 'Teammate');
      if (action.name !== undefined)
        teammate.name = cleanName(teamIn(next, teammate.areaId).filter(t => t !== teammate), action.name, 'teammate');
      if (action.answers !== undefined) teammate.answers = [...action.answers];
      if (action.status !== undefined) teammate.status = action.status;
      if (action.chat !== undefined) teammate.chat = oneOf(['own', 'shared'], action.chat);
      if (action.offBoard) teammate.offBoard = true;
      else if (action.offBoard === false) delete teammate.offBoard;
      checkSetup(teammate);
      break;
    }
    // Only the assistant changes. Identity, answers and status stay.
    case 'move':
      find(next.teammates, id, 'Teammate').assistantId = find(next.assistants, action.assistantId, 'Assistant').id;
      break;
    // Copied text stays, so the old chat's sheet turns into a stop notice.
    case 'removeTeammate':
      next.teammates.splice(next.teammates.indexOf(find(next.teammates, id, 'Teammate')), 1);
      break;
    // Teammates are kept. They move to action.assistantId, or wait for a new assistant.
    case 'removeAssistant': {
      const assistant = find(next.assistants, id, 'Assistant');
      next.assistants.splice(next.assistants.indexOf(assistant), 1);
      const target = action.assistantId ? find(next.assistants, action.assistantId, 'Assistant').id : null;
      for (const teammate of runningOn(next, id)) teammate.assistantId = target;
      for (const area of next.areas) delete next.copied[sheetKey(area.id, id)];
      break;
    }
    case 'removeArea': {
      const area = find(next.areas, id, 'Area');
      if (next.areas.length === 1) throw Error('Keep at least one area.');
      next.areas.splice(next.areas.indexOf(area), 1);
      next.teammates = next.teammates.filter(t => t.areaId !== id);
      for (const assistant of next.assistants) delete next.copied[sheetKey(id, assistant.id)];
      if (next.selected === id) next.selected = next.areas[0].id;
      break;
    }
    // What the owner last copied from a sheet in sheets.mjs. It never means an assistant read it.
    case 'copied':
      if (typeof action.key !== 'string' || !Array.isArray(action.parts)) throw Error('Unknown setup sheet.');
      if (action.parts.length) next.copied[action.key] = action.parts.map(({id, label, text}) => ({id, label, text}));
      else delete next.copied[action.key];
      break;
    default: throw Error('Unknown change.');
  }
  return next;
}

// Preview a setup saved by staff.mjs in this model. Nothing is stored.
//
// Each agent becomes an assistant and each of its roles a teammate. An agent with
// exactly one role is ambiguous: it may be a product (Muse) or already named after
// a job (Trainer). Those are listed in `confirm`. To treat one as a teammate, pass
// runsOn[agentId] with the name of its assistant, or null if not known yet.
export function convert(old, runsOn = {}) {
  if (!Array.isArray(old?.agents) || !Array.isArray(old.areas) || !old.areas.some(a => a.id === old.selected))
    throw Error('Could not read the saved setup.');
  const next = { version:2, selected:old.selected, assistants:[], areas:old.areas.map(({id, name}) => ({id, name})), teammates:[], copied:{} };
  const jobs = new Map(old.agents.map(a => [a.id, []]));
  for (const area of old.areas) {
    for (const member of area.members) {
      if (!jobs.has(member.agentId)) throw Error('Could not read the saved setup.');
      for (const role of member.roles) jobs.get(member.agentId).push({area, role});
    }
  }
  const single = old.agents.filter(a => jobs.get(a.id).length === 1);
  for (const id of Object.keys(runsOn)) {
    if (!single.some(a => a.id === id)) throw Error('Only an agent with one role can become a teammate.');
  }
  const isTeammate = agent => Object.hasOwn(runsOn, agent.id);
  const assistant = (id, name) => ({id, name, kind:'unknown', separateChats:'unknown'});
  for (const agent of old.agents) {
    if (!isTeammate(agent)) next.assistants.push(assistant(agent.id, agent.name));
  }
  for (const agent of old.agents) {
    let assistantId = agent.id;
    if (isTeammate(agent)) {
      const name = runsOn[agent.id];
      if (name === null) assistantId = null;
      else {
        if (!name?.trim()) throw Error('Enter a name.');
        let host = next.assistants.find(a => same(a.name, name));
        if (!host) next.assistants.push(host = assistant('host:' + agent.id, name.trim()));
        assistantId = host.id;
      }
    }
    for (const {area, role} of jobs.get(agent.id)) {
      const teammate = {
        // Stable, so converting the same setup twice gives the same teammates.
        id:[area.id, agent.id, role.id].join(':'), areaId:area.id, assistantId,
        name:freeName(teamIn(next, area.id), isTeammate(agent) ? agent.name : role.name, agent.name),
        template:legacyIds[role.template], answers:structuredClone(role.answers), status:role.status, chat:'own'
      };
      checkSetup(teammate);
      next.teammates.push(teammate);
    }
  }
  return { state:next, confirm:single.map(({id, name}) => ({agentId:id, name, role:jobs.get(id)[0].role.name})) };
}
function freeName(items, name, agentName) {
  const taken = value => items.some(i => same(i.name, value));
  if (!taken(name)) return name;
  const base = name + ' (' + agentName + ')';
  let value = base;
  for (let n = 2; taken(value); n++) value = base + ' ' + n;
  return value;
}

// `state` is ready to use. `legacy` needs the owner to review a conversion first.
export function open(storage) {
  const saved = storage.getItem(teamKey);
  if (saved !== null) {
    const state = JSON.parse(saved);
    if (state?.version !== 2) throw Error('Could not read the saved setup.');
    return { state };
  }
  const raw = storage.getItem(legacyKey);
  return raw === null ? { state:initial() } : { legacy:JSON.parse(raw), raw };
}

// Store a reviewed conversion beside the original, which is never changed or removed.
export function acceptConversion(storage, state, raw) {
  if (storage.getItem(teamKey) !== null || storage.getItem(legacyKey) !== raw)
    throw Error('Setup changed in another tab. Reload before saving.');
  storage.setItem(teamKey, JSON.stringify(state));
}
