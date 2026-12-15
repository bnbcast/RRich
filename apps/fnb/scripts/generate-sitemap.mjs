/* Sitemap (core articles + sections) and robots.txt into dist/.
   Base URL single-sourced via RRICH_BASE_URL (workflow sets the Pages origin). */
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
if (!existsSync(dist)) {
  console.error('generate-sitemap: dist/ missing — run vite build first.');
  process.exit(1);
}
const BASE = (process.env.RRICH_BASE_URL || 'https://bnbcast.github.io/RRich').replace(/\/$/, '');
const require = createRequire(import.meta.url);
const D = require(join(root, 'data.js'));
const lastmod = new Date().toISOString().slice(0, 10);

const urls = [`${BASE}/`];
['explore', 'studio', 'tools', 'learn', 'about'].forEach((s) => urls.push(`${BASE}/${s}/`));
D.catalog().filter((c) => c.core).forEach((c) => urls.push(`${BASE}/i/${c.slug}/`));

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls.map((u) => `  <url><loc>${u}</loc><lastmod>${lastmod}</lastmod></url>`),
  '</urlset>',
  ''
].join('\n');
writeFileSync(join(dist, 'sitemap.xml'), xml);
writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${BASE}/sitemap.xml\n`);
console.log(`generate-sitemap: ${urls.length} URLs -> dist/sitemap.xml (+ robots.txt)`);
