// Tailscale Serve passes on requests from your own devices, over HTTPS, and says who sent each one.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

// A request that something else passed on is never treated as coming from this computer, whatever its Host says.
export const passedOn = headers => Object.keys(headers).some(name => name === 'forwarded' || /^(tailscale|x-forwarded)-/.test(name));

// Serve removes any Tailscale-User-Login a visitor sends and sets its own. Funnel, which is public, sets none.
export function tailscalePolicy({ name, login }) {
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)*\.ts\.net$/.test(name ?? '') || typeof login !== 'string' || !login || login === 'tagged-devices')
    throw Error('Tailscale needs a name for this computer and a person signed in. A tagged computer has no person.');
  return headers => headers.host === name && headers['tailscale-user-login'] === login &&
    headers['tailscale-funnel-request'] === undefined && (headers.origin === undefined || headers.origin === 'https://' + name);
}

const places = ['tailscale', '/opt/homebrew/bin/tailscale', '/usr/local/bin/tailscale', '/Applications/Tailscale.app/Contents/MacOS/Tailscale'];
export async function tailscaleSettings(run = promisify(execFile)) {
  for (const place of places) {
    let status;
    try { status = JSON.parse((await run(place, ['status', '--json'], {maxBuffer:20e6, timeout:10000})).stdout); }
    catch (error) { if (error.code === 'ENOENT') continue; throw Error('Tailscale didn’t answer. Open it, sign in and try again.'); }
    if (status.BackendState !== 'Running') throw Error('Tailscale isn’t connected. Open it, sign in and try again.');
    const name = status.Self?.DNSName?.replace(/\.$/, '');
    return { name, check:tailscalePolicy({name, login:status.User?.[status.Self?.UserID]?.LoginName}) };
  }
  throw Error('Tailscale isn’t installed on this computer.');
}
