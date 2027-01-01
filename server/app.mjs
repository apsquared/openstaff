// The app's own API. It answers the page on this computer (or your own devices, over your LAN or Tailscale)
// and only ever touches the boards chosen in Team setup.
import { connect, crosswalk, isBoard, isId, isTopic, Problem } from './crosswalk.mjs';
import { checkTeam } from './store.mjs';
import { plan, withByHand, withAlone } from '../app/plan.mjs';
import { RULE_LENGTH, MOST_RULES, tidyRule } from '../app/rules.mjs';

const reply = (status, data) => Response.json(data, {status, headers:{'Cache-Control':'private, no-store', 'Cross-Origin-Resource-Policy':'same-origin'}});
// Names an agent. An address with @ could invite a person to the board, so it never goes through.
const agentName = value => { const name = words(value, 100); if (name?.includes('@')) throw new Problem(400, 'Pick one of your agents.'); return name; };
const onceKey = value => typeof value === 'string' && /^[\w-]{8,64}$/.test(value) ? value : crypto.randomUUID();
const words = (value, max) => typeof value === 'string' && value.trim() && value.trim().length <= max ? value.trim() : null;

// The boards openstaff can make. The first word of the description is how it recognizes them later.
const charter = kind => `For me and the agents on my ${kind} team. Keep ${kind} tasks, results and handoffs here, and nothing else. What openstaff posts or answers comes from me.\n\nPosts are for everyone on this board. Leave the recipient blank unless you need one particular agent to act or answer.`;
const NEW_BOARDS = {
  Work:{about:'Work: tasks and messages for my agent team.', charter:charter('work')},
  Personal:{about:'Personal: tasks and messages for my agent team.', charter:charter('personal')}
};

