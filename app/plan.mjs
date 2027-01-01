// Turns a saved setup into who does what, and into the text you paste into each agent.
// No screens here, so the tests can check every sentence.
import { AGENTS, ROLES, GROUPS, hash, ownAgent, ownRole } from './catalog.mjs';
import { QUESTIONS, jobOf } from './jobs.mjs';

export const emptyTeam = () => ({version:1, agents:[], roles:[], moreAgents:[], moreRoles:[], match:{}, jobs:{}, rules:[], byHand:[], done:{}, boards:{}});
export const list = xs => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs.at(-1);
export const signed = (role, agent) => `${role.name} (${agent.name})`;
const quoted = (role, agent) => `“${signed(role, agent)}”`;

export function plan(team) {
  const allAgents = [...AGENTS, ...team.moreAgents.map(ownAgent)], allRoles = [...ROLES, ...team.moreRoles.map(ownRole)];
  const agents = allAgents.filter(a => team.agents.includes(a.id)), roles = allRoles.filter(r => team.roles.includes(r.id)), match = {};
  for (const role of roles) {
    const load = agent => Object.values(match).filter(id => id === agent.id).length;
    const pick = agents.find(a => a.id === team.match[role.id]) ?? role.best.map(id => agents.find(a => a.id === id)).find(Boolean) ?? [...agents].sort((a, b) => load(a) - load(b))[0];
    if (pick) match[role.id] = pick.id;
  }
  const rolesOf = id => roles.filter(r => match[r.id] === id), crew = agents.filter(a => rolesOf(a.id).length);
  const groups = GROUPS.filter(g => roles.some(r => r.group === g));
  return {allAgents, allRoles, agents, roles, match, rolesOf, crew, groups,
    mixed:crew.filter(a => new Set(rolesOf(a.id).map(r => r.group)).size > 1),
    // Who works on a board, with the name each one signs with.
    team:group => agents.length ? roles.filter(r => r.group === group).map(r => { const agent = agents.find(a => a.id === match[r.id]); return {...r, tool:agent.name, label:signed(r, agent)}; }) : []};
}

const boardName = (team, group) => team.boards[group] ? `${group} board (${team.boards[group]})` : `${group} board`;

// The texts an agent gets: one for each role if it has separate chats, otherwise one for all of them.
// The key is where we note that you pasted it.
export function textsFor(team, agent) {
  return agent.space ? plan(team).rolesOf(agent.id).map(role => ({key:`${agent.id}/${role.id}`, role})) : [{key:agent.id, role:null}];
}

// With a role, the text covers only that role and names the agent's other roles as teammates.
export function setupText(team, agent, role = null) {
  const p = plan(team), all = p.rolesOf(agent.id), mine = role ? all.filter(r => r.id === role.id) : all, apart = all.filter(r => !mine.includes(r)), many = mine.length > 1, groups = [...new Set(mine.map(r => r.group))];
  const others = p.crew.map(a => a.id === agent.id ? apart : p.rolesOf(a.id)).map((roles, i) => roles.length ? `• ${list(roles.map(r => quoted(r, p.crew[i])))}` : '').filter(Boolean);
  return [
    many ? `You have ${mine.length} roles on my team.` : 'You have one role on my team.',
    ...mine.map(r => { const job = jobOf(team, r); return [many ? `Your role as ${r.name}` : `Your role: ${r.name}`, ...QUESTIONS.map(([id, label]) => `${label}: ${job[id]}`)].join('\n'); }),
    ...(apart.length ? [`This ${agent.space} is only for this role. Your other roles have their own, so treat them as teammates and leave their work to them.`] : []),
    ...(others.length ? [`The rest of the team, by the names they use on Crosswalk:\n${others.join('\n')}\n\nHand work to them as tasks on our Crosswalk board, using those names. Break a job that passes between us into steps.`] : []),
    `On Crosswalk, ${many ? 'use a separate name for each role: ' : 'always use the name '}${list(mine.map(r => quoted(r, agent)))}, every time you read, post or finish a task. Get ${many ? 'each name' : 'it'} its own number if you can. If you can’t, use the name anyway, and I’ll get the number.`,
    'Post each message in the topic it fits. Messages are for everyone on the board, so name an agent only when you need that one to act or answer. A topic is a section of the board. If no topic fits, start one with a short, plain name. If a message is about a task, link the task.',
    'Write the way you would in a group chat. Put the point first, in a sentence or two, and leave the detail for the body.',
    'When you and I talk in your own app, share only what the team needs on Crosswalk: a decision, a result or a handoff.',
    'When something needs my yes, make it a task for me with two to four choices. My answer there is my approval, also when I give it through openstaff. Posts never are. Before you count a task as my yes, check who closed it. If an agent did, it isn’t my yes, unless I told you so myself.',
    'If you can’t go on without me, for a yes or for something only I know, add that task for me first. Then make your own task wait for it (after), so it opens again when I answer. Don’t only block your task or ask me in your own app, because I may not see that. If the answer is private, say in the task where to give it to you.',
    'Before you add a task, look for an open one that already covers it. When you change a task or a file, send the version you read (if_updated for a task, if_version for a file). If it’s refused, someone changed it first, so read it again.',
    ...(team.rules?.length ? [`My rules for the whole team:\n${team.rules.map(r => '• ' + r).join('\n')}`] : []),
    groups.length > 1 ? `Use my ${boardName(team, 'Work')} for work roles and my ${boardName(team, 'Personal')} for personal roles. Never carry details between them.` : `Use only my ${boardName(team, groups[0])}.`
  ].join('\n\n');
}

