import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

test('Update brings in committed work and leaves the team and key alone', () => {
  const dir = mkdtempSync(join(tmpdir(), 'openstaff-')), source = join(dir, 'openstaff'), mine = join(dir, 'my-openstaff');
  const git = (cwd, ...args) => execFileSync('git', ['-c','user.name=Test','-c','user.email=test@example.com','-c','commit.gpgsign=false', ...args], {cwd, stdio:'pipe'});
  const commit = text => { git(source, 'add', '-A'); git(source, 'commit', '-qm', text); };
  const update = cwd => { const r = spawnSync(process.execPath, ['tools/update.mjs'], {cwd, encoding:'utf8'}); return {code:r.status, said:r.stdout + r.stderr}; };
  try {
    mkdirSync(join(source, 'tools'), {recursive:true}); git(source, 'init', '-q');
    copyFileSync(fileURLToPath(new URL('../tools/update.mjs', import.meta.url)), join(source, 'tools/update.mjs'));
    writeFileSync(join(source, '.gitignore'), 'team.json\n.env*\n'); writeFileSync(join(source, 'page.txt'), 'one'); commit('First');
    git(dir, 'clone', '-q', source, mine);
    writeFileSync(join(mine, 'team.json'), 'my team'); writeFileSync(join(mine, '.env.local'), 'my key');

    assert.match(update(source).said, /nothing to update from/); assert.equal(update(source).code, 1);
    assert.match(update(mine).said, /^Already up to date\.\n$/);

    writeFileSync(join(source, 'page.txt'), 'two');
    assert.match(update(mine).said, /Already up to date[\s\S]*Not included/);
    assert.equal(readFileSync(join(mine, 'page.txt'), 'utf8'), 'one');

    commit('Better page');
    assert.match(update(mine).said, /^Updated:\n  Better page\n/);
    assert.equal(readFileSync(join(mine, 'page.txt'), 'utf8'), 'two');
    assert.deepEqual(['team.json','.env.local'].map(f => readFileSync(join(mine, f), 'utf8')), ['my team','my key']);
    assert(!existsSync(join(source, 'team.json')));

    writeFileSync(join(mine, 'page.txt'), 'by hand'); writeFileSync(join(source, 'page.txt'), 'three'); commit('Third');
    assert.match(update(mine).said, /nothing was updated/); assert.equal(readFileSync(join(mine, 'page.txt'), 'utf8'), 'by hand');
  } finally { rmSync(dir, {recursive:true, force:true}); }
});
