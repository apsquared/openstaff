// Brings this copy up to date with the one it was cloned from. Your team and key stay as they are: git ignores them.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('../', import.meta.url));
const git = (...args) => execFileSync('git', args, {cwd:here, encoding:'utf8', stdio:['ignore','pipe','pipe']}).trim();
const quiet = (...args) => { try { return git(...args); } catch { return ''; } };
const stop = text => { console.error(text); process.exit(1); };

if (!quiet('rev-parse', '--abbrev-ref', '@{upstream}')) stop('This copy wasn’t cloned from another one, so there’s nothing to update from. Run this in the copy you use.');
if (git('status', '--porcelain', '--untracked-files=no')) stop('Files here were changed by hand, so nothing was updated. Make changes in the project copy instead. To see them: git status');
const before = git('rev-parse', 'HEAD');
try { git('pull', '--ff-only'); }
catch (error) { stop('Couldn’t update, so nothing changed. Git said:\n' + String(error.stderr).trim()); }
const news = git('log', '--format=%s', `${before}..HEAD`).replace(/^(?=.)/gm, '  ');
console.log(news ? `Updated:\n${news}\nYour team and key are unchanged. If openstaff is running, stop it and start it again.` : 'Already up to date.');

// Cloned from a folder on this computer? Work that isn't committed there doesn't come along, so say so.
const from = quiet('remote', 'get-url', 'origin');
if (from.startsWith('/') && quiet('-C', from, 'status', '--porcelain')) console.log(`Not included: changes in ${from} that aren’t committed yet.`);
