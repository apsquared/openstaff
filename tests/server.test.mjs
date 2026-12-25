import assert from 'node:assert/strict';
import test from 'node:test';
import { readBoard } from '../server/crosswalk.mjs';
import { taskResponse } from '../server/tasks.mjs';
import { GET } from '../api/personal-tasks.js';
import { assets, asset } from '../server/assets.mjs';
import { localConfig } from '../server/local-config.mjs';
import { acceptsLoopback } from '../server/loopback.mjs';

test('SSH forwarding accepts browser loopback hosts and matching origins only', () => {
  for (const host of ['localhost:52607', '127.0.0.1:8765', '[::1]:9876', 'localhost']) {
    assert(acceptsLoopback(host));
    assert(acceptsLoopback(host, 'http://' + host));
    assert(!acceptsLoopback(host, 'http://localhost:9999'));
    assert(!acceptsLoopback(host, 'null'));
  }
  for (const host of [undefined, 'localhost.example.org:8765', 'localhost:65536', '192.168.1.1:8765', 'localhost:80@example.org']) {
    assert(!acceptsLoopback(host));
  }
});
import { mkdtemp, writeFile, unlink, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('Local refresh picks up saved and removed keys without restarting', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'openstaff-'));
  const path = join(dir, '.env.local');
  t.after(async () => { await unlink(path); await rmdir(dir); });
  for (const key of ['', 'synthetic-one', 'synthetic-two', '']) {
    await writeFile(path, 'CROSSWALK_BOARD=personal\nCROSSWALK_KEY=' + key + '\nOTHER=ignored\n');
    const settings = await localConfig(path, join(dir, 'none'));
    assert.deepEqual(settings, { local: true, key, boards: [{board:'personal', key, first:true}] });
    const result = await taskResponse(request(), { ...settings, read: async () => ({tasks:[]}) });
    assert.equal(result.status, key ? 200 : 503);
  }
});

const row = { id: '1', crosswalk: 'personal', title: 'Example', status: 'open', details: 'PRIVATE', by: 'PRIVATE' };
const page = data => Response.json({ text: JSON.stringify({ kind: 'tasks', ...data }) });
const password = 'synthetic-password-for-testing';
const config = { boards:[{board:'personal', key:'fixture', first:true}], password };
const request = (headers = {}, method = 'GET') => new Request('https://example.invalid/api/personal-tasks', {
  method, headers: { 'X-OpenStaff':'personal', 'Sec-Fetch-Site':'same-origin', ...headers }
});
const auth = { Authorization: 'Basic ' + Buffer.from('openstaff:' + password).toString('base64') };

test('Only list the fixed board, deduplicate pages and omit private fields', async () => {
  let calls = 0;
  const result = await readBoard('personal', 'fixture', async (url, options) => {
    assert.equal(url, 'https://mcp.crosswalk.to/v1/tasks');
    assert.equal(options.method, 'POST');
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers.Authorization, 'Bearer fixture');
    assert.deepEqual(JSON.parse(options.body), {
      action:'list', crosswalk:'personal', status:'all', ...(calls ? {cursor:'next'} : {})
    });
    return calls++ ? page({total:2,done:[{...row,id:'2',status:'done'}]})
      : page({total:2, for_you:[row], open:[row], next_cursor:'next'});
  });
  assert.equal(calls, 2);
  assert.deepEqual(result.tasks.map(t => t.status), ['open','done']);
  assert(!JSON.stringify(result).includes('PRIVATE'));
});

test('Reject wrong board, partial results, invalid timestamps and upstream denial', async () => {
  for (const response of [
    page({total:1, open:[{...row,crosswalk:'other'}]}), page({total:2, open:[row]}),
    page({total:1, open:[{...row,done_at:{secret:1}}]}), new Response(null,{status:403})
  ]) await assert.rejects(readBoard('personal','fixture', async () => response));
});