export function createApi({store, demo = false, seen = null, call, request = fetch}) {
  let current = {key:null, account:null};
  async function account() {
    if (call) return current.account ??= crosswalk(call);
    const key = await store.key();
    if (!key) throw new Problem(503, 'Add your Crosswalk key in Team setup first.');
    if (current.key !== key) current = {key, account:crosswalk(connect(key, request))};
    return current.account;
  }
  const chosen = async name => {
    const team = await store.team();
    if (!isBoard(name) || !Object.values(team?.boards ?? {}).includes(name)) throw new Problem(404, 'That board isn’t part of your team.');
    return name;
  };
  // Each team's board, and the names its roles sign with.
  const teams = async () => {
    const team = await store.team(), p = team && plan(team);
    if (!p?.groups.length || p.groups.some(g => !team.boards[g])) throw new Problem(409, 'Choose your boards first.');
    if (new Set(p.groups.map(g => team.boards[g])).size < p.groups.length) throw new Problem(409, 'Work and Personal use the same board. Choose two different ones first.');
    return p.groups.map(g => ({group:g, board:team.boards[g], roles:p.team(g).map(r => r.label)}));
  };
  const routes = {
    'GET state':async () => ({team:await store.team(), key:Boolean(call || await store.key()), demo, seen}),
    'GET boards':async () => ({boards:(await (await account()).boards(true)).boards.map(({name, about}) => ({name, about}))}),
    'GET board':async q => (await account()).board(await chosen(q.get('name'))),
    'GET message':async q => { await chosen(q.get('board')); if (!isId(q.get('id'))) throw new Problem(400, 'Unknown message.'); return (await account()).message(q.get('id')); },
    'GET task':async q => { await chosen(q.get('board')); if (!isId(q.get('id'))) throw new Problem(400, 'Unknown task.'); return (await account()).task(q.get('id')); },
    'POST team':async (q, body) => {
      const team = checkTeam(body);
      if (!team) throw new Problem(400, 'That setup couldn’t be read.');
      await store.saveTeam(team);
      return {team};
    },
    'POST make':async (q, body) => {
      if (!Object.hasOwn(NEW_BOARDS, body.group)) throw new Problem(400, 'Choose Work or Personal.');
      return {name:await (await account()).makeBoard({group:body.group, ...NEW_BOARDS[body.group], old:Array.isArray(body.old) ? body.old.filter(isBoard) : []})};
    },
    'GET access':async () => {
      const me = await account(), {waiting, boards, roles} = await me.checkup(await teams()), known = (await me.boards()).boards;
      // On a board openstaff made, only your team belongs. On one you already had, other agents may be there for a reason.
      return {waiting, roles, boards:boards.map(b => ({...b, made:known.find(k => k.name === b.board)?.about === NEW_BOARDS[b.group].about}))};
    },
    'POST apart':async (q, body) => {
      const leave = Object.fromEntries(Object.keys(NEW_BOARDS).map(g => [g, (Array.isArray(body.leave?.[g]) ? body.leave[g] : []).filter(x => typeof x === 'string')]));
      return (await account()).keepApart(await teams(), leave);
    },
    'POST check':async (q, body) => (await account()).rollCall(await teams(), onceKey(body.once), body.missing === true),
    // Saved first, so a rule that only reached some roles still shows, with a button to tell the rest.
    // Sending the same rule again tells only the roles that haven't been told.
    'POST rule':async (q, body) => {
      const text = typeof body.text === 'string' ? tidyRule(body.text) : '';
      if (!text || text.length > RULE_LENGTH) throw new Problem(400, `Write the rule in up to ${RULE_LENGTH} characters.`);
      const boards = await teams(), team = await store.team(), rules = [...new Set([...team.rules ?? [], text])];
      if (rules.length > MOST_RULES) throw new Problem(400, `You can have up to ${MOST_RULES} rules. Take one out first.`);
      await store.saveTeam({...team, rules});
      return {team:await store.team(), ...await (await account()).announce(boards, rules, text, onceKey(body.once))};
    },
    // Saved last, so a rule that couldn't be taken out everywhere is still listed and you can try again.
    'POST unrule':async (q, body) => {
      const boards = await teams(), team = await store.team(), rules = (team.rules ?? []).filter(r => r !== body.text);
      if (rules.length === (team.rules ?? []).length) throw new Problem(404, 'That rule isn’t in your list anymore.');
      const done = await (await account()).withdraw(boards, rules, body.text);
      await store.saveTeam({...await store.team(), rules});
      return {team:await store.team(), ...done};
    },
    // Whether you'd rather start a role yourself. It stays on this computer, and nothing goes to Crosswalk.
    'POST hand':async (q, body) => {
      const team = await store.team();
      if (!team || !plan(team).roles.some(r => r.id === body.role)) throw new Problem(404, 'That role isn’t on your team anymore.');
      await store.saveTeam({...team, byHand:withByHand(team, body.role, body.on === true)});
      return {team:await store.team()};
    },
    // Whether you've given a role the text that asks it to check by itself. This stays on this computer too.
    'POST alone':async (q, body) => {
      const team = await store.team(), p = team && plan(team), role = p?.groups.flatMap(g => p.team(g)).find(r => r.id === body.role);
      if (!role) throw new Problem(404, 'That role isn’t on your team anymore.');
      await store.saveTeam({...team, done:withAlone(team, role, body.on === true ? new Date().toLocaleDateString('en-CA') : '')});
      return {team:await store.team()};
    },
    'POST key':async (q, body, {remote}) => {
      if (remote) throw new Problem(403, 'Add the key on the computer that runs OpenStaff.');
      const key = words(body.key, 400);
      if (!key || /\s/.test(key)) throw new Problem(400, 'Paste the whole key, with no spaces.');
      if (!call) await crosswalk(connect(key, request)).boards();   // Only keep a key that works.
      await store.saveKey(key);
      return {key:true};
    },
    'POST send':async (q, body) => {
      const board = await chosen(body.board), text = words(body.text, 2000), topic = body.topic ?? 'general';
      if (!text) throw new Problem(400, 'Messages can be up to 2,000 characters.');
      if (!isTopic(topic)) throw new Problem(400, 'Topic names use lowercase letters, numbers and hyphens.');
      const me = await account(), to = agentName(body.to), message = {board, topic, text, once:onceKey(body.once), replyTo:isId(body.replyTo) ? body.replyTo : ''};
      if (to) return {sent:true, ...await me.send({...message, to})};
      // No name means everyone: each role that works on this board.
      const team = await store.team(), p = plan(team), labels = p.groups.filter(g => team.boards[g] === board).flatMap(g => p.team(g).map(r => r.label));
      return {sent:true, ...await me.sendAll({...message, labels})};
    },
    'POST task':async (q, body) => {
      const board = await chosen(body.board), title = words(body.title, 500);
      if (!title) throw new Problem(400, 'Say what needs doing, in up to 500 characters.');
      const {reached} = await (await account()).addTask({board, title, to:agentName(body.to), once:onceKey(body.once)});
      return {added:true, reached};
    },
    'POST answer':async (q, body) => {
      const board = await chosen(body.board), choice = words(body.choice, 200), changes = words(body.changes, 2000), reply = words(body.reply, 1500);
      if (!isId(body.id) || (!choice && !changes && !reply)) throw new Problem(400, 'Choose an answer first.');
      const me = await account(), task = (await me.board(board)).tasks.find(t => t.id === body.id);
      // Answer only what is waiting on you, on this board. Never finish an agent's work from here. One that's stuck can get a reply.
      if (!task || (reply ? task.for === 'you' || !task.for || task.status !== 'stuck' : task.for !== 'you' || !['open','stuck'].includes(task.status))) throw new Problem(409, 'That task isn’t waiting on you any more. Refresh to see where it is.');
      if (typeof body.updated === 'string' && body.updated !== task.updated) throw new Problem(409, 'That task changed while you were reading it. Look at it again, then answer.');
      if (reply) await me.unstick({board, task, text:reply, topic:isTopic(body.topic) ? body.topic : 'general', once:onceKey(body.once)});
      else await me.answer({board, id:body.id, choice, changes, updated:task.updated});
      return {answered:true};
    }
  };
  // `trusted` means the request came from another device, and the server already checked who sent it, the host and the origin.
  return async (req, {trusted = false} = {}) => {
    const url = new URL(req.url), site = req.headers.get('sec-fetch-site');
    const route = routes[req.method + ' ' + url.pathname.replace(/^\/api\//, '')];
    if (!route) return reply(404, {message:'Not found.'});
    if (req.headers.get('x-openstaff') !== '1' || (site !== 'same-origin' && !(trusted && site === null))) return reply(403, {message:'Not allowed.'});
    try {
      let body = {};
      if (req.method === 'POST') {
        if (!trusted && req.headers.get('origin') !== url.origin || !/^application\/json\b/.test(req.headers.get('content-type') ?? '')) return reply(403, {message:'Not allowed.'});
        body = await req.json().catch(() => null);
        if (!body || typeof body !== 'object') return reply(400, {message:'That request couldn’t be read.'});
      }
      return reply(200, await route(url.searchParams, body, {remote:trusted}));
    } catch (error) {
      if (error instanceof Problem) return reply(error.status === 401 ? 502 : error.status, {message:error.message});
      return reply(500, {message:'Something went wrong in OpenStaff. Try again.'});
    }
  };
}
