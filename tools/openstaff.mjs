import { createServer } from 'node:http';
import { parseArgs } from 'node:util';
import { createInterface } from 'node:readline/promises';
import { asset, assets } from '../server/assets.mjs';
import { project } from '../server/crosswalk.mjs';
import { readConversations } from '../server/conversations.mjs';
import { taskResponse } from '../server/tasks.mjs';
import { localConfig, addBoard } from '../server/local-config.mjs';
import { myBoards } from '../server/my-boards.mjs';
import { acceptsLoopback } from '../server/loopback.mjs';
import { lanSettings } from '../server/lan.mjs';

async function hidden(label) {
  if (!process.stdin.isTTY) throw new Error('Use an interactive terminal for hidden input');
  process.stdout.write(label);
  const input = createInterface({ input: process.stdin, terminal: true });
  try {
    return (await input.question('')).trim();
  } finally {
    input.close();
    process.stdout.write('\n');
  }
}

const { values } = parseArgs({ options: {
  demo: { type: 'boolean' }, personal: { type: 'boolean' }, board: { type: 'string' }, snapshot: { type: 'boolean' },
  port: { type: 'string', default: '8765' }, lan: { type: 'string' }
} });
if (values.board && values.snapshot) throw new Error('Choose either --board or --snapshot');
// The owner's workspace is the default. --personal is the earlier way to ask for it.
if (values.demo && (values.personal || values.board || values.snapshot))
  throw new Error('--demo is fictional. Use it without --personal, --board or --snapshot');
const personal = !values.demo;
const port = Number(values.port);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid port');
const lan = values.lan ? await lanSettings(values.lan, port) : null;
const address = lan?.address ?? '127.0.0.1';
const host = lan ? lan.name + '.local:' + port : address + ':' + port;
const config = { local: true };
if (values.snapshot) {
  const data = JSON.parse(await hidden('Snapshot JSON (hidden): '));
  config.snapshot = { mode: 'snapshot', at: data.at, tasks: data.tasks.map(project) };
} else if (values.board) {
  const key = process.env.CROSSWALK_KEY || await hidden('Dedicated read-only Crosswalk key (hidden): ');
  if (!key) throw new Error('Missing read-only key');
  config.boards = [{ board: values.board, key, first: true }];
}

// Creating a board needs the owner's own workspace on this computer.
const managed = personal && !lan && !config.snapshot && !config.boards;
async function body(req) {
  let text = '';
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 4096) throw new Error('Too large');
  }
  return text;
}

const types = { html:'text/html', css:'text/css', mjs:'text/javascript', json:'application/json', md:'text/plain' };
createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  const end = status => res.writeHead(status).end();
  if (lan) {
    const status = lan.check(req.socket.remoteAddress, req.headers);
    if (status === 401) res.setHeader('WWW-Authenticate', 'Basic realm="OpenStaff LAN"');
    if (status !== 200) return end(status);
  } else if (!acceptsLoopback(req.headers.host, req.headers.origin)) return end(403);
  const path = req.url.split('?')[0];
  const manage = managed && path === '/api/my-boards';
  if (!['GET','HEAD'].includes(req.method) && !(manage && req.method === 'POST')) return end(405);
  try {
    if (manage) {
      const request = new Request('http://' + req.headers.host + path, { headers: req.headers, method: req.method,
        body: req.method === 'POST' ? await body(req) : undefined });
      const result = await myBoards(request, { ...await localConfig(), add: addBoard });
      return res.writeHead(result.status, Object.fromEntries(result.headers)).end(await result.text());
    }
    const conversations = path === '/api/conversations';
    const list = path === '/api/boards';
    if (conversations || list || path === '/api/personal-tasks') {
      if (!personal) return end(404);
      if (conversations && config.snapshot) return end(404);
      const request = new Request('http://' + req.headers.host + path, { headers: req.headers, method: req.method });
      const settings = config.snapshot || config.boards ? config : await localConfig();
      const result = await taskResponse(request, { ...settings, list, authenticatedLan: !!lan, read: conversations ? readConversations : undefined });
      return res.writeHead(result.status, Object.fromEntries(result.headers)).end(await result.text());
    }
    if (['/demo','/demo/','/demo/index.html','/demo/crosswalk.html','/demo/sample.html'].includes(path)) {
      return res.writeHead(302, { Location: '/' }).end();
    }
    const name = path === '/' ? 'demo/index.html' : path.slice(1);
    if (!assets.has(name)) return end(404);
    res.setHeader('Content-Type', types[name.split('.').pop()] + '; charset=utf-8');
    res.end(await asset(name, personal));
  } catch {
    end(500);
  }
}).on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? 'Port busy. Stop the old server or use --port 8766.' : 'Server failed to start.');
  process.exitCode = 1;
}).listen(port, address, () => console.log('Open http://' + host + '/' + (personal ? '' : ' (demo)')));
