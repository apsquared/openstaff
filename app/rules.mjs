// Team rules: things that hold for every role, on every board. You write one once, and each role gets a small task to confirm it.
// openstaff also keeps the rules in each board's pinned note and in the setup text. No screens here, so the tests can check the rules.
import { signedAs } from './check.mjs';

export const RULE_LENGTH = 400, MOST_RULES = 20;
export const tidyRule = text => text.replace(/\s+/g, ' ').trim();   // One line each, so they can be told apart in a note.

// The part of a pinned note that's ours. Everything else in the note stays as it is.
const HEAD = 'Team rules, kept by openstaff:';
const OURS = new RegExp(`\\n*${HEAD}(?:\\n• [^\\n]*)*`, 'g');
export function noteWith(note, rules) {
  const rest = note.replace(OURS, '').trimEnd();
  return rules.length ? `${rest ? rest + '\n\n' : ''}${HEAD}\n${rules.map(r => '• ' + r).join('\n')}` : rest;
}

// The rule is the task's title, so an agent sees all of it wherever it looks, and we can find the answers again.
const START = 'Team rule: ';
export const ruleTitle = text => START + text;
export const isRuleTask = task => task.by === 'you' && task.title.startsWith(START);
export const ruleDetails = noted => `This is a standing rule from me for the whole team, sent with openstaff. Follow it from now on, also where your setup text says something else.${noted ? ' You can also find it in this board’s pinned note.' : ''}
If you can save instructions, save it with the others. Then mark this task done under your own role name. Start the note with Yes if you’ll follow it, or with No and what stops you. Don’t do any other work for this.`;

// Taking a rule out closes the tasks nobody has answered, so no agent starts following it later.
// Those don't count as told: if the rule comes back, these roles get a new task.
export const WITHDRAWN = 'I took this rule out before you answered. Don’t follow it.';
export const unanswered = (tasks, text) => tasks.filter(t => isRuleTask(t) && t.title === ruleTitle(text) && ['open','stuck'].includes(t.status));

// How each role answered one rule: '' not told, 'open' no answer yet, 'yes', 'no', 'unclear', or 'other' if someone else answered for it.
export function told(roles, tasks, text) {
  return roles.map(role => {
    const task = tasks.filter(t => isRuleTask(t) && t.title === ruleTitle(text) && t.note !== WITHDRAWN && t.forLabel.toLowerCase() === role.label.toLowerCase()).sort((a, b) => a.created.localeCompare(b.created)).at(-1);
    if (!task) return {...role, state:'', note:'', by:''};
    const note = task.note || task.stuck, start = /^\W*(yes|no)\b/i.exec(note)?.[1].toLowerCase();
    const state = task.status === 'failed' || task.status === 'stuck' ? 'no' : task.status !== 'done' ? 'open' : !signedAs(task.doneBy, role.label) ? 'other' : start ?? 'unclear';
    return {...role, state, note, by:task.doneBy};
  });
}
