/* Generate static HTML shells for path routes so direct loads / refreshes work
   on static hosting (GitHub Pages has no SPA fallback):
     dist/i/<core-slug>/index.html  (every core instrument article)
     dist/<section>/index.html      (explore, studio, tools, learn, about)
   Each shell is a copy of dist/index.html; the SPA hydrates from pathname. */
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const indexHtml = join(dist, 'index.html');
if (!existsSync(indexHtml)) {
  console.error('gen-path-shells: dist/index.html missing — run vite build first.');
  process.exit(1);
}
const require = createRequire(import.meta.url);
const D = require(join(root, 'data.js'));
const catalog = D.catalog();
// All catalog slugs get shells: hash->path bridging means refresh/bookmark on any
// article URL must resolve, and GitHub Pages has no SPA fallback. Sitemap stays core-only.
const core = catalog;

let written = 0;
function shell(relDir) {
  const dir = join(dist, relDir);
  mkdirSync(dir, { recursive: true });
  copyFileSync(indexHtml, join(dir, 'index.html'));
  written++;
}
core.forEach((c) => shell(join('i', c.slug)));
['explore', 'studio', 'tools', 'learn', 'about'].forEach((s) => shell(s));
(D.LESSONS || []).forEach((l) => shell(join('learn', l.id)));
console.log(`gen-path-shells: wrote ${written} shells (${core.length} articles + 5 sections)`);
