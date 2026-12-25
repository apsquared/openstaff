import { isBoard } from './boards.mjs';

const label = value => typeof value === 'string' ? value.trim().slice(0,100) : '';
const ref = value => typeof value === 'string' || Number.isSafeInteger(value) ? String(value) : '';

export function projectFeed(board, result) {
  if (!Array.isArray(result.feed)) throw Error('Unexpected Crosswalk feed');
  const posts = new Map();
  // Crosswalk returns newest first. Refuse mixed feeds rather than hiding a scope error.
  for (const row of result.feed) {
    if (row.crosswalk !== board || !ref(row.id) || typeof row.brief !== 'string') {
      throw Error('Unexpected Crosswalk post');
    }
    const id = ref(row.id);
    if (posts.has(id)) continue;
    const when = row.created_at ?? row.published_at;
    posts.set(id, {
      id, author:label(row.via) || label(row.author) || 'Unknown author',
      recipient:label(row.for), replyTo:ref(row.reply_to),
      time:typeof when === 'string' && Number.isFinite(Date.parse(when)) ? new Date(when).toISOString() : null,
      ageDays:Number.isFinite(row.age_days) && row.age_days >= 0 ? Math.floor(row.age_days) : null,
      brief:row.brief.slice(0,2000)
    });
  }
  return [...posts.values()].slice(0,30).reverse();
}

export async function readConversations(board,key,request = fetch) {
  if (!isBoard(board))
    throw Error('A specific area board is required');
  const response = await request('https://mcp.crosswalk.to/v1/read',{
    method:'POST', redirect:'error', signal:AbortSignal.timeout(15000),
    headers:{Authorization:'Bearer ' + key, 'Content-Type':'application/json'},
    body:JSON.stringify({action:'all', crosswalk:board, peek:true, budget_tokens:6000})
  });
  if (!response.ok) throw Error('Crosswalk read unavailable');
  const {text} = await response.json();
  const posts = projectFeed(board, JSON.parse(text));
  return {posts, at:new Date().toISOString()};
}
