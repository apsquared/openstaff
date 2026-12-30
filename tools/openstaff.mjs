// Runs OpenStaff on this computer. No install step, no database, no account.
import { createServer } from 'node:http';
import { parseArgs } from 'node:util';
import { asset, assets, types } from '../server/assets.mjs';
import { createApi } from '../server/app.mjs';
import { fileStore, memoryStore } from '../server/store.mjs';
import { sampleCrosswalk, sampleSeen, sampleTeam } from '../server/sample.mjs';
import { acceptsLoopback } from '../server/loopback.mjs';
import { lanSettings } from '../server/lan.mjs';
import { passedOn, tailscaleSettings } from '../server/tailscale.mjs';

const { values } = parseArgs({options:{demo:{type:'boolean'}, port:{type:'string'}, lan:{type:'string'}, tailscale:{type:'boolean'}}});
const port = Number(values.port ?? (values.demo ? 8766 : 8765));   // Their own ports, so the demo and your team can run side by side.
if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Choose a port between 1 and 65535.');
if (values.lan && values.tailscale) throw Error('Choose --lan or --tailscale, not both.');
const tailscale = values.tailscale ? await tailscaleSettings() : null;
const lan = values.lan ? await lanSettings(values.lan, port) : null;
const address = lan?.address ?? '127.0.0.1', host = lan ? `${lan.name}.local:${port}` : `${address}:${port}`;
const api = createApi(values.demo ? {store:memoryStore(sampleTeam, 'demo'), demo:true, seen:sampleSeen, call:sampleCrosswalk({answering:true}).call} : {store:fileStore()});

const policy = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
async function body(req) {
  const parts = [];
  let size = 0;
  for await (const part of req) { size += part.length; if (size > 200000) return null; parts.push(part); }
  return Buffer.concat(parts);
}

const server = createServer(async (req, res) => {
  const headers = {'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff', 'X-Frame-Options':'DENY', 'Referrer-Policy':'no-referrer', 'Cross-Origin-Resource-Policy':'same-origin', 'Content-Security-Policy':policy};
  const end = (status, more = {}) => res.writeHead(status, {...headers, ...more}).end();
  let remote = Boolean(lan);
  try {
    if (lan) {
      const status = lan.check(req.socket.remoteAddress, req.headers);
      if (status !== 200) return end(status, status === 401 ? {'WWW-Authenticate':'Basic realm="OpenStaff"'} : {});
    } else if (passedOn(req.headers)) {
      if (!tailscale?.check(req.headers)) return end(403);
      remote = true;
    } else if (!acceptsLoopback(req.headers.host, req.headers.origin)) return end(403);
    const path = req.url.split('?')[0];
    if (path.startsWith('/api/')) {
      if (!['GET','POST'].includes(req.method)) return end(405);
      const sent = req.method === 'POST' ? await body(req) : undefined;
      if (sent === null) return end(413);
      const answer = await api(new Request(`http://${req.headers.host}${req.url}`, {method:req.method, headers:req.headers, body:sent}), {trusted:remote});
      return res.writeHead(answer.status, {...headers, ...Object.fromEntries(answer.headers)}).end(Buffer.from(await answer.arrayBuffer()));
    }
    if (!['GET','HEAD'].includes(req.method)) return end(405);
    const name = path === '/' ? 'app/index.html' : path.slice(1);
    if (!assets.has(name)) return end(404);
    const file = await asset(name);
    res.writeHead(200, {...headers, 'Content-Type':types[name.split('.').pop()], 'Content-Length':file.length}).end(req.method === 'HEAD' ? undefined : file);
  } catch { if (!res.headersSent) end(500); else res.destroy(); }
});
server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? `Port ${port} is already in use. OpenStaff may already be running. Stop it, or add: -- --port ${port + 1}` : error.message);
  process.exit(1);
});
server.listen(port, address, () => {
  console.log(values.demo ? 'OpenStaff demo, with a made-up team. Changes are gone when you stop it.' : 'OpenStaff is running.');
  console.log(`Open http://${host}/`);
  if (tailscale) console.log(`On your other devices, open https://${tailscale.name}/\nIf that doesn’t open, run this once: tailscale serve --bg ${port}`);
  if (lan) console.log('Sign in as openstaff. The password is in .env.openstaff-password. This connection isn’t encrypted, so use it only on a network you trust.');
});
