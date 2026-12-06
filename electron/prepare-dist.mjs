import fs from 'node:fs';
import path from 'node:path';

const rootDist = path.resolve(import.meta.dirname, '..', 'dist');
const electronDist = path.resolve(import.meta.dirname, 'dist');

if (!fs.existsSync(rootDist)) {
  throw new Error('Root dist/ does not exist. Run "npm run build" in root first.');
}

fs.rmSync(electronDist, { recursive: true, force: true });
fs.cpSync(rootDist, electronDist, { recursive: true, force: true });
console.log('Copied dist/ to electron/dist/ for Windows packaging.');
