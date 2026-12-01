import { readdir, mkdir, copyFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = path.join(root, 'assets/public-photos');
const destination = path.join(root, 'assets/photos');
let copied = 0, preserved = 0;
async function restore(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) { await restore(file); continue; }
    if (!entry.isFile() || !/\.jpe?g$/i.test(entry.name)) continue;
    const target = path.join(destination, path.relative(source, file));
    await mkdir(path.dirname(target), { recursive: true });
    try { await copyFile(file, target, constants.COPYFILE_EXCL); copied++; }
    catch (error) { if (error.code === 'EEXIST') preserved++; else throw error; }
  }
}
await restore(source);
console.log(`Restored ${copied} public photo copies; preserved ${preserved} existing local files. Originals were not overwritten.`);
