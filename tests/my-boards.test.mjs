import test from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, writeFile, readFile, stat, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { request as http } from 'node:http';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { myBoards } from '../server/my-boards.mjs';
import { localConfig, addBoard } from '../server/local-config.mjs';
import { boardText, isNewBoard, suggestName } from '../demo/new-board.mjs';

const origin = 'http://127.0.0.1:8765';
const text = value => Response.json({text:typeof value === 'string' ? value : JSON.stringify(value)});
// A stand-in for Crosswalk. `fail` changes how create answers.
function fake({boards = [], fail, listFails, unreadable} = {}) {
  const calls = [], added = [];
  const call = async (url, options) => {
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers.Authorization, 'Bearer KEY');
    const body = JSON.parse(options.body);
    calls.push([new URL(url).pathname, body]);
    if (url.endsWith('/v1/tasks')) return boards.some(b => b.slug === body.crosswalk) && !unreadable
      ? text("No tasks in '" + body.crosswalk + "'.") : new Response(null, {status:404});
    if (body.action === 'list') return listFails ? (listFails === 'words' ? text('You have some boards.') : new Response(null, {status:listFails}))
      : text({kind:'crosswalks', crosswalks:boards});
    if (fail === 'taken') return new Response(null, {status:409});
    if (fail === 'key') return new Response(null, {status:403});
    if (fail !== 'lost') boards.push({slug:body.crosswalk, visibility:'private'});
    if (fail === 'late' || fail === 'lost') throw Error('PRIVATE timeout');
    return text('Invite code: ' + body.crosswalk + '/SECRET');
  };
  const send = async (body, headers = {}, method = 'POST', extra = {}) => {
    const response = await myBoards(new Request(origin + '/api/my-boards', {method, body:method === 'POST' ? JSON.stringify(body) : undefined,
      headers:{'X-OpenStaff':'personal', 'Sec-Fetch-Site':'same-origin', Origin:origin, 'Content-Type':'application/json', ...headers}}),
      {key:'KEY', boards:[{board:'listed', key:'KEY'}], add:async name => { added.push(name); }, call, ...extra});
    return {status:response.status, body:await response.text()};
  };
  const creates = () => calls.filter(([, b]) => b.action === 'create');
  return {send, calls, creates, added};
}
const create = {action:'create', board:'biz1', area:'Business'};

test('Creates one private board with exactly the text the screen shows', async () => {
  const f = fake();
  assert.deepEqual(await f.send(create), {status:200, body:'{"board":"biz1"}'});
  assert.deepEqual(f.creates(), [['/v1/crosswalks', {action:'create', crosswalk:'biz1', ...boardText('Business'), tasks:[], visibility:'private', read_default:'off'}]]);
  assert.deepEqual(f.added, ['biz1']);
  // Creating is the only change it can make, whatever else is sent along.
  await f.send({...create, board:'biz2', visibility:'public', people:['x@example.invalid'], tasks:['x']});
  assert.deepEqual(Object.keys(f.creates()[1][1]).sort(), Object.keys(f.creates()[0][1]).sort());
  assert.equal(f.creates()[1][1].visibility, 'private');
  assert(f.calls.every(([path, b]) => ['create','list'].includes(b.action) && ['/v1/crosswalks','/v1/tasks'].includes(path)));
});

test('Requests from elsewhere, bad names and unknown actions reach nothing', async () => {
  const f = fake();
  for (const headers of [{Origin:'http://evil.invalid'}, {Origin:''}, {'Sec-Fetch-Site':'cross-site'}, {'X-OpenStaff':''}, {'Content-Type':'text/plain'}])
    assert.equal((await f.send(create, headers)).status, 403);
  for (const board of ['Biz', 'a', 'a-b', 'a/b', 'x'.repeat(64), '', null, {}]) assert.equal((await f.send({...create, board})).status, 400);
  for (const area of ['', ' ', 'a\nb', 'x'.repeat(65), 3]) assert.equal((await f.send({...create, area})).status, 400);
  for (const body of [null, [], {action:'delete', board:'biz1'}, {action:'join', board:'biz1'}]) assert.equal((await f.send(body)).status, 400);
  assert.equal((await f.send(create, {}, 'POST', {key:''})).status, 503);
  assert.deepEqual(f.calls, []);
});

