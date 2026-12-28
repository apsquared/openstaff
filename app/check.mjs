// The roll call: one small task for each role, and what its answer and Crosswalk's own records say is still wrong.
// No screens here, so the tests can check the rules.
const same = (a, b) => a.toLowerCase() === b.toLowerCase();
export const ROLL_CALL = 'Roll call: confirm your setup';
export const QUESTIONS_ASKED = `Mark this task done under your own role name, with these answers as the note:
1. Your role and Crosswalk number
2. Every board you can open
3. One thing you must never do without my OK
4. When you will next check this board without being asked
This is only a setup check. Don’t do any other work or include personal details.`;

// Some apps leave the second part off: “Marketing” for “Marketing (Duet)”. That's still the same role.
const first = label => label.replace(/\s*\([^()]*\)\s*$/, '');
export const signedAs = (signed, label) => same(signed, label) || same(signed, first(label));

// Adds the latest roll call to each role. `tasks` come from the role's own board.
export function answers(roles, tasks) {
  return roles.map(role => {
    const task = tasks.filter(t => t.title === ROLL_CALL && same(t.forLabel, role.label)).sort((a, b) => a.created.localeCompare(b.created)).at(-1);
    return {...role, asked:!task ? '' : task.status === 'done' ? 'done' : 'open', signed:task?.status === 'done' ? task.doneBy : ''};
  });
}
const answered = r => r.asked === 'done' && signedAs(r.signed, r.label);
// Whoever hasn't been asked, or got it wrong. If everyone answered well, everyone, so you can check again later.
export function toAsk(roles) {
  const can = roles.filter(r => r.joined || r.shares), due = can.filter(r => r.asked !== 'open' && !answered(r));
  return due.length ? due : can.length && can.every(answered) ? can : [];
}
// What's still wrong with a role. `say` is for you, `paste` is what to tell the agent. Without `paste`, the button above fixes it.
export function gaps(role) {
  const {label, group} = role, out = [];
  if (!role.joined && !role.shares) return [{say:'Hasn’t joined Crosswalk yet. Paste its setup text first, then this:', paste:`Join Crosswalk as “${label}” and get your own number for this role.`}];
  if (role.shares) out.push({say:`Uses ${role.shares}’s number. The button above gives it its own.`});
  else if (!role.here) out.push({say:`Can’t open your ${group} board. The button above fixes that.`});
  if (!role.shares && role.wrong.length) out.push({say:`Can also open your ${role.wrong.join(' and ')} board. The button above fixes that.`});
  if (role.asked === 'open') out.push({say:'Hasn’t answered yet. If it doesn’t check by itself, tell it:', paste:'Check Crosswalk and do your roll call task.'});
  if (role.asked === 'done' && !answered(role)) out.push({say:`Answered as ${role.signed || 'someone else'}, so the limits on its board don’t hold. Tell it:`, paste:`Always sign as “${label}” on Crosswalk, every time you read, post or finish a task.`});
  return out;
}