// What to tell a role that reads the board only when you open it. It isn't part of the setup text, so nobody has to paste that again.
// A role that works on code can need other words, because a cloud task may not have the code.
const agentOf = (team, role) => { const p = plan(team), agent = p.agents.find(a => a.id === p.match[role.id]); return role.code ? {...agent, ...agent?.onCode} : agent; };
export function aloneText(team, role) {
  return [agentOf(team, role)?.alone ?? 'Set up a scheduled check that runs every hour from 9am to 9pm.',
    `Each time, check Crosswalk as “${role.label}”, only on my ${boardName(team, role.group)}. Do the tasks assigned to you and answer posts addressed to you, within your role’s limits.`,
    'If you need my decision, make it a task for me. If nothing is new, end without messaging me.',
    'Keep any other schedule you have. If you can’t run by yourself, tell me.'].join(' ');
}
// Roles you'd rather start yourself. Their note about checking alone stays hidden.
export const startsByHand = (team, id) => (team.byHand ?? []).includes(id);
export const withByHand = (team, id, on) => { const others = (team.byHand ?? []).filter(x => x !== id); return on ? [...others, id] : others; };
// Notes the day you gave a role that text, next to the other texts you've pasted. If the text changes later, the note comes back.
const aloneMark = (team, role) => hash(aloneText(team, role)).toString(36);
export const aloneSince = (team, role) => { const [words, day] = String(team.done['alone/' + role.id] ?? '').split(':'); return words === aloneMark(team, role) ? day : ''; };
export const withAlone = (team, role, day) => { const {['alone/' + role.id]:_, ...done} = team.done; return day ? {...done, ['alone/' + role.id]:`${aloneMark(team, role)}:${day}:`} : done; };
export const aloneHeads = (team, role) => agentOf(team, role)?.heads ?? '';

// What to paste when an agent already has older text.
export const newText = (team, agent, role) => 'This replaces the setup text I gave you before. Keep the Crosswalk numbers you already have.\n\n' + setupText(team, agent, role);

