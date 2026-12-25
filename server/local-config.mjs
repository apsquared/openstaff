import { readFile, appendFile } from 'node:fs/promises';
import { parseEnv } from 'node:util';
import { boardsFrom, isBoard } from './boards.mjs';

// Boards chosen or created on screen, one name per line. No keys.
const chosenFile = new URL('../.env.openstaff-boards', import.meta.url);

// Read all boards and keys together on each refresh, without modifying process.env.
export async function localConfig(file = new URL('../.env.local', import.meta.url), chosen = chosenFile) {
  const read = path => readFile(path, 'utf8').catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
  const text = await read(file);
  const env = text === null ? process.env : parseEnv(text);
  const key = env.CROSSWALK_KEY?.trim();
  const boards = boardsFrom(env);
  for (const board of (await read(chosen) ?? '').split('\n').map(line => line.trim()).filter(isBoard))
    if (!boards.some(b => b.board === board)) boards.push({board, key, first:false});
  return { local: true, key, boards };
}
export const addBoard = (name, file = chosenFile) => appendFile(file, name + '\n', {mode:0o600});
