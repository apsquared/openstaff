import { key, readTasks, updateTasks } from './tasks.mjs';

const find = selector => document.querySelector(selector);
const input = find('#task');
const error = find('[role=alert]');
const status = find('[role=status]');
const openList = find('#open');
const doneList = find('#done');

function render(tasks, focusId) {
  openList.replaceChildren();
  doneList.replaceChildren();
  for (const task of tasks) {
    const row = document.createElement('li');
    const label = document.createElement('label');
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = task.done;
    check.onchange = () => {
      if (!save({ type: 'check', id: task.id, done: check.checked })) check.checked = task.done;
    };
    label.append(check, task.title);
    const remove = document.createElement('button');
    remove.className = 'button quiet';
    remove.textContent = 'Delete';
    remove.setAttribute('aria-label', 'Delete ' + task.title);
    remove.onclick = () => {
      if (confirm('Delete this task permanently?') && save({ type: 'remove', id: task.id })) input.focus();
    };
    row.append(label, remove);
    (task.done ? doneList : openList).append(row);
    if (focusId === task.id) check.dataset.focus = 'true';
  }
  find('#empty').hidden = !!openList.childElementCount;
  doneList.parentElement.hidden = !doneList.childElementCount;
  find('[data-focus]')?.focus();
}

function save(change) {
  try {
    const tasks = updateTasks(localStorage, change);
    render(tasks, change.id);
    error.textContent = '';
    status.textContent = 'Saved. ' + openList.childElementCount + ' remaining.';
    return true;
  } catch {
    status.textContent = '';
    error.textContent = 'Change not saved. Check browser storage and reload before trying again.';
    return false;
  }
}

function load() {
  try {
    render(readTasks(localStorage));
    find('form button').disabled = false;
    error.textContent = '';
  } catch {
    find('form button').disabled = true;
    find('#empty').hidden = true;
    error.textContent = 'Couldn’t read your list. Check browser storage and reload. No data was replaced.';
  }
}

find('form').onsubmit = event => {
  event.preventDefault();
  if (!input.value.trim()) return input.focus();
  if (save({ type: 'add', title: input.value })) {
    input.value = '';
    input.focus();
  }
};
window.addEventListener('storage', event => {
  if (event.key === key || event.key === null) load();
});
window.addEventListener('pageshow', load);
