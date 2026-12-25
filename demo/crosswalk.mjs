import { showConversation } from './activity.mjs';
import { hasBoard } from './team.mjs';

export const demo = document.documentElement.dataset.mode !== 'personal';
const sync = document.querySelector('#sync');
const results = document.querySelector('#results');
const refresh = document.querySelector('#refresh');
const date = value => new Date(value).toLocaleString(undefined, {dateStyle:'medium', timeStyle:'short'});
let active, view = demo ? 'talk' : 'tasks';

function group(name, tasks) {
  const section = document.createElement(name === 'Completed' ? 'details' : 'div');
  const heading = document.createElement(name === 'Completed' ? 'summary' : 'h3');
  heading.textContent = name + ' (' + tasks.length + ')';
  section.append(heading);
  for (const task of tasks) {
    const row = document.createElement('div');
    row.className = 'task';
    const title = document.createElement('span');
    title.textContent = task.title;
    const meta = document.createElement('small');
    meta.textContent = task.done_at ? date(task.done_at) : task.status;
    row.append(title, meta);
    section.append(row);
  }
  if (!tasks.length) {
    const empty = document.createElement('p');
    empty.textContent = 'No open tasks on this board.';
    section.append(empty);
  }
  return section;
}

// Names of the boards this server can read. Keys never reach the browser.
export async function boardNames() {
  const response = await fetch('/api/boards', {cache:'no-store', headers:{'X-OpenStaff':'personal'}, redirect:'error'});
  if (!response.ok) throw Error('Couldn’t check which boards are available.');
  return response.json();
}
// The owner's own private boards, and creating one. Only a server on this computer
// answers. Others return 404, which means the option isn't offered.
export async function ownBoards(change) {
  const response = await fetch('/api/my-boards', {cache:'no-store', redirect:'error', method:change ? 'POST' : 'GET',
    headers:{'X-OpenStaff':'personal', ...(change && {'Content-Type':'application/json'})}, body:change && JSON.stringify(change)});
  if (response.status === 404 && !change) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok) throw Error(data?.message ?? 'Couldn’t reach Crosswalk. Try again.');
  return data;
}
export const onThisComputer = ['localhost','127.0.0.1','[::1]'].includes(location.hostname);

export async function loadActivity(area, nextView = view, drawDemo) {
  view = nextView;
  const talk = view === 'talk';
  document.querySelector('#tasks').setAttribute('aria-pressed',String(!talk));
  document.querySelector('#talk').setAttribute('aria-pressed',String(talk));
  refresh.setAttribute('aria-label',talk ? 'Refresh conversations' : 'Refresh tasks');
  active?.abort();
  const controller = active = new AbortController();
  results.replaceChildren();
  if (demo) {
    refresh.hidden = true;
    sync.textContent = 'Simulated Crosswalk · No live connection';
    drawDemo(results,talk,controller.signal);
    return;
  }
  refresh.hidden = !hasBoard(area);
  if (refresh.hidden) {
    sync.textContent = 'No Crosswalk connected. Choose a board in Area settings.';
    return;
  }
  const source = 'Crosswalk' + (area.board ? ' · ' + area.board : '');
  refresh.disabled = true;
  sync.textContent = 'Checking Crosswalk…';
  try {
    const response = await fetch(talk ? '/api/conversations' : '/api/personal-tasks', {
      cache:'no-store', headers:{'X-OpenStaff':'personal', ...(area.board && {'X-OpenStaff-Board':area.board})}, redirect:'error', signal:controller.signal
    });
    if (active !== controller) return;
    if (response.status === 401) {
      sync.textContent = 'Sign in as openstaff with the site password.';
      return;
    }
    if ([404,503].includes(response.status)) {
      sync.textContent = area.board ? 'The board “' + area.board + '” isn’t set up on this server. ' +
          (onThisComputer ? 'Choose it again in Area settings, or check .env.local and refresh.' : 'Check the server configuration.')
        : onThisComputer
        ? 'No Crosswalk connected. Choose or create a board in Area settings.'
        : 'Crosswalk is disconnected. Check the OpenStaff server configuration.';
      return;
    }
    if (!response.ok) throw new Error();
    const {mode, at, tasks, posts} = await response.json();
    if (active !== controller) return;
    if (talk) {
      sync.textContent = source + ' · Recent briefs · ' + date(at);
      showConversation(results,posts,controller.signal);
      return;
    }
    const failed = tasks.filter(t => t.status === 'failed');
    const done = tasks.filter(t => t.status === 'done');
    results.append(group('Open', tasks.filter(t => !['done','failed'].includes(t.status))));
    if (failed.length) results.append(group('Failed', failed));
    if (done.length) results.append(group('Completed', done));
    refresh.hidden = mode !== 'live';
    sync.textContent = mode === 'live' ? source + ' · Read only · Last checked ' + date(at) :
      'Snapshot from ' + date(at) + '. Live refresh is off.';
  } catch {
    if (active !== controller) return;
    results.replaceChildren();
    sync.textContent = talk ? 'Couldn’t read conversations. Check board access and try refreshing.' : 'Couldn’t load Crosswalk. Check the board name, read-only key and connection, then try again.';
  } finally {
    if (active === controller) refresh.disabled = false;
  }
}
