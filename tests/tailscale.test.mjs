// Who gets in through Tailscale. The network, the names and the tailscale command are made up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { chmod, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { request } from 'node:http';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { passedOn, tailscalePolicy, tailscaleSettings } from '../server/tailscale.mjs';

const name = 'mini.crumb-bakery.ts.net', login = 'owner@bakery.example';
const status = {BackendState:'Running', Self:{DNSName:name + '.', UserID:7}, User:{7:{LoginName:login}}};
const visit = {host:name, 'tailscale-user-login':login, 'x-forwarded-for':'100.64.0.2'};

test('Through Tailscale, only you get in, and only at the one address', () => {
  const check = tailscalePolicy({name, login});
  assert(check(visit)); assert(check({...visit, origin:'https://' + name}));
  for (const wrong of [{'tailscale-user-login':'guest@bakery.example'}, {'tailscale-user-login':undefined}, {'tailscale-user-login':''}, {host:'127.0.0.1:8765'}, {host:'other.crumb-bakery.ts.net'},
    {host:name + ':8443'}, {origin:'http://' + name}, {origin:'https://evil.example'}, {origin:'null'}, {'tailscale-funnel-request':'?1'}]) assert(!check({...visit, ...wrong}), JSON.stringify(wrong));
  for (const wrong of [{name, login:undefined}, {name, login:'tagged-devices'}, {name:undefined, login}, {name:'evil.example', login}]) assert.throws(() => tailscalePolicy(wrong));
  assert(!passedOn({host:'127.0.0.1:8765', 'user-agent':'x'}));
  for (const header of ['forwarded','x-forwarded-for','tailscale-user-login']) assert(passedOn({[header]:''}));
});

test('The name and the login come from Tailscale, and a problem with it is said plainly', async () => {
  const says = value => async () => ({stdout:JSON.stringify(value)}), fails = code => async () => { throw Object.assign(Error('no'), {code}); };
  const found = await tailscaleSettings(says(status));
  assert.equal(found.name, name); assert(found.check(visit));
  await assert.rejects(tailscaleSettings(says({...status, BackendState:'Stopped'})), /isn’t connected/);
  await assert.rejects(tailscaleSettings(says({...status, User:{7:{LoginName:'tagged-devices'}}})), /no person/);
  await assert.rejects(tailscaleSettings(fails('ENOENT')), /isn’t installed/);
  await assert.rejects(tailscaleSettings(fails(1)), /didn’t answer/);
});

async function serve(args, env) {
  const probe = createServer().listen(0, '127.0.0.1'); await once(probe, 'listening');
  const { port } = probe.address(); probe.close(); await once(probe, 'close');
  const child = spawn(process.execPath, [fileURLToPath(new URL('../tools/openstaff.mjs', import.meta.url)), '--demo', '--port', String(port), ...args], {env, stdio:['ignore','pipe','inherit']});
  await Promise.race([once(child.stdout, 'data'), once(child, 'exit').then(() => { throw Error('It didn’t start.'); })]);
  const ask = (path, headers, body) => new Promise((resolve, reject) => {
    const req = request({host:'127.0.0.1', port, path, method:body ? 'POST' : 'GET', headers}, res => { res.resume(); res.on('end', () => resolve(res.statusCode)); });
    req.on('error', reject); req.end(body);
  });
  return {port, ask, stop:async () => { const gone = once(child, 'exit'); child.kill(); await gone; }};
}
const page = {'x-openstaff':'1', 'sec-fetch-site':'same-origin'};

test('A visit through Tailscale can’t pass for this computer', {skip:process.platform === 'win32' && 'Uses a shell script'}, async () => {
  const folder = await mkdtemp(join(tmpdir(), 'openstaff-')), fake = join(folder, 'tailscale');
  let on, off;
  try {
    await writeFile(fake, `#!/bin/sh\necho '${JSON.stringify(status)}'\n`); await chmod(fake, 0o755);
    const env = {...process.env, PATH:folder + delimiter + dirname(process.execPath) + delimiter + process.env.PATH};
    on = await serve(['--tailscale'], env); off = await serve([], env);
    const post = {...page, 'content-type':'application/json'}, key = JSON.stringify({key:'made-up'});
    assert.equal(await on.ask('/', visit), 200);
    assert.equal(await on.ask('/api/state', {...visit, ...page}), 200);
    assert.equal(await on.ask('/', {...visit, 'tailscale-user-login':'guest@bakery.example'}), 403);
    assert.equal(await on.ask('/', {...visit, host:'127.0.0.1:' + on.port}), 403);      // Says it is this computer, but came through Tailscale.
    assert.equal(await on.ask('/', {host:name}), 403);
    assert.equal(await on.ask('/api/key', {...visit, ...post, origin:'https://' + name}, key), 403);
    assert.equal(await on.ask('/api/state', {...visit, ...page, 'sec-fetch-site':'cross-site'}), 403);
    assert.equal(await on.ask('/api/state', {host:'127.0.0.1:' + on.port, ...page}), 200);
    assert.equal(await off.ask('/', visit), 403);                                       // Tailscale was pointed here, but openstaff wasn't told.
    assert.equal(await off.ask('/', {...visit, host:'127.0.0.1:' + off.port}), 403);
    assert.equal(await off.ask('/', {host:'127.0.0.1:' + off.port}), 200);
  } finally { await on?.stop(); await off?.stop(); await rm(folder, {recursive:true, force:true}); }
});