test('A taken name or a limited key creates nothing and says so', async () => {
  for (const [fail, status, message] of [['taken', 409, /may be taken/], ['key', 403, /read-only.*Nothing was created/]]) {
    const f = fake({fail});
    const result = await f.send(create);
    assert.equal(result.status, status);
    assert.match(result.body, message);
    assert.deepEqual(f.added, []);
  }
});

test('A dropped connection is checked, never assumed, and never repeated', async () => {
  // It was made after all.
  const late = fake({fail:'late'});
  assert.equal((await late.send(create)).status, 200);
  assert.equal(late.creates().length, 1);
  // Trying again finds it instead of creating another.
  assert.match((await late.send(create)).body, /already have a board/);
  assert.equal(late.creates().length, 1);
  // It was not made, or can't be checked.
  for (const options of [{fail:'lost'}, {fail:'late', listFails:500}, {listFails:500, unreadable:true}]) {
    const f = fake(options);
    const result = await f.send(create);
    assert.equal(result.status, 502);
    assert.match(result.body, /didn’t confirm/);
    assert.doesNotMatch(result.body, /PRIVATE|SECRET/);
    assert.equal(f.creates().length, 1);
    assert.deepEqual(f.added, []);
  }
  // If the list can't be read, a confirmed creation is checked by reading the board.
  for (const listFails of [500, 'words']) assert.equal((await fake({listFails}).send(create)).status, 200);
});

test('Two clicks at once create one board', async () => {
  const f = fake();
  const results = await Promise.all([f.send(create), f.send(create)]);
  assert.deepEqual(results.map(r => r.status).sort(), [200, 409]);
  assert.equal(f.creates().length, 1);
});

test('Only the owner’s private group boards are listed or accepted', async () => {
  const boards = [{slug:'fam-1', visibility:'private'}, {slug:'lobby', visibility:'public'}, {slug:'unclear'}, {slug:'agents', visibility:'private'},
    {slug:'me-notes', visibility:'private', personal:true}, {slug:'duo', visibility:'private', with:'Sam'}, {slug:'a/b', visibility:'private'}, null];
  const f = fake({boards});
  assert.deepEqual(JSON.parse((await f.send(null, {}, 'GET')).body), {refused:false, boards:['fam-1']});
  assert.equal((await f.send({action:'use', board:'fam-1'})).status, 200);
  for (const board of ['lobby', 'unclear', 'me-notes', 'duo', 'other']) assert.equal((await f.send({action:'use', board})).status, 404);
  assert.deepEqual(f.added, ['fam-1']);
  assert.deepEqual(JSON.parse((await fake({listFails:403}).send(null, {}, 'GET')).body), {refused:true, boards:[]});
  assert.deepEqual(JSON.parse((await fake({listFails:'words'}).send(null, {}, 'GET')).body), {refused:false, boards:[]});
});

test('Chosen boards are kept as names in an owner-only file and use the main key', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'openstaff-'));
  t.after(() => rm(dir, {recursive:true}));
  const env = join(dir, 'env'), chosen = join(dir, 'boards');
  await writeFile(env, 'CROSSWALK_BOARD=life\nCROSSWALK_KEY=KEY\n');
  await addBoard('biz1', chosen);
  await addBoard('life', chosen);
  assert.equal((await stat(chosen)).mode & 0o077, 0);
  assert.doesNotMatch(await readFile(chosen, 'utf8'), /KEY/);
  assert.deepEqual((await localConfig(env, chosen)).boards, [{board:'life', key:'KEY', first:true}, {board:'biz1', key:'KEY', first:false}]);
});

