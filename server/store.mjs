// Two files on this computer hold everything: team.json (your setup) and .env.local (your key).
import { readFile, writeFile, rename, chmod } from 'node:fs/promises';
import { parseEnv } from 'node:util';
import { isBoard } from './crosswalk.mjs';
import { QUESTIONS, LONGEST } from '../app/jobs.mjs';
import { RULE_LENGTH, MOST_RULES, tidyRule } from '../app/rules.mjs';

const text = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;
const ids = value => Array.isArray(value) && value.length <= 60 && value.every(x => text(x, 80));
// Accept only the fields we know, so a damaged or hand-edited file can't break the app.
export function checkTeam(team) {
  if (!team || typeof team !== 'object' || !ids(team.agents) || !ids(team.roles)) return null;
  const extra = (list, keys) => (Array.isArray(list) ? list : []).filter(x => x && keys.every(k => text(x[k], 80))).slice(0, 40).map(x => Object.fromEntries(keys.map(k => [k, x[k].trim()])));
  const pairs = (map, ok, most = 60) => Object.fromEntries(Object.entries(map && typeof map === 'object' ? map : {}).filter(([k, v]) => text(k, 100) && ok(v)).slice(0, most));
  const boards = pairs(team.boards, isBoard);
  const answers = job => Object.fromEntries(QUESTIONS.map(([id]) => [id, job[id]]).filter(([, v]) => text(v, LONGEST)));
  const jobs = Object.fromEntries(Object.entries(pairs(team.jobs, v => v && typeof v === 'object')).map(([id, job]) => [id, answers(job)]).filter(([, job]) => Object.keys(job).length));
  const rules = [...new Set((Array.isArray(team.rules) ? team.rules : []).filter(x => text(x, RULE_LENGTH)).map(tidyRule))].slice(0, MOST_RULES);
  const byHand = [...new Set((Array.isArray(team.byHand) ? team.byHand : []).filter(x => text(x, 80)))].slice(0, 60);
  return {version:1, agents:team.agents, roles:team.roles, moreAgents:extra(team.moreAgents, ['id','name']), moreRoles:extra(team.moreRoles, ['id','name','group']),
    match:pairs(team.match, v => text(v, 80)), jobs, rules, byHand, done:pairs(team.done, v => v === true || text(v, 220) && /^[a-z0-9]+:[\w-]*:[\w-]*$/i.test(v), 400), boards:Object.fromEntries(['Work','Personal'].filter(g => boards[g]).map(g => [g, boards[g]]))};
}

const missing = error => { if (error.code !== 'ENOENT') throw error; return null; };
async function replace(file, content) {
  const next = new URL(file.href + '.new');
  await writeFile(next, content, {mode:0o600});
  await chmod(next, 0o600);
  await rename(next, file);
}
export function fileStore(folder = new URL('../', import.meta.url), env = process.env) {
  const teamFile = new URL('team.json', folder), keyFile = new URL('.env.local', folder);
  return {
    async team() {
      const saved = await readFile(teamFile, 'utf8').catch(missing);
      if (saved === null) return null;
      try { return checkTeam(JSON.parse(saved)); } catch { return null; }
    },
    saveTeam:team => replace(teamFile, JSON.stringify(team, null, 2) + '\n'),
    async key() {
      const saved = await readFile(keyFile, 'utf8').catch(missing);
      return (saved === null ? env.CROSSWALK_KEY : parseEnv(saved).CROSSWALK_KEY)?.trim() || '';
    },
    // Changes only the key line. Anything else in the file stays.
    async saveKey(key) {
      const saved = await readFile(keyFile, 'utf8').catch(missing) ?? '';
      const others = saved.split('\n').filter(line => line.trim() && !/^\s*(export\s+)?CROSSWALK_KEY\s*=/.test(line));
      await replace(keyFile, [...others, 'CROSSWALK_KEY=' + key].join('\n') + '\n');
    }
  };
}
export function memoryStore(team = null, key = '') {
  return {team:async () => team, saveTeam:async next => { team = next; }, key:async () => key, saveKey:async next => { key = next; }};
}
