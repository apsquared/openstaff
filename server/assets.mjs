import { readFile, lstat } from 'node:fs/promises';

const demo = [
  'index.html', 'workspace.css', 'workspace.mjs', 'fiction.mjs', 'team-view.mjs', 'team.mjs', 'templates.mjs', 'sheets.mjs', 'setup-file.mjs', 'new-board.mjs', 'staff.mjs',
  'dialog.mjs', 'activity.mjs', 'crosswalk.html', 'crosswalk.mjs', 'portraits.mjs', 'id.mjs',
  'personal.html', 'personal.css', 'personal.mjs', 'tasks.mjs', 'board.css',
  'replay.html', 'replay.mjs', 'exports.mjs', 'Team-Replay.html'
];
export const assets = new Set(demo.map(file => 'demo/' + file));

export async function asset(path, personal = false) {
  if (!assets.has(path)) throw new Error('Unknown asset');
  const file = new URL('../' + path, import.meta.url);
  if (!(await lstat(file)).isFile()) throw new Error('Invalid asset');
  if (personal && path === 'demo/index.html') {
    return (await readFile(file, 'utf8'))
      .replace('data-mode="demo"', 'data-mode="personal"')
      .replace('/demo/workspace.mjs', '/demo/team-view.mjs')
      .replace("connect-src 'none'", "connect-src 'self'")
      .replace('OpenStaff · Demo', 'OpenStaff')
      .replace('Demo edits stay in this browser.', 'Setup is saved in this browser.');
  }
  return readFile(file);
}
