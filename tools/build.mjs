import { mkdir, writeFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { relative } from 'node:path';
import { assets, asset } from '../server/assets.mjs';

const dist = new URL('../dist/', import.meta.url);
await mkdir(dist, { recursive: true });
for (const item of await readdir(dist, { recursive: true, withFileTypes: true })) {
  const path = item.parentPath + '/' + item.name;
  if (!item.isDirectory() && !assets.has(relative(fileURLToPath(dist), path))) {
    throw new Error('Unexpected build output. Move it outside dist before building: ' + path);
  }
}
for (const path of assets) {
  const file = new URL(path, dist);
  await mkdir(new URL('.', file), { recursive: true });
  await writeFile(file, await asset(path, process.env.OPENSTAFF_MODE === 'personal'));
}
console.log('Built', assets.size, 'public files in dist/');
