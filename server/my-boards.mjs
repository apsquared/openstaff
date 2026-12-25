// The only file that changes anything in Crosswalk, and it can do one thing: create a
// private board when the owner asks. tools/openstaff.mjs offers it on this computer
// only. There is no Vercel route for it.
import { isBoard } from './boards.mjs';
import { readBoard } from './crosswalk.mjs';
import { boardText, isNewBoard, isAreaName } from '../demo/new-board.mjs';

const reply = (status, data) => Response.json(data, {status, headers:{'Cache-Control':'private, no-store', 'Cross-Origin-Resource-Policy':'same-origin'}});
const say = (status, message) => reply(status, {message});
const refused = 'Your Crosswalk key can’t do this. It may be read-only.';

const crosswalks = (key, body, call) =>
  call('https://mcp.crosswalk.to/v1/crosswalks', {
    method:'POST', redirect:'error', signal:AbortSignal.timeout(15000),
    headers:{Authorization:'Bearer ' + key, 'Content-Type':'application/json'}, body:JSON.stringify(body)
  });
// The owner's private group boards. Public ones, personal feeds and chats between two
// people are left out, and so is any row that doesn't clearly say it is private.
async function privateBoards(key, call) {
  const response = await crosswalks(key, {action:'list'}, call);
  if ([401, 403].includes(response.status)) return {refused:true, boards:[]};
  if (!response.ok) throw Error('Crosswalk list unavailable');
  const result = JSON.parse((await response.json()).text);
  const rows = Object.values(result).filter(Array.isArray).concat(Array.isArray(result) ? [result] : []).flat();
  return {refused:false, boards:[...new Set(rows.filter(r => r && r.visibility === 'private' && !r.personal && !r.with &&
    typeof r.slug === 'string' && isBoard(r.slug)).map(r => r.slug))]};
}

let creating = false;
export async function myBoards(request, {key, boards, add, call = fetch}) {
  if (request.headers.get('x-openstaff') !== 'personal' || request.headers.get('sec-fetch-site') !== 'same-origin') return reply(403, null);
  if (!key) return say(503, 'Add your Crosswalk key to .env.local as CROSSWALK_KEY, then reopen this panel.');
  if (request.method === 'GET') {
    try { return reply(200, await privateBoards(key, call)); }
    catch { return reply(200, {refused:false, boards:[]}); } // Creating can still work.
  }
  // A page on another site can't send this, but check the sender again before a write.
  if (request.method !== 'POST' || request.headers.get('origin') !== new URL(request.url).origin ||
      request.headers.get('content-type') !== 'application/json') return reply(403, null);
  let body;
  try { body = await request.json(); } catch { return say(400, 'Unknown request.'); }
  const {action, board, area} = body ?? {};
  if (action === 'use') {
    try { if (!(await privateBoards(key, call)).boards.includes(board)) return say(404, 'That board isn’t one of your private boards.'); }
    catch { return say(502, 'Couldn’t check that board. Try again.'); }
    if (!boards.some(b => b.board === board)) await add(board);
    return reply(200, {board});
  }
  if (action !== 'create') return say(400, 'Unknown request.');
  if (!isNewBoard(board)) return say(400, 'Use 2 to 63 lowercase letters and digits for the board name.');
  if (!isAreaName(area)) return say(400, 'Enter an area name first.');
  if (creating) return say(409, 'A board is already being created. Wait a moment.');
  creating = true;
  try { return await create({key, boards, add, call, board, area}); }
  finally { creating = false; }
}
async function create({key, boards, add, call, board, area}) {
  const mine = () => privateBoards(key, call).then(r => r.boards.includes(board), () => false);
  if (boards.some(b => b.board === board) || await mine()) return say(409, 'You already have a board with that name. Choose it from the list.');
  let done = false;
  try {
    const response = await crosswalks(key, {action:'create', crosswalk:board, ...boardText(area), tasks:[], visibility:'private', read_default:'off'}, call);
    if ([401, 403].includes(response.status)) return say(403, refused + ' Nothing was created.');
    if (response.status >= 400 && response.status < 500) return say(409, 'Crosswalk didn’t accept that name. It may be taken. Try another one.');
    done = response.ok;
  } catch { /* It may still have been made, so look before saying anything. */ }
  // Its own list proves it is private and mine. Being able to read it is enough only
  // when Crosswalk also said it was created.
  const confirmed = await mine() || (done && await readBoard(board, key, call).then(() => true, () => false));
  if (!confirmed) return say(502, 'Crosswalk didn’t confirm the new board. Reopen this panel to see if it is listed before trying again.');
  try { await add(board); }
  catch { return say(500, 'The board was created, but couldn’t be saved here. Reopen this panel and choose it.'); }
  return reply(200, {board});
}
