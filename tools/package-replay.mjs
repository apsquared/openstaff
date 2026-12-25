// Build a single-file public viewer. Never inline the board, fixtures or private state.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { avatar } from '../demo/portraits.mjs';
import { showcase, blueprint, download } from '../demo/exports.mjs';

const file = name => new URL('../demo/' + name, import.meta.url);
const read = name => readFile(file(name), 'utf8');
const [html, css, player] = await Promise.all(['replay.html','board.css','replay.mjs'].map(read));
const sample = showcase();
const portraits = Object.fromEntries(sample.people.map(({avatar:id}) => [id, avatar(id)]));
const script = [
  'const showcase = () => (' + JSON.stringify(sample) + ');',
  'const portraits = ' + JSON.stringify(portraits) + ';',
  'const avatar = id => portraits[id];',
  'const blueprint = () => ' + JSON.stringify(blueprint()) + ';',
  download.toString(),
  player.replace(/^import .*;$/gm, ''),
].join('\n');
const hash = text => "'sha256-" + createHash('sha256').update(text).digest('base64') + "'";
const offline = html
  .replace("default-src 'self'", "default-src 'none'; script-src " + hash(script) + "; style-src " + hash(css))
  .replace('<link rel="stylesheet" href="board.css">', () => '<style>' + css + '</style>')
  .replace('<script type="module" src="replay.mjs"></script>', () => '<script type="module">' + script + '</script>');
if (/PRIVATE_CANARY|DEMO-01|localStorage|fictional-local-calendar|<script[^>]* src=|<link /i.test(offline)) {
  throw new Error('Unexpected private marker or external dependency');
}
await writeFile(file('Team-Replay.html'), offline);