test('T18 · A new board’s charter says what needs approval and who owns a task', () => {
  const {charter} = boardText(' Business ');
  for (const term of ['my Business team', 'Anything that leaves this board', 'Spending, booking or deleting', 'covers that one action',
    'Silence is not acceptance', 'meant for someone else alone', 'two to four options', 'say how you know', 'two rounds of review'])
    assert(charter.includes(term), term);
  assert(boardText('x'.repeat(64)).charter.length < 2000);
});

test('Suggested names are valid', () => {
  for (const name of ['Business', 'Übung & Co', '東京', '', 'x'.repeat(64)]) assert(isNewBoard(suggestName(name, '1234')), name);
});

test('The real server creates a board, then reads it, but not in the demo or with --board', async t => {
  // A copy without the owner's settings, with Crosswalk replaced before it starts.
  const dir = await mkdtemp(join(tmpdir(), 'openstaff-'));
  t.after(() => rm(dir, {recursive:true}));
  for (const name of ['tools', 'server', 'demo']) await cp(fileURLToPath(new URL('../' + name, import.meta.url)), join(dir, name), {recursive:true});
  await writeFile(join(dir, 'package.json'), '{"type":"module"}');
  await writeFile(join(dir, '.env.local'), 'CROSSWALK_KEY=KEY\n');
  await writeFile(join(dir, 'fake.mjs'), `const made = [];
    globalThis.fetch = async (url, o) => { const b = JSON.parse(o.body);
      if (b.action === 'create') made.push({slug:b.crosswalk, visibility:'private'});
      return Response.json({text:url.endsWith('/tasks') ? "No tasks in '" + b.crosswalk + "'." : JSON.stringify({crosswalks:made})}); };`);
  const start = async (port, ...args) => {
    const child = spawn(process.execPath, ['--import', pathToFileURL(join(dir, 'fake.mjs')).href, join(dir, 'tools/openstaff.mjs'), '--port', String(port), ...args],
      {stdio:['ignore', 'pipe', 'inherit'], env:{...process.env, CROSSWALK_KEY:'KEY'}});
    t.after(() => child.kill());
    await once(child.stdout, 'data', {signal:AbortSignal.timeout(10000)});
    return (method, path, body, headers = {}) => new Promise((resolve, reject) => {
      const host = '127.0.0.1:' + port;
      const req = http('http://' + host + path, {method, headers:{'X-OpenStaff':'personal', 'Sec-Fetch-Site':'same-origin', Origin:'http://' + host, 'Content-Type':'application/json', ...headers}}, res => {
        let data = ''; res.on('data', d => { data += d; }).on('end', () => resolve([res.statusCode, data]));
      }).on('error', reject);
      req.end(body && JSON.stringify(body));
    });
  };
  const base = 20000 + Math.floor(Math.random() * 20000);
  const [ask, demo, single] = await Promise.all([start(base), start(base + 1, '--demo'), start(base + 2, '--board', 'x')]);
  assert.deepEqual(await ask('POST', '/api/my-boards', create), [200, '{"board":"biz1"}']);
  assert.deepEqual(JSON.parse((await ask('GET', '/api/boards'))[1]).boards, ['biz1']);
  assert.equal((await ask('GET', '/api/personal-tasks', null, {'X-OpenStaff-Board':'biz1'}))[0], 200);
  assert.equal(await readFile(join(dir, '.env.openstaff-boards'), 'utf8'), 'biz1\n');
  assert.equal((await ask('POST', '/api/personal-tasks', create))[0], 405);
  assert.equal((await ask('POST', '/api/my-boards', create, {Origin:'http://evil.invalid'}))[0], 403);
  assert.equal((await ask('POST', '/api/my-boards', {...create, area:'x'.repeat(5000)}))[0], 500);
  for (const other of [demo, single]) {
    assert.equal((await other('GET', '/api/my-boards'))[0], 404);
    assert.equal((await other('POST', '/api/my-boards', create))[0], 405);
  }
});
