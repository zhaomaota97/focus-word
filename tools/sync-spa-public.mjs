import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const source = join(root, 'spa', 'public');
const target = join(root, 'spa-dist');
if (!existsSync(source)) process.exit(0);
mkdirSync(target, { recursive: true });
cpSync(source, target, { recursive: true, force: true });
for (const file of ['sw.js', 'manifest.webmanifest']) {
  const path = join(target, file);
  if (!existsSync(path)) throw new Error(`missing public artifact: ${path}`);
}
