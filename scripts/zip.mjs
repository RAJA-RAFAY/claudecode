/** Zips each built target for store upload, using the system `zip`. */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
for (const target of ['chrome', 'firefox']) {
  const dir = resolve(ROOT, 'dist', target);
  if (!existsSync(dir)) continue;
  const zip = resolve(ROOT, `glassos-${target}.zip`);
  execFileSync('rm', ['-f', zip]);
  execFileSync('zip', ['-qr', zip, '.'], { cwd: dir });
  console.log(`glassos-${target}.zip`);
}