test('Empty, failed and blocked responses retain their meaning', async () => {
  const empty = await readBoard('personal','fixture', async () => Response.json({text:"No tasks in 'personal'."}));
  assert.deepEqual(empty.tasks, []);
  const data = await readBoard('personal','fixture', async () => page({total:2,
    open:[{...row,blocked:true}],done:[{...row,id:'2',failed:true}]}));
  assert.deepEqual(data.tasks.map(t=>t.status), ['blocked','failed']);
});

test('Hosted route denies missing authentication, cross-site requests and writes before reading', async () => {
  let reads = 0;
  const options = {...config, read:async () => { reads++; }};
  assert.equal((await taskResponse(request(), {...options,password:''})).status, 503);
  assert.equal((await taskResponse(request(),options)).status,401);
  assert.equal((await taskResponse(request({Authorization:'Basic invalid'}),options)).status,401);
  assert.equal((await taskResponse(request({...auth,'Sec-Fetch-Site':'cross-site'}),options)).status,403);
  assert.equal((await taskResponse(request(auth,'POST'),options)).status,405);
  assert.equal(reads,0);
  assert([401,503].includes((await GET(request({Host:'127.0.0.1:8765'}))).status));
});

test('Authorized read disables caching and hides upstream failures', async () => {
  const response = await taskResponse(request(auth), {...config, read: async () => ({tasks:[]})});
  assert.equal(response.status,200);
  assert.match(response.headers.get('cache-control'),/no-store/);
  assert.deepEqual(await response.json(),{tasks:[]});
  const failed = await taskResponse(request(auth), {...config,read:async()=>{throw Error('PRIVATE');}});
  assert.equal(failed.status,502);
  assert(!(await failed.text()).includes('PRIVATE'));
});

test('Local snapshots are isolated from the hosted function', async () => {
  const snapshot = {mode:'snapshot', tasks:[]};
  assert.equal((await taskResponse(request(),{snapshot})).status,503);
  assert.deepEqual(await (await taskResponse(request(),{local:true,snapshot})).json(),snapshot);
});

test('Static allowlist excludes credentials, source and private records', async () => {
  for (const name of ['.env.local','server/tasks.mjs','api/personal-tasks.js','examples/starter/README.md','demo/../package.json','demo/sample.html','archive/sample-dashboard.tar.gz','blueprints/ROLES.md']) {
    await assert.rejects(asset(name));
  }
  for (const name of assets) assert((await asset(name)).length);
});

import { lanPolicy } from '../server/lan.mjs';

test('LAN requires the site password and allows only the local subnet and expected host', () => {
  const policy = lanPolicy({address:'192.168.1.8',cidr:'192.168.1.8/24'},'mini',8765,password);
  const headers = {host:'mini.local:8765',authorization:auth.Authorization};
  const client = '192.168.1.30';
  assert.equal(policy(client, headers),200);
  assert.equal(policy(client,{...headers,host:'192.168.1.8:8765'}),200);
  assert.equal(policy(client,{host:headers.host}),401);
  assert.equal(policy(client,{...headers,authorization:'Basic wrong'}),401);
  assert.equal(policy('192.168.2.30',headers),403);
  assert.equal(policy(client,{...headers,host:'localhost:8765'}),403);
  assert.equal(policy(client,{...headers,origin:'http://example.invalid'}),403);
  assert.throws(()=>lanPolicy({address:'0.0.0.0',cidr:'0.0.0.0/0'},'mini',8765,password));
});

test('Only authenticated LAN mode accepts missing fetch metadata', async () => {
  const req = new Request('http://mini.local:8765/api/personal-tasks',{headers:{'X-OpenStaff':'personal'}});
  const settings = {local:true,snapshot:{tasks:[]}};
  assert.equal((await taskResponse(req,settings)).status,403);
  assert.equal((await taskResponse(req,{...settings,authenticatedLan:true})).status,200);
  assert.equal((await taskResponse(req,{...settings,local:false,authenticatedLan:true})).status,403);
  req.headers.set('Sec-Fetch-Site','cross-site');
  assert.equal((await taskResponse(req,{...settings,authenticatedLan:true})).status,403);
});
