import { readFile } from 'node:fs/promises';

// The only files the server hands out. Everything else in the folder stays private.
export const assets = new Set(['app/index.html','app/app.css','app/icon.svg','app/font/schibsted-grotesk.woff2','app/font/OFL.txt',
  'app/main.mjs','app/dom.mjs','app/fur.mjs','app/catalog.mjs','app/jobs.mjs','app/plan.mjs','app/talk.mjs','app/check.mjs','app/rules.mjs','app/setup.mjs','app/team.mjs','app/lineup.mjs','app/work.mjs','app/workviews.mjs','app/dashboard.mjs']);
export const types = {html:'text/html; charset=utf-8', css:'text/css; charset=utf-8', mjs:'text/javascript; charset=utf-8', svg:'image/svg+xml', woff2:'font/woff2', txt:'text/plain; charset=utf-8'};
export async function asset(name) {
  if (!assets.has(name)) throw Error('Not a public file: ' + name);
  return readFile(new URL('../' + name, import.meta.url));
}
