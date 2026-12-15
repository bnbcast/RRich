/* Run every app's smoke suite and print measured catalog totals. From repo root: node scripts/test-all.mjs */
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const APPS = ['finance', 'fnb', 'medicine'];
let total = 0, totalCore = 0;
for (const app of APPS) {
  const appDir = join(root, 'apps', app);
  console.log(`\n=== test apps/${app} ===`);
  execFileSync(process.execPath, [join(appDir, 'test-smoke.js')], { cwd: appDir, stdio: 'inherit' });
  const D = require(join(appDir, 'data.js'));
  const n = D.catalog().length;
  total += n;
  totalCore += D.CORE.length;
  console.log(`apps/${app}: ${n} entries (${D.CORE.length} core)`);
}
console.log(`\nTOTAL catalog entries: ${total} (core ${totalCore})`);
if (total < 100000) {
  console.error(`WARNING: total ${total} < 100000 target`);
  process.exit(2);
}