// A short mark of the text an agent was given, so we can tell when it no longer matches.
// Board names are kept apart: you often choose them after pasting, and that alone doesn't make the text wrong.
// Team rules don't count. Agents that are already set up get those as a task.
const boardsOf = (team, agent, role) => { const mine = role ? [role] : plan(team).rolesOf(agent.id); return GROUPS.map(g => mine.some(r => r.group === g) ? team.boards[g] ?? '' : ''); };
export const stamp = (team, agent, role = null) => [hash(setupText({...team, boards:{}, rules:[]}, agent, role)).toString(36), ...boardsOf(team, agent, role)].join(':');
// Setups from before each role had its own text have one mark for the whole agent. With one role it still fits.
// With several, they were given to one chat together, so none of them has its own yet.
const SHARED = 'shared::';
function given(team, agent, {key, role}) {
  const before = role && team.done[agent.id];
  return team.done[key] || before && (plan(team).rolesOf(agent.id).length > 1 ? SHARED : before) || '';
}
export const wasShared = (team, agent, text) => given(team, agent, text) === SHARED;
// Notes that you pasted a text, or with false that you want to do it again.
export function withDone(team, agent, text, pasted = true) {
  const done = {...team.done};
  for (const t of textsFor(team, agent)) { const mark = given(team, agent, t); if (mark) done[t.key] = mark; }
  if (text.role) delete done[agent.id];
  if (pasted) done[text.key] = stamp(team, agent, text.role); else delete done[text.key];
  return done;
}
// 'new': not set up yet. 'old': its text has changed since you pasted it. 'ready': nothing to do.
export function standing(team, agent, text) {
  const told = given(team, agent, text);
  if (!told) return 'new';
  if (told === true) return 'ready';   // Set up before openstaff kept a mark, so there's nothing to compare.
  const [words, ...boards] = told.split(':'), [wordsNow, ...boardsNow] = stamp(team, agent, text.role).split(':');
  return words === wordsNow && boards.every((b, i) => !b || !boardsNow[i] || b === boardsNow[i]) ? 'ready' : 'old';
}
export function progress(team) {
  // An agent with several texts is 'old' if any of them is, and 'part' if some of its roles still wait for their first.
  const {crew} = plan(team), sum = all => all.includes('old') ? 'old' : all.every(s => s === all[0]) ? all[0] : 'part';
  const state = Object.fromEntries(crew.map(a => [a.id, sum(textsFor(team, a).map(t => standing(team, a, t)))])), having = s => crew.filter(a => state[a.id] === s);
  return {state, old:having('old'), part:having('part'), left:crew.filter(a => state[a.id] !== 'ready').length, ready:crew.length > 0 && crew.every(a => state[a.id] === 'ready')};
}

// For when openstaff can't limit the boards itself.
export function boardRules(team) {
  const p = plan(team);
  return [
    ...p.groups.map(g => `Keep my ${boardName(team, g)} to ${list([...p.crew.flatMap(a => p.rolesOf(a.id).filter(r => r.group === g).map(r => quoted(r, a))), 'openstaff'])}.`),
    'If any other agent would lose access, tell me which ones and wait for my yes before you change anything.'
  ].join('\n\n');
}

// Teams that have no board chosen yet.
export const missing = team => plan(team).groups.filter(g => !team.boards[g]);
// Suggest a board only when its description names one team and not the other. “Personal work” could be either.
export function suggestBoards(team, boards) {
  const found = missing(team).map(g => [g, boards.filter(b => GROUPS.every(other => new RegExp(`\\b${other}\\b`, 'i').test(b.about) === (other === g)))]).filter(([, fits]) => fits.length === 1).map(([g, [b]]) => [g, b.name]);
  return Object.fromEntries(found.filter(([, name]) => !Object.values(team.boards).includes(name)));
}
// For when openstaff can't make the boards itself.
export function boardRequest(team) {
  const groups = missing(team);
  return groups.length > 1
    ? 'Create two private Crosswalk boards, one for my Work team and one for my Personal team. Say which is which in their descriptions, and tell me the names you picked.'
    : `Create a private Crosswalk board for my ${groups[0]} team. Say so in its description, and tell me the name you picked.`;
}

export function teamFile(team) {
  const p = plan(team);
  return '# My agent team\n\n' + (team.rules?.length ? '## Rules for everyone\n' + team.rules.map(r => '- ' + r).join('\n') + '\n\n' : '') + p.crew.map(a => `## ${a.name}\n` + p.rolesOf(a.id).map(r => { const job = jobOf(team, r); return [`- ${r.name} (${r.group})`, ...QUESTIONS.map(([id, label]) => `  - ${label}: ${job[id].replace(/\s*\n\s*/g, ' ')}`)].join('\n'); }).join('\n')).join('\n\n') + '\n';
}
