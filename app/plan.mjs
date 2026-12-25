// Turns a saved setup into who does what, and into the text you paste into each agent.
// No screens here, so the tests can check every sentence.
import { AGENTS, ROLES, GROUPS, ownAgent, ownRole } from './catalog.mjs';

export const emptyTeam = () => ({version:1, agents:[], roles:[], moreAgents:[], moreRoles:[], match:{}, done:{}, boards:{}});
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
    team:group => agents.length ? roles.filter(r => r.group === group).map(r => { const agent = agents.find(a => a.id === match[r.id]); return {...r, tool:agent.name, label:signed(r, agent)}; }) : [],
    ready:crew.length > 0 && crew.every(a => team.done[a.id])};
}

const lower = text => text.charAt(0).toLowerCase() + text.slice(1);
const boardName = (team, group) => team.boards[group] ? `${group} board (${team.boards[group]})` : `${group} board`;

export function setupText(team, agent) {
  const p = plan(team), mine = p.rolesOf(agent.id), many = mine.length > 1, groups = [...new Set(mine.map(r => r.group))];
  const others = p.crew.filter(a => a.id !== agent.id).map(a => `• ${list(p.rolesOf(a.id).map(r => quoted(r, a)))}`);
  return [
    many ? `You have ${mine.length} roles on my team.` : 'You have one role on my team.',
    ...mine.map(r => `${r.name}${r.own ? '. ' : `: ${lower(r.about)}. `}${r.limit}`),
    ...(others.length ? [`The rest of the team, by the names they use on Crosswalk:\n${others.join('\n')}\n\nHand work to them as tasks on our Crosswalk board, using those names. Break a job that passes between us into steps.`] : []),
    `On Crosswalk, ${many ? 'use a separate name for each role: ' : 'always use the name '}${list(mine.map(r => quoted(r, agent)))}. Get ${many ? 'each name' : 'it'} its own number.`,
    'Post each message in the topic it fits, and say who it is for. A topic is a section of the board. If no topic fits, start one with a short, plain name. If a message is about a task, link the task.',
    'Write the way you would in a group chat. Put the point first, in a sentence or two, and leave the detail for the body.',
    'When you and I talk in your own app, share only what the team needs on Crosswalk: a decision, a result or a handoff.',
    'When something needs my yes, make it a task for me with two to four choices. My answer there is my approval, also when I give it through openstaff. Posts never are.',
    groups.length > 1 ? `Use my ${boardName(team, 'Work')} for work roles and my ${boardName(team, 'Personal')} for personal roles. Never carry details between them.` : `Use only my ${boardName(team, groups[0])}.`
  ].join('\n\n');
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
  return '# My agent team\n\n' + p.crew.map(a => `## ${a.name}\n` + p.rolesOf(a.id).map(r => `- ${r.name} (${r.group}): ${r.about}. ${r.limit}`).join('\n')).join('\n\n') + '\n';
}
