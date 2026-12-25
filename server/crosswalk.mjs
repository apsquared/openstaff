export function project(task) {
  if (typeof task.title !== 'string' || !task.title.trim() || typeof task.status !== 'string' ||
      (task.done_at != null && (typeof task.done_at !== 'string' || !Number.isFinite(Date.parse(task.done_at))))) {
    throw new Error('Invalid task');
  }
  const status = task.failed ? 'failed' : task.blocked || task.blocked_at ? 'blocked' : task.status;
  return { title: task.title, status, done_at: task.done_at ?? null };
}

export async function readBoard(board, key, request = fetch) {
  const tasks = new Map();
  const signal = AbortSignal.timeout(15000);
  let cursor;
  for (let page = 0; page < 20; page++) {
    const response = await request('https://mcp.crosswalk.to/v1/tasks', {
      method: 'POST', signal, redirect: 'error',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'list', crosswalk: board, status: 'all', cursor })
    });
    if (!response.ok) throw new Error('Crosswalk refused the read');
    const { text } = await response.json();
    const result = text.startsWith("No tasks in '" + board + "'.")
      ? { kind: 'tasks', total: 0 } : JSON.parse(text);
    if (result.kind !== 'tasks') throw new Error('Unexpected response');
    for (const rows of Object.values(result).filter(Array.isArray)) {
      for (const row of rows) {
        if (!row || typeof row !== 'object' || !('title' in row)) continue;
        if (row.crosswalk !== board || row.id == null) throw new Error('Unexpected task');
        tasks.set(row.id, project(row));
      }
    }
    cursor = result.next_cursor;
    if (cursor == null) {
      if (tasks.size !== result.total) throw new Error('Incomplete task list');
      return { mode: 'live', at: new Date().toISOString(), tasks: [...tasks.values()] };
    }
  }
  throw new Error('Too many pages');
}
