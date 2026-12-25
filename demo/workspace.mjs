// The demo, opened with --demo. Team screens come from team-view.mjs. This file adds the
// fictional data and the simulated tasks. Nothing here contacts anyone.
import { demoKey, exampleWorkspace, prepareDemo, demoChange, areaOf, choices, ready, exists, selfCheck,
  speaker, label, waitingOn, blocked, openTasks, threadPosts } from './fiction.mjs';
import { start, current, commit, warn, teammateForm, addTeam } from './team-view.mjs';
import { dialog, content, escape, primary, panel } from './dialog.mjs';
import { showConversation } from './activity.mjs';
import { uuid } from './id.mjs';

const $ = s => document.querySelector(s);
const steps = {review:'Needs your approval',working:'In progress',pickup:'Awaiting pickup',
  missed:'Pickup missed',checking:'Waiting for review',done:'Completed'};
const mateOf = id => current().teammates.find(t => t.id === id);

function open(saved) {
  const state = saved === null ? exampleWorkspace() : JSON.parse(saved);
  if (state?.version !== 2) throw Error('Could not read the saved demo.');
  return prepareDemo(state);
}
function prepare(next, before) {
  if (next.teammates.some(t => t.name.toLowerCase() === 'you'))
    throw Error('Choose a different name. “You” identifies your own messages.');
  return prepareDemo(next, before);
}
function act(action) {
  commit(demoChange(current(),action),'talk');
  if (dialog.open) dialog.close();
  $('#thread-title')?.focus({preventScroll:true});
}
function attempt(fn) {
  try { fn(); }
  catch (error) { warn(error.message); }
}

const options = mates => mates.map(t => '<option value="' + escape(t.id) + '">' + escape(label(current(),t.id)) + '</option>').join('');

function taskForm(preferred) {
  const state = current();
  const mates = choices(state);
  if (!mates.length) return setupPrompt();
  panel('New task in ' + areaOf(state).name,
    '<label>What do you want done?<input name="title" required maxlength="160" placeholder="Plan a weekend hike"></label>' +
    '<label>Assign to<select name="owner">' + options(mates) + '</select></label>' +
    '<label>Ask for a review (optional)<select name="partner"></select></label><div id="review-note" role="status"></div>' +
    '<p>Only teammates that are set up appear here. Use made-up details.</p>' + primary('Create demo task'), data =>
      act({type:'new',id:uuid(),text:data.get('title'),target:data.get('owner'),partner:data.get('partner') || undefined}));
  const owner = $('select[name=owner]');
  const partner = $('select[name=partner]');
  if (preferred) owner.value = preferred;
  partner.onchange = () => {
    $('#review-note').innerHTML = partner.value && selfCheck(state,owner.value,partner.value)
      ? '<p class="note">Both run on the same assistant, so this is a self-check. For a second opinion, choose a teammate on another assistant.</p>' : '';
  };
  owner.onchange = () => {
    partner.innerHTML = '<option value="">No review</option>' + options(mates.filter(t => t.id !== owner.value));
    partner.onchange();
  };
  owner.onchange();
}

function setupPrompt() {
  const state = current();
  const mates = state.teammates.filter(t => t.areaId === state.selected);
  if (!mates.length) return addTeam();
  panel('Finish setting up a teammate','<p>One needs to be ready before it can take a task.</p>' +
    mates.map((t,i)=>'<button class="role" data-mate="' + i + '">' + escape(t.name) + ' →</button>').join(''));
  content.querySelectorAll('[data-mate]').forEach(b=>b.onclick=()=>teammateForm(mates[b.dataset.mate]));
}

// Shown under a teammate's setup.
function addTasks(root, mate) {
  const heading = document.createElement('h3');
  heading.textContent = 'Open tasks';
  root.append(heading);
  const tasks = openTasks(current(),mate.areaId,mate.id);
  if (!tasks.length) root.insertAdjacentHTML('beforeend','<p>None right now.</p>');
  for (const task of tasks) {
    const button = document.createElement('button');
    button.className = 'role';
    button.textContent = task.title + ' →';
    button.onclick = () => attempt(()=>act({type:'open',id:task.id}));
    root.append(button);
  }
  if (!ready(current(),mate.id)) return;
  const button = document.createElement('button');
  button.textContent = 'New task for ' + mate.name;
  button.onclick = () => taskForm(mate.id);
  root.append(button);
}

