import { uuid } from './id.mjs';
export const key = 'agent-board.personal.tasks.v1';

export function readTasks(storage) {
  const raw = storage.getItem(key);
  if (raw === null) return [];
  const tasks = JSON.parse(raw);
  if (!Array.isArray(tasks)) throw new Error("Invalid task list");
  const ids = new Set();
  for (const task of tasks) {
    if (typeof task.id !== 'string' || !task.id || ids.has(task.id)
      || typeof task.title !== 'string' || !task.title.trim() || typeof task.done !== 'boolean') {
      throw new Error('Invalid task list');
    }
    ids.add(task.id);
  }
  return tasks;
}

export function updateTasks(storage, change) {
  const tasks = readTasks(storage);
  if (change.type === 'add') {
    const title = change.title.trim();
    if (!title || title.length > 240) throw new Error('Invalid title');
    tasks.unshift({ id: uuid(), title, done: false });
  } else {
    const index = tasks.findIndex(task => task.id === change.id);
    if (index < 0) throw new Error('Task no longer exists');
    if (change.type === 'remove') tasks.splice(index, 1);
    else if (change.type === 'check') tasks[index].done = change.done;
    else throw new Error('Invalid change');
  }
  storage.setItem(key, JSON.stringify(tasks));
  return tasks;
}
