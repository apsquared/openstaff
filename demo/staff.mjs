export const storageKey = 'openstaff.areas.v1';
export const templates = {
  'Chief of staff': ['What should I coordinate?', 'When should I check in with you?', 'Who follows up if nobody answers?'],
  'Trainer': ['How often and for how long?', 'What days or activities should I avoid?', 'Where can I get available times?'],
  'Calendar assistant': ['Which time zone and date range?', 'Which availability information may I use?', 'What requires your approval?'],
  'Custom role': ['What outcome should I own?', 'Which inputs may I use?', 'What are my limits and when should I ask you?']
};

export function initial() {
  return { selected:'life', agents:[], areas:[{id:'life', name:'Life', members:[]}] };
}
export const current = state => state.areas.find(a => a.id === state.selected);

function unique(items, name, kind) {
  if (!name.trim()) throw Error('Enter a name.');
  if (items.some(i => i.name.toLowerCase() === name.trim().toLowerCase())) {
    throw Error('That ' + kind + ' already exists. Choose another name.');
  }
}

export function change(state, action) {
  const next = structuredClone(state);
  const area = current(next);
  const { type, id, agentId, role } = action;
  const name = action.name?.trim();
  const agent = next.agents.find(a => a.id === agentId);
  const member = area.members.find(m => m.agentId === agentId);
  switch (type) {
    case 'select':
      if (!next.areas.some(a => a.id === id)) throw Error('Area unavailable.');
      next.selected = id;
      break;
    case 'area':
      unique(next.areas, name, 'area');
      next.areas.push({id, name, members:[]});
      next.selected = id;
      break;
    case 'renameArea':
      unique(next.areas.filter(a => a !== area), name, 'area');
      area.name = name;
      break;
    case 'join':
      if (member) throw Error('Already in this area.');
      if (!agent) {
        unique(next.agents, name, 'agent');
        next.agents.push({id:agentId, name});
      }
      area.members.push({agentId,roles:[]});
      break;
    case 'rename':
      unique(next.agents.filter(a => a !== agent), name, 'agent');
      agent.name = name;
      break;
    case 'role': {
      const others = member.roles.filter(r => r.id !== role.id);
      unique(others, role.name, 'role');
      if (!Object.hasOwn(templates, role.template) || role.answers.length !== templates[role.template].length)
        throw Error('Unknown role setup.');
      if (role.status === 'ready' && role.answers.some(a => !a.trim())) throw Error('Answer all questions or save a draft.');
      const index = member.roles.findIndex(r => r.id === role.id);
      member.roles[index < 0 ? member.roles.length : index] = structuredClone(role);
      break;
    }
    default: throw Error('Unknown change.');
  }
  return next;
}

export function instructions(area, agent, role) {
  if (role.status !== 'ready') throw Error('Finish setup first.');
  return [
    'You are ' + agent.name + ' in ' + area.name + '. Your role is ' + role.name + '.',
    ...templates[role.template].map((question, i) => question + '\n' + role.answers[i]),
    'Use your own verified access to check the Crosswalk for ' + area.name + ' when asked or on your existing approved schedule. Confirm the board and your identity before acting. If unsure, ask me.',
    'Keep work in this area. Check existing tasks before creating anything. Accept only work within this role. Use this Crosswalk for agent requests and replies. Share only permitted information.',
    'Do the authorized work and report the result or blocker on the same task. Ask before consequential actions. This setup grants no access, schedule or approval.'
  ].join('\n\n');
}
