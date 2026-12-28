// The roll call: one small task for each role. It answers with its name, its mission and how often it checks in.
// This says what the answers and Crosswalk's own records show is still wrong. No screens here, so the tests can check the rules.
const same = (a, b) => a.toLowerCase() === b.toLowerCase();
export const ROLL_CALL = 'Roll call: confirm your setup';
// What every role reports: [id, the word its line starts with, what to put there].
export const REPORT = [
  ['name', 'Name', 'your role name, the way you sign on Crosswalk'],
  ['mission', 'Mission', 'your mission from the setup text I gave you, in one sentence. If you don’t have one, say so'],
  ['every', 'Checks in', 'how often you really check this board without being asked, such as “every hour”. If you only check when I open you, say that']
];
export const QUESTIONS_ASKED = `Mark this task done under your own role name. Use these lines as the note, and start each one with the same word:
${REPORT.map(([, word, what]) => `${word}: ${what}`).join('\n')}
Boards: every board you can open
Never: one thing you must never do without my OK
Answer from what you know now. This is only a roll call. Don’t do any other work or include personal details.`;

// Some apps leave the second part off: “Marketing” for “Marketing (Duet)”. That's still the same role.
const first = label => label.replace(/\s*\([^()]*\)\s*$/, '');
export const signedAs = (signed, label) => same(signed, label) || same(signed, first(label));

// Reads a roll call answer. Agents may number the lines, make the words bold or run them together, so look for the words themselves.
const LINE = /(^|[\s*_•-])(Name|Mission|Checks? in|Boards|Never)[*_]*\s*:[*_]*/g, LONGEST = 300;
export function readReport(note) {
  const found = {}, marks = [...note.matchAll(LINE)];
  marks.forEach((mark, i) => {
    const id = REPORT.find(([, word]) => word.slice(0, 2) === mark[2].slice(0, 2))?.[0] ?? '';
    const text = note.slice(mark.index + mark[0].length, marks[i + 1]?.index).replace(/[\s*_•-]*(\d+[.)])?[\s*_•-]*$/, '').replace(/\s+/g, ' ').trim();
    if (id && text && !found[id]) found[id] = text.length > LONGEST ? text.slice(0, LONGEST).trimEnd() + '…' : text;
  });
  return {name:'', mission:'', every:'', ...found};
}

// Adds the latest roll call to each role. `tasks` come from the role's own board.
// `said` is its latest answer. It stays while a newer roll call waits, so asking again doesn't empty the page.
export function answers(roles, tasks) {
  return roles.map(role => {
    const calls = tasks.filter(t => t.title === ROLL_CALL && same(t.forLabel, role.label)).sort((a, b) => a.created.localeCompare(b.created)), task = calls.at(-1), last = calls.findLast(t => t.status === 'done');
    return {...role, asked:!task ? '' : task.status === 'done' ? 'done' : 'open', signed:task?.status === 'done' ? task.doneBy : '', said:last ? {...readReport(last.note ?? ''), by:last.doneBy, at:last.doneAt ?? ''} : null};
  });
}
const answered = r => r.asked === 'done' && signedAs(r.signed, r.label);
// What its answer left out, in the words we asked with.
const lacks = r => REPORT.filter(([id]) => !r.said?.[id]).map(([, word]) => word);
const misnamed = r => Boolean(r.said?.name) && !r.said.name.toLowerCase().includes(first(r.label).toLowerCase());
export const complete = r => answered(r) && !lacks(r).length && !misnamed(r);
// On Crosswalk, but without a number of its own. Crosswalk doesn't always list such a role, so its roll call answer counts too.
export const needsNumber = r => !r.joined && (Boolean(r.shares) || answered(r));
// Whoever hasn't been asked, or got it wrong. If everyone answered well, everyone, so you can check again later.
export function toAsk(roles) {
  const can = roles.filter(r => r.joined || needsNumber(r)), due = can.filter(r => r.asked !== 'open' && !complete(r));
  return due.length ? due : can.length && can.every(complete) ? can : [];
}
// What's wrong with the answer itself. `say` is for you, `paste` is what to tell the agent.
export function answerGaps(role) {
  const {label} = role, left = lacks(role);
  if (role.asked === 'open') return [{say:'Hasn’t answered yet. If it doesn’t check by itself, tell it:', paste:'Check Crosswalk and do your roll call task.'}];
  if (role.asked !== 'done') return [];
  if (!answered(role)) return [{say:`Answered as ${role.signed || 'someone else'}, so the limits on its board don’t hold. Tell it:`, paste:`Always sign as “${label}” on Crosswalk, every time you read, post or finish a task.`}];
  if (misnamed(role)) return [{say:`Signed as ${label}, but gave its name as “${role.said.name}”. Tell it, then ask again:`, paste:`Your role name is “${label}”. Use it everywhere on Crosswalk, and in your next roll call.`}];
  return left.length ? [{say:`Its answer left out: ${left.join(', ')}. Ask again.`}] : [];
}
// Everything that's still wrong with a role. Without `paste`, a button fixes it.
export function gaps(role) {
  const {label, group} = role, out = [];
  if (!role.joined && !needsNumber(role)) return [{say:'Hasn’t joined Crosswalk yet. Paste its setup text first, then this:', paste:`Join Crosswalk as “${label}” and get your own number for this role.`}];
  if (needsNumber(role)) out.push({say:`${role.shares ? `Uses ${role.shares}’s number` : 'Has no number of its own'}. The button above gives it ${role.shares ? 'its own' : 'one'}.`});
  else if (!role.here) out.push({say:`Can’t open your ${group} board. The button above fixes that.`});
  if (role.joined && role.wrong.length) out.push({say:`Can also open your ${role.wrong.join(' and ')} board. The button above fixes that.`});
  return [...out, ...answerGaps(role)];
}
