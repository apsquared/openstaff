import { h, api } from './dom.mjs';
import { emptyTeam, plan, progress } from './plan.mjs';
import { setupScreen } from './setup.mjs';
import { teamScreen } from './team.mjs';
import { dashboardScreen } from './dashboard.mjs';

const root = document.getElementById('app');
const say = (text, again) => root.replaceChildren(h('p.starting', {}, text, again ? [' ', h('button.link', {onclick:start}, 'Try again')] : null));

async function start() {
  let state;
  try { state = await api('state'); } catch (error) { return say(error.message, true); }
  const app = {team:state.team ?? emptyTeam(), key:state.key, demo:state.demo, seen:state.seen};
  const screens = {setup:setupScreen(root, app), team:teamScreen(root, app), dashboard:dashboardScreen(root, app)};
  let current = null;
  const connected = () => app.key && plan(app.team).groups.some(g => app.team.boards[g]);
  function route() {
    const [page = '', a, b] = location.hash.replace(/^#\/?/, '').split('/').map(x => { try { return decodeURIComponent(x); } catch { return ''; } });
    const next = page === 'dashboard' ? 'dashboard' : ['chat','topics','tasks','roll','rules'].includes(page) || page === '' && connected() ? 'team' : 'setup';
    if (next !== 'setup' && !connected()) return location.replace('#/setup/' + (progress(app.team).ready ? 'openstaff' : 'agents'));
    if (current && current !== next) screens[current].hide();
    current = next;
    if (next === 'setup') screens.setup.show(a);
    else if (next === 'dashboard') screens.dashboard.show(a);
    else screens.team.show(page || (matchMedia('(max-width: 819px)').matches ? 'topics' : 'chat'), a, b);
  }
  addEventListener('hashchange', route);
  route();
}
start();
