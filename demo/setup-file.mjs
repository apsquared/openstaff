// A copy of the owner's setup, to keep or to load in another browser. It holds
// their answers and copied sheets, so it is private. Nothing here is uploaded.
import { change } from './team.mjs';

export const maxSize = 2_000_000;
export const writeSetup = ({version, selected, assistants, areas, teammates, copied}) =>
  JSON.stringify({app:'OpenStaff', version, selected, assistants, areas, teammates, copied}, null, 2);

const text = (value, max = 200) => {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw Error();
  return value;
};
const list = value => {
  if (!Array.isArray(value) || value.length > 500) throw Error();
  return value;
};

// Rebuilds the setup with the same rules as the screens, so a file can't add
// anything they would refuse. Unknown fields are dropped.
export function readSetup(raw) {
  let file;
  try { file = JSON.parse(raw); } catch { /* Reported below. */ }
  if (file?.app !== 'OpenStaff') throw Error('This isn’t an OpenStaff setup file.');
  if (file.version !== 2) throw Error('This file comes from a different version of OpenStaff.');
  try { return rebuild(file); }
  catch { throw Error('This setup file is damaged or incomplete. Nothing was changed.'); }
}
function rebuild(file) {
  let state = {version:2, selected:null, assistants:[], areas:[], teammates:[], copied:{}};
  const apply = action => { state = change(state, action); };
  // Holds teammates that have no assistant yet. Removing it leaves them without one.
  const nobody = '\0';
  for (const {id, name, board} of list(file.areas)) {
    apply({type:'addArea', id:text(id), name:text(name)});
    if (board !== undefined) apply({type:'setBoard', id, board});
  }
  for (const {id, name, kind, separateChats} of list(file.assistants))
    apply({type:'addAssistant', id:text(id), name:text(name), kind, separateChats});
  apply({type:'addAssistant', id:nobody, name:nobody});
  for (const {id, areaId, assistantId, name, template, answers, status, chat, offBoard} of list(file.teammates))
    apply({type:'addTeammate', id:text(id), areaId, assistantId:assistantId === null ? nobody : text(assistantId),
      name:text(name), template, answers:list(answers), status, chat, offBoard});
  apply({type:'removeAssistant', id:nobody});
  for (const [key, parts] of Object.entries(file.copied)) {
    const [areaId, assistantId] = JSON.parse(key);
    if (!state.areas.some(a => a.id === areaId) || !state.assistants.some(a => a.id === assistantId) ||
        key !== JSON.stringify([areaId, assistantId])) throw Error();
    apply({type:'copied', key, parts:list(parts).map(p => ({id:text(p.id), label:text(p.label, maxSize), text:text(p.text, maxSize)}))});
  }
  apply({type:'select', id:file.selected});
  return state;
}
