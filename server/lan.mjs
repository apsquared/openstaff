import { randomBytes, timingSafeEqual } from 'node:crypto';
import { readFile, writeFile, lstat } from 'node:fs/promises';
import { BlockList, isIPv4 } from 'node:net';
import { hostname, networkInterfaces } from 'node:os';

const privateNetworks = new BlockList();
privateNetworks.addSubnet('10.0.0.0', 8);
privateNetworks.addSubnet('172.16.0.0', 12);
privateNetworks.addSubnet('192.168.0.0', 16);

export function lanPolicy({ address, cidr }, name, port, password) {
  const prefix = Number(cidr?.split('/')[1]);
  if (!isIPv4(address) || !privateNetworks.check(address) || !Number.isInteger(prefix) || prefix < 1 || prefix > 32)
    throw Error('Select a private IPv4 LAN interface.');
  if (password.length < 24) throw Error('Invalid LAN password file.');
  const subnet = new BlockList();
  subnet.addSubnet(address, prefix);
  const hosts = new Set([address, name, name + '.local'].map(h => h + ':' + port));
  const expected = Buffer.from('Basic ' + Buffer.from('openstaff:' + password).toString('base64'));
  return (remote, headers) => {
    if (!isIPv4(remote) || !privateNetworks.check(remote) || !subnet.check(remote) ||
        !hosts.has(headers.host) || (headers.origin !== undefined && headers.origin !== 'http://' + headers.host) ||
        headers['sec-fetch-site'] === 'cross-site') return 403;
    const actual = Buffer.from(headers.authorization || '');
    return actual.length === expected.length && timingSafeEqual(actual, expected) ? 200 : 401;
  };
}

export async function lanSettings(device, port) {
  const nic = networkInterfaces()[device]?.find(i => i.family === 'IPv4' && !i.internal);
  if (!nic) throw Error('Selected LAN interface has no IPv4 address.');
  const name = hostname().split('.')[0].toLowerCase();
  const file = new URL('../.env.openstaff-password', import.meta.url);
  try {
    await writeFile(file, randomBytes(24).toString('base64url') + '\n', {flag:'wx', mode:0o600});
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
  const stat = await lstat(file);
  if (!stat.isFile() || stat.mode & 0o077) throw Error('LAN password must be an owner-only file.');
  const password = (await readFile(file, 'utf8')).trim();
  return { address:nic.address, name, check:lanPolicy(nic, name, port, password) };
}
