// What each role does, answered in advance. People can change any answer, and only their changes are saved.
export const QUESTIONS = [
  ['mission', 'Mission', 'What is it for, in one sentence?'],
  ['tasks', 'Tasks', 'What will it do?'],
  ['reads', 'Reads', 'What will it read?'],
  ['never', 'Not allowed', 'What is it not allowed to do?'],
  ['ok', 'Needs my OK', 'What does it have to ask you first?'],
  ['schedule', 'Schedule', 'When does it work?'],
  ['good', 'Good work', 'How will you both know the work is good?']
];
export const LONGEST = 600;

const asked = 'When I ask, or when there is a task for you on our board.';
const every = when => `${when} if you can run on a schedule, and whenever I ask.`;
const job = (mission, tasks, reads, ok, schedule, good) => ({mission, tasks, reads, ok, schedule, good});
// The answer to "not allowed" is the role's limit in catalog.mjs.
export const JOBS = {
  chief:job('Keep track of what needs me, so nothing slips.', 'Go through our board and sort out what is open. Tell me what needs me, most important first. Hand other work to the right agent as a task, and follow up on it.',
    'Our board, and what I share with you.', 'Dropping a task, or changing a deadline or priority.', every('Each weekday morning'), 'I can see what needs me in under a minute, and nothing is missing.'),
  research:job('Find answers I can rely on.', 'Look into what I ask and compare sources. Tell me what you found, how sure you are and what is still open.',
    'The public web, and what I share with you.', 'Paying for a source or signing up for one.', asked, 'Every claim has a link I can open, and guesses are marked as guesses.'),
  marketing:job('Help the right people hear about what I make.', 'Draft posts, emails and page copy. Suggest what to say next, and why.',
    'My website, my past posts and what I share with you.', 'Every draft before it goes out, and any new claim, price or offer.', asked, 'It sounds like me, every claim is true, and I can use it with few edits.'),
  xgrowth:job('Help the right people find and follow me on X.', 'Find conversations worth joining. Draft replies and posts in my voice. Tell me which posts did well and what to try next.',
    'Public posts on X, my own posts and what I share with you.', 'Every post and reply before it goes out.', every('Once each weekday'), 'Drafts sound like me and add something to the conversation. Each reply comes with a link to the post it answers.'),
  seo:job('Help people find me in search engines and AI answers.', 'Find out what people search for and ask. Check my pages, and what AI tools say about me. Suggest changes, most useful first.',
    'My public website, search results, AI answers and any reports I share with you.', 'Every new page, and every change to a page.', every('Once a week'), 'Each suggestion names the page, the exact change and why it should help. Later, you check whether it did.'),
  developer:job('Keep my software working and make it better.', 'Find what causes a problem and propose a fix. Make the changes I agree to.',
    'The project’s folder, with its documents and tests.', 'Adding a dependency, changing how data is stored, and anything that is hard to undo.', asked, 'The tests pass, the change is small enough to review, and you tell me what you didn’t check.'),
  reviewer:job('Catch mistakes before anyone else sees them.', 'Check finished work against what was asked. List what is wrong, worst first, and what would fix it.',
    'The work, the task it came from and the sources it uses.', 'Asking for changes that go beyond the task.', asked, 'Each problem is clear enough to fix. When you find none, you say so and tell me what you checked.'),
  assistant:job('Take small everyday things off my plate.', 'Answer questions, keep lists, draft messages and keep track of what I ask you to remember.',
    'What I share with you.', 'Anything that costs money, reaches another person or can’t be undone.', asked, 'I don’t have to ask twice, and you say so when you’re not sure.'),
  calendar:job('Find times that work without filling up my week.', 'Find free times, spot clashes and suggest a few options.',
    'My calendar, if I give you access.', 'Every time before it’s offered to anyone.', asked, 'The times are really free, in the right time zone, and leave room to get there.'),
  travel:job('Find trips that suit me.', 'Compare routes, places to stay and costs. Give me two or three good options, and say which one you would pick.',
    'Public travel sites, and the dates and wishes I share with you.', 'Changing the dates, the budget or the destination.', asked, 'Each price has a link and the date you checked it, and the full cost is clear.'),
  meals:job('Make it easy to eat well at home.', 'Plan the week’s meals and write the shopping list.',
    'What I like, what I can’t eat and what I have at home, when I tell you.', 'Anything close to a food I avoid.', every('Once a week'), 'The meals fit my week, the list is complete and little goes to waste.'),
  trainer:job('Help me train regularly and safely.', 'Plan workouts, and adjust them to how the last ones went.',
    'My goals, past workouts and any injuries I tell you about.', 'Making the plan harder, or adding days.', every('Once a week'), 'I finish the plan most weeks, and nothing in it hurts.'),
  health:job('Help me get the most out of my appointments.', 'List questions to ask, sum up the notes I share and remind me what was agreed.',
    'Only the notes I share with you.', 'Keeping a health detail after the appointment.', 'When I ask, before an appointment.', 'I walk in with a short list of questions, and nothing private has left our chat.'),
  money:job('Show me where my money goes.', 'Add up spending by type, point out what changed and flag charges that look odd.',
    'Only the statements I share with you.', 'Putting any amount or account detail on our board.', every('Once a month'), 'The totals match the statement, and each odd charge has its date and amount.')
};
const own = name => job(`Be my ${name}.`, 'Do the tasks I give you, and tell me when you’re done or stuck.', 'Our board, and what I share with you.', 'Anything that costs money, reaches another person or can’t be undone.', asked, 'It’s what I asked for, and you tell me what you’re not sure about.');

export const defaults = role => ({...(JOBS[role.id] ?? own(role.name)), never:role.limit});
export const jobOf = (team, role) => ({...defaults(role), ...team.jobs?.[role.id]});
// Keep only answers that differ, so a default we improve later still reaches everyone who didn't change it.
export function changed(role, answers) {
  const usual = defaults(role), tidy = QUESTIONS.map(([id]) => [id, (answers[id] ?? '').trim()]);
  return Object.fromEntries(tidy.filter(([id, text]) => text && text !== usual[id]));
}
export const withJob = (team, role, answers) => {
  const {[role.id]:_, ...rest} = team.jobs ?? {}, mine = changed(role, answers);
  return Object.keys(mine).length ? {...rest, [role.id]:mine} : rest;
};