function draw(root,talk,signal) {
  const state = current();
  const area = areaOf(state);
  const task = area.tasks.find(t=>t.id === area.thread) ?? area.tasks[0];
  const mates = choices(state);
  const any = state.teammates.some(t=>t.areaId === area.id);
  $('#new-task').textContent = mates.length ? '+ New task' : any ? 'Finish setup' : 'Add first teammate';
  if (!task) {
    root.innerHTML = '<div class="empty"><h3>' + (mates.length ? 'Give your team a task' : 'Start your team') +
      '</h3><p>' + (mates.length ? 'Choose a teammate and follow the conversation here.' :
        'Add a teammate and finish its setup to try a task in this area.') + '</p></div>';
    return;
  }
  if (!talk) {
    for (const done of [false,true]) {
      const rows = area.tasks.filter(t=>(t.status === 'done') === done);
      if (!rows.length) continue;
      const heading = document.createElement('h3');
      heading.textContent = done ? 'Completed' : 'Open';
      root.append(heading);
      for (const t of rows) {
        const row = document.createElement('button');
        row.className = 'task linked';
        row.innerHTML = '<span>' + escape(t.title) + '<small>Owner · ' + escape(speaker(state,t.owner)) +
          '</small></span><span>' + (blocked(state,t) ? 'Teammate unavailable' : steps[t.status]) + ' →</span>';
        row.onclick = () => attempt(()=>act({type:'open',id:t.id}));
        root.append(row);
      }
    }
    return;
  }
  const {id,status,owner,pending,partner} = task;
  const others = mates.filter(t=>t.id !== owner && t.id !== pending);
  const next = waitingOn(state,task);
  const stuck = blocked(state,task);
  const name = speaker(state,next);
  const check = status === 'checking' && selfCheck(state,owner,partner);
  const detail = {
    review:task.proposal, done:task.proposal, working:task.feedback ? 'Your requested change · ' + task.feedback : name + ' can now propose a result.',
    checking:check ? name + ' runs on the same assistant, so this is a self-check and not a second opinion.' : name + ' has been asked for a second opinion.',
    pickup:label(state,pending) + ' has been asked to take this task.',
    missed:name + ' hasn’t accepted. Try again or choose another teammate.'
  };
  const fix = !exists(state,next) ? name + ' can’t continue. Choose another teammate.' : !mateOf(next).assistantId
    ? 'Choose an assistant for ' + name + ', or choose another teammate.' : 'Finish or resume ' + name + ', or choose another teammate.';
  root.innerHTML = '<h3 id="thread-title" tabindex="-1">' + escape(task.title) + '</h3>' +
    '<div class="owner">Owner · ' + escape(label(state,owner)) + '</div>' +
    '<section class="decision"><strong>' + (stuck ? 'Teammate unavailable' : check ? 'Waiting for self-check' : steps[status]) +
    '</strong><p>' + escape(stuck ? fix : detail[status]) + '</p><div class="actions"></div></section>';
  const actions = root.querySelector('.actions');
  function button(title,fn,main=false) {
    const b = document.createElement('button');
    b.textContent = title;
    if (main) b.className = 'primary';
    b.onclick = () => attempt(fn);
    actions.append(b);
  }
  function note(type,title,prompt,value='') {
    panel(title,'<label>' + escape(prompt) + '<textarea name="text" required maxlength="1000" rows="4">' +
      escape(value) + '</textarea></label><p>Only this simulated thread will change.</p>' + primary(title),
      data=>act({type,id,text:data.get('text')}));
  }
  if (stuck) {
    if (exists(state,next)) button('Open ' + name,()=>teammateForm(mateOf(next)),true);
    if (next === partner) button('Skip review',()=>act({type:'skip',id}));
    if (!exists(state,next) && !others.length) button('Add a teammate',addTeam,true);
  } else if (pending) {
    button('Simulate pickup',()=>act({type:'accept',id}),true);
    if (status === 'pickup') button('Simulate missed pickup',()=>act({type:'miss',id}));
  } else if (status === 'checking') {
    button('Simulate reply',()=>note('reply','Simulate reply','What does ' + name + ' suggest?'),true);
  } else if (status === 'working') {
    button('Propose result',()=>note('propose','Propose result','What does ' + name + ' propose?',task.suggestion),true);
  } else if (status === 'review') {
    button('Approve plan',()=>act({type:'approve',id,proposal:task.proposal}),true);
    button('Request changes',()=>note('revise','Request changes','What should change?'));
  }
  if (status !== 'done' && others.length) {
    button('Hand off',()=>panel('Hand off task','<label>Ask another teammate<select name="target">' + options(others) +
      '</select></label><p>The current owner stays responsible until pickup. A new proposal will need your approval.</p>' +
      primary('Offer task'),data=>act({type:'offer',id,target:data.get('target')})));
  }
  if (task.beforeOffer) button('Withdraw handoff',()=>act({type:'withdraw',id}));
  if (!actions.children.length) actions.remove();
  showConversation(root,threadPosts(state,task),signal,{compact:true});
}

const newTask = document.createElement('button');
newTask.id = 'new-task';
newTask.className = 'primary';
newTask.onclick = () => taskForm();
$('#refresh').before(newTask);
const reset = document.createElement('button');
reset.textContent = 'Reset demo';
$('footer').append(reset);
reset.onclick = () => {
  panel('Reset demo?',
  '<p>This replaces all demo areas, assistants, teammates and tasks with the original examples. Personal settings stay untouched.</p>' +
  '<div class="actions"><button type="button" id="cancel">Cancel</button>' + primary('Reset demo') + '</div>',
  () => { commit(prepareDemo(exampleWorkspace()),'talk'); dialog.close(); });
  $('#cancel').onclick = () => dialog.close();
  $('#cancel').focus();
};

start({key:demoKey, open, prepare, draw, addTasks,
  openTasks:(areaId, mateId) => openTasks(current(),areaId,mateId)});
