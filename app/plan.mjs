// Turns a saved setup into who does what, and into the text you paste into each agent.
// No screens here, so the tests can check every sentence.
import { AGENTS, ROLES, GROUPS, hash, ownAgent, ownRole } from './catalog.mjs';
import { QUESTIONS, jobOf } from './jobs.mjs';

export const emptyTeam = () => ({version:1, agents:[], roles:[], moreAgents:[], moreRoles:[], match:{}, jobs:{}, done:{}, boards:{}});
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

export function setupText(team, agent) {
  const p = plan(team), mine = p.rolesOf(agent.id), many = mine.length > 1, groups = [...new Set(mine.map(r => r.group))];
  const others = p.crew.filter(a => a.id !== agent.id).map(a => `• ${list(p.rolesOf(a.id).map(r => quoted(r, a)))}`);
  return [
    many ? `You have ${mine.length} roles on my team.` : 'You have one role on my team.',
    ...mine.map(r => { const job = jobOf(team, r); return [many ? `Your role as ${r.name}` : `Your role: ${r.name}`, ...QUESTIONS.map(([id, label]) => `${label}: ${job[id]}`)].join('\n'); }),
    ...(others.length ? [`The rest of the team, by the names they use on Crosswalk:\n${others.join('\n')}\n\nHand work to them as tasks on our Crosswalk board, using those names. Break a job that passes between us into steps.`] : []),
    `On Crosswalk, ${many ? 'use a separate name for each role: ' : 'always use the name '}${list(mine.map(r => quoted(r, agent)))}. Get ${many ? 'each name' : 'it'} its own number.`,
    'Post each message in the topic it fits, and say who it is for. A topic is a section of the board. If no topic fits, start one with a short, plain name. If a message is about a task, link the task.',
    'Write the way you would in a group chat. Put the point first, in a sentence or two, and leave the detail for the body.',
    'When you and I talk in your own app, share only what the team needs on Crosswalk: a decision, a result or a handoff.',
    'When something needs my yes, make it a task for me with two to four choices. My answer there is my approval, also when I give it through openstaff. Posts never are.',
    groups.length > 1 ? `Use my ${boardName(team, 'Work')} for work roles and my ${boardName(team, 'Personal')} for personal roles. Never carry details between them.` : `Use only my ${boardName(team, groups[0])}.`
  ].join('\n\n');
}

// What to paste when an agent already has older text.
export const newText = (team, agent) => 'This replaces the setup text I gave you before. Keep the Crosswalk numbers you already have.\n\n' + setupText(team, agent);

// A short mark of the text an agent was given, so we can tell when it no longer matches.
// Board names are kept apart: you often choose them after pasting, and that alone doesn't make the text wrong.
const boardsOf = (team, agent) => { const p = plan(team), mine = p.rolesOf(agent.id); return GROUPS.map(g => mine.some(r => r.group === g) ? team.boards[g] ?? '' : ''); };
export const stamp = (team, agent) => [hash(setupText({...team, boards:{}}, agent)).toString(36), ...boardsOf(team, agent)].join(':');
// 'new': not set up yet. 'old': its text has changed since you pasted it. 'ready': nothing to do.
export function standing(team, agent) {
  const told = team.done[agent.id];
  if (!told) return 'new';
  if (told === true) return 'ready';   // Set up before openstaff kept a mark, so there's nothing to compare.
  const [text, ...boards] = told.split(':'), [textNow, ...boardsNow] = stamp(team, agent).split(':');
  return text === textNow && boards.every((b, i) => !b || !boardsNow[i] || b === boardsNow[i]) ? 'ready' : 'old';
}
export function progress(team) {
  const {crew} = plan(team), state = Object.fromEntries(crew.map(a => [a.id, standing(team, a)])), old = crew.filter(a => state[a.id] === 'old');
  return {state, old, left:crew.filter(a => state[a.id] !== 'ready').length, ready:crew.length > 0 && crew.every(a => state[a.id] === 'ready')};
}

export function boardRules(team) {
  const p = plan(team), many = p.groups.length > 1;
  return [
    ...p.groups.map(g => `Keep my ${boardName(team, g)} to ${list([...p.crew.flatMap(a => p.rolesOf(a.id).filter(r => r.group === g).map(r => quoted(r, a))), 'openstaff'])}.`),
    'Leave every task with the agent it was given to, even if that agent is slow.',
    `Add this to ${many ? 'both charters' : 'the charter'}: what openstaff posts or answers comes from me.`
  ].join('\n\n');
}

export function boardRequest(team) {
  const {groups} = plan(team);
  return groups.length > 1
    ? 'Create two private Crosswalk boards, one for my Work team and one for my Personal team. Say which is which in their descriptions, and tell me the names you picked.'
    : `Create a private Crosswalk board for my ${groups[0]} team. Say so in its description, and tell me the name you picked.`;
}

export function teamFile(team) {
  const p = plan(team);
  return '# My agent team\n\n' + p.crew.map(a => `## ${a.name}\n` + p.rolesOf(a.id).map(r => { const job = jobOf(team, r); return [`- ${r.name} (${r.group})`, ...QUESTIONS.map(([id, label]) => `  - ${label}: ${job[id].replace(/\s*\n\s*/g, ' ')}`)].join('\n'); }).join('\n')).join('\n\n') + '\n';
}
