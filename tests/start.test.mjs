// Starts the real server on a free port. Only pages are requested from the owner's
// workspace, never its API, so no saved key is read and Crosswalk is not contacted.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../tools/openstaff.mjs', import.meta.url));
async function freePort() {
  const probe = createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const { port } = probe.address();
  probe.close();
  await once(probe, 'close');
  return port;
}
async function run(t, ...args) {
  const port = await freePort();
  const child = spawn(process.execPath, [script, '--port', String(port), ...args], {stdio:['ignore', 'pipe', 'pipe']});
  t.after(() => child.kill());
  const [line] = await once(child.stdout, 'data', {signal:AbortSignal.timeout(10000)});
  return { line:String(line), url:'http://127.0.0.1:' + port };
}

test('The owner’s workspace opens by default, and --personal still works', async t => {
  await Promise.all([[], ['--personal']].map(async args => {
    const { line, url } = await run(t, ...args);
    assert.doesNotMatch(line, /demo/i);
    assert.match(await (await fetch(url)).text(), /data-mode="personal"/);
  }));
});

test('--demo opens the fictional team with live reads off', async t => {
  const { line, url } = await run(t, '--demo');
  assert.match(line, /demo/i);
  assert.match(await (await fetch(url)).text(), /data-mode="demo"/);
  for (const path of ['/api/personal-tasks', '/api/conversations', '/api/boards', '/api/my-boards'])
    assert.equal((await fetch(url + path, {headers:{'X-OpenStaff':'personal'}})).status, 404);
});

test('--demo cannot be combined with live options', async () => {
  await Promise.all([['--personal'], ['--board', 'example'], ['--snapshot']].map(async args => {
    const child = spawn(process.execPath, [script, '--port', '1', '--demo', ...args], {stdio:['ignore', 'ignore', 'pipe']});
    let error = '';
    child.stderr.on('data', data => { error += data; });
    const [code] = await once(child, 'close');
    assert.notEqual(code, 0);
    assert.match(error, /--demo/);
  }));
});
