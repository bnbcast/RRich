/* Build all three apps (finance/fnb/medicine) into root dist/<app>/ with a hub at /
   and a 404.html redirector for SPA variant paths. Run from repo root: node scripts/build-all.mjs */
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const APPS = ['finance', 'fnb', 'medicine'];
const BASE_ORIGIN = (process.env.RRICH_BASE_URL || 'https://bnbcast.github.io/RRich').replace(/\/$/, '');

const counts = {};
for (const app of APPS) {
  const appDir = join(root, 'apps', app);
  const env = {
    ...process.env,
    VITE_BASE: `/RRich/${app}/`,
    RRICH_BASE_URL: `${BASE_ORIGIN}/${app}`
  };
  console.log(`\n=== build apps/${app} (base /RRich/${app}/) ===`);
  execFileSync(process.execPath, [join(appDir, 'node_modules', 'vite', 'bin', 'vite.js'), 'build'], { cwd: appDir, env, stdio: 'inherit' });
  execFileSync(process.execPath, [join(appDir, 'scripts', 'gen-path-shells.mjs')], { cwd: appDir, env, stdio: 'inherit' });
  execFileSync(process.execPath, [join(appDir, 'scripts', 'generate-sitemap.mjs')], { cwd: appDir, env, stdio: 'inherit' });
  execFileSync(process.execPath, [join(appDir, 'scripts', 'check-bundle.mjs')], { cwd: appDir, env, stdio: 'inherit' });
  const dest = join(root, 'dist', app);
  mkdirSync(dest, { recursive: true });
  cpSync(join(appDir, 'dist'), dest, { recursive: true, force: true });
  const D = require(join(appDir, 'data.js'));
  counts[app] = { total: D.catalog().length, core: D.CORE.length };
  console.log(`apps/${app}: ${counts[app].total} entries (${counts[app].core} core)`);
}

const totalCount = APPS.reduce((s, a) => s + counts[a].total, 0);
const totalCore = APPS.reduce((s, a) => s + counts[a].core, 0);
const hub = readFileSync(join(root, 'hub.html'), 'utf8')
  .replaceAll('__FINANCE_COUNT__', counts.finance.total.toLocaleString('en-US'))
  .replaceAll('__FNB_COUNT__', counts.fnb.total.toLocaleString('en-US'))
  .replaceAll('__MEDICINE_COUNT__', counts.medicine.total.toLocaleString('en-US'))
  .replaceAll('__TOTAL_COUNT__', totalCount.toLocaleString('en-US'))
  .replaceAll('__TOTAL_CORE__', totalCore.toLocaleString('en-US'));
writeFileSync(join(root, 'dist', 'index.html'), hub);

const notFound = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>RRich</title></head><body><script>
(function(){var p=location.pathname;var m=p.match(/\\/(finance|fnb|medicine)\\/(.*)$/);if(m){location.replace('/RRich/'+m[1]+'/#/'+m[2]+location.search);}else{location.replace('/RRich/');}})();
</script><p>Redirecting… <a href="/RRich/">RRich home</a></p></body></html>`;
writeFileSync(join(root, 'dist', '404.html'), notFound);
console.log(`\nbuild-all: TOTAL ${totalCount} entries (${totalCore} core) -> dist/ (hub + finance/ + fnb/ + medicine/ + 404.html)`);
if (totalCount < 100000) {
  console.error(`WARNING: total catalog ${totalCount} < 100000 target`);
  process.exit(2);
}
