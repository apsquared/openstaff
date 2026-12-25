// Checks the documents: every link works, and the README names only commands that exist.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const base = fileURLToPath(new URL('../', import.meta.url)), read = path => readFileSync(resolve(base, path), 'utf8');
const files = [...readdirSync(base), ...['docs','tests'].flatMap(folder => readdirSync(resolve(base, folder), {recursive:true}).map(name => folder + '/' + name))].filter(name => name.endsWith('.md'));
const {scripts} = JSON.parse(read('package.json'));
let links = 0;
for (const path of files) {
  const body = read(path);
  assert.equal(body.split('```').length % 2, 1, 'Open code fence in ' + path);
  for (const [, target] of body.matchAll(/\]\(([^)]+)\)/g)) {
    if (/^(https?:\/\/|#)/.test(target)) continue;
    assert(statSync(resolve(base, dirname(path), target.split('#')[0]), {throwIfNoEntry:false}), path + ' → ' + target);
    links++;
  }
  for (const [, name] of body.matchAll(/npm run ([\w:]+)/g)) assert(scripts[name], `${path} mentions npm run ${name}, which doesn't exist`);
}
console.log(`PASS: ${files.length} documents, ${links} links, and every command they mention exists.`);
