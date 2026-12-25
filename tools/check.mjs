import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const base = fileURLToPath(new URL('../', import.meta.url));
const read = path => readFileSync(resolve(base, path), 'utf8');
const files = ['README.md', 'AGENTS.md', 'BOOTSTRAP.md', 'START-HERE.md',
  'CONSTITUTION.md', 'CONTRIBUTING.md', 'BUILD-STATUS.md'];
for (const folder of ['skills', 'tests', 'blueprints', 'recipes', 'docs', 'examples', 'demo']) {
  for (const name of readdirSync(resolve(base, folder), { recursive: true })) {
    if (name.endsWith('.md')) files.push(folder + '/' + name);
  }
}
let links = 0;
const week = 'examples/week-one';
for (const path of files) {
  const body = read(path);
  assert.equal(body.split('```').length % 2, 1, 'Open code fence in ' + path);
  if (dirname(path) === week) assert.match(body.split('\n')[0], /synthetic/i);
  for (const [, target] of body.matchAll(/\]\(([^)]+)\)/g)) {
    if (/^(https?:\/\/|#)/.test(target)) continue;
    const file = resolve(base, dirname(path), target.split('#')[0]);
    assert(statSync(file, { throwIfNoEntry: false })?.isFile(), path + ' → ' + target);
    links++;
  }
}
assert.match(read('skills/setup-organization/SKILL.md'), /^---\nname: setup-organization\ndescription: [\s\S]*\n---\n/);
function rows(path) {
  return read(path).split(/\r?\n/).filter(line => line.startsWith('| ')).slice(1)
    .map(line => line.slice(1,-1).split('|').map(value => value.trim()));
}
const roles = rows('blueprints/ROLES.md');
assert.equal(roles.length, 20);
assert.equal(new Set(roles.map(row => row[0])).size, 20);
const windows = new Map(rows(week + '/windows.md').map(([day,...times]) => [day,times]));
const plan = rows(week + '/plan.md');
assert.equal(windows.size, 5);
assert.equal(plan.length, 3);
assert.equal(new Set(plan.map(row => row[0])).size, 3);
function minute(time) {
  assert.match(time, /^(?:[01]\d|2[0-3]):[0-5]\d$/);
  const [hour, min] = time.split(':').map(Number);
  return hour * 60 + min;
}
for (const [day, start, end, id] of plan) {
  const [from, to] = windows.get(day);
  assert(minute(from) <= minute(start) && minute(end) <= minute(to), id + ' outside window');
  assert.equal(minute(end) - minute(start), 25);
  const date = new Date(day);
  assert.equal(date.toISOString().slice(0,10), day);
  assert.notEqual(date.getUTCDay(), 5, 'Friday must be free');
}
const [a,b] = windows.get('2027-03-03');
assert.equal(25 - (minute(b) - minute(a)), 5);
const fixture = JSON.parse(read(week + '/recovery.json'));
assert.match(fixture.label, /^Synthetic/);
assert.equal(fixture.observations.length, 3);
const [full, partial, unknown] = fixture.observations;
const ids = new Set(plan.map(row => row[3]));
assert.equal(ids.size, 3);
assert.deepEqual(new Set(full.exactMatches), ids);
assert.deepEqual(ids.difference(new Set(partial.exactMatches)), new Set(['CAL-03']));
assert.deepEqual(new Set(partial.confirmedAbsent), new Set(['CAL-03']));
assert.deepEqual(unknown.exactMatches, []);
assert.equal(unknown.read, 'timeout');
console.log('PASS:', files.length, 'Markdown files,', links, 'relative links, 20 roles, 5 windows, 3 slots, recovery fixtures.');
