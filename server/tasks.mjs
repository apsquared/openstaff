import { timingSafeEqual } from 'node:crypto';
import { readBoard } from './crosswalk.mjs';
import { boardList } from './boards.mjs';

function reply(status, data = null, headers = {}) {
  return Response.json(data, { status, headers: {
    'Cache-Control': 'private, no-store', 'Cross-Origin-Resource-Policy': 'same-origin', ...headers
  } });
}

export async function taskResponse(request, { boards = [], list = false, password, local = false, authenticatedLan = false, snapshot, read = readBoard }) {
  if (request.method !== 'GET') return reply(405, null, { Allow: 'GET' });
  // Plain HTTP browsers can omit Fetch Metadata. LAN requests have already
  // passed password, subnet, Host and Origin checks. No CORS preflight is accepted.
  const site = request.headers.get('sec-fetch-site');
  if (request.headers.get('x-openstaff') !== 'personal' ||
      (site !== 'same-origin' && !(local && authenticatedLan && site === null))) return reply(403);

  // The hosted function never selects local mode.
  if (!local) {
    if (!password || password.trim().length < 24) return reply(503);
    const expected = Buffer.from('Basic ' + Buffer.from('openstaff:' + password).toString('base64'));
    const actual = Buffer.from(request.headers.get('authorization') ?? '');
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
      return reply(401, null, { 'WWW-Authenticate': 'Basic realm="OpenStaff", charset="UTF-8"' });
    }
  }
  if (list) return reply(200, boardList(snapshot ? [] : boards));
  // The browser may name one of the configured boards. Without a name it gets the
  // first one. An unknown name is refused, never replaced by another board.
  const name = request.headers.get('x-openstaff-board');
  if (local && snapshot) return name ? reply(404) : reply(200, snapshot);
  const chosen = boards.find(b => name ? b.board === name : b.first);
  if (name && !chosen) return reply(404);
  if (!chosen?.key) return reply(503);
  try {
    return reply(200, await read(chosen.board, chosen.key));
  } catch {
    return reply(502);
  }
}
