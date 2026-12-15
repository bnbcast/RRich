/* Generate static HTML shells for path routes so direct loads / refreshes work
   on static hosting (GitHub Pages has no SPA fallback):
     dist/i/<slug>/index.html        (every catalog article)
     dist/<section>/index.html       (explore, studio, tools, learn, about)
     dist/learn/<lesson-id>/index.html
   Article shells get per-article <title>/description, self-canonical, og:url and
   JSON-LD (DefinedTerm + BreadcrumbList) injected from catalog data — mirroring
   Schemarick's production shells. Canonical base from RRICH_BASE_URL. */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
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
const BASE = (process.env.RRICH_BASE_URL || 'https://bnbcast.github.io/RRich').replace(/\/$/, '');
const shellHtml = readFileSync(indexHtml, 'utf8');

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function inject(html, { title, description, canonical, jsonLd }) {
  let out = html.replace(/<meta property="og:[^>]*>\s*/g, '').replace(/<link rel="canonical"[^>]*>\s*/g, '');
  if (title) out = out.replace(/<title>.*?<\/title>/, `<title>${esc(title)}</title>`);
  if (description) out = out.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(description.slice(0, 155))}">`);
  const tags = [];
  if (canonical) {
    tags.push(`<link rel="canonical" href="${esc(canonical)}">`);
    tags.push(`<meta property="og:url" content="${esc(canonical)}">`);
  }
  if (title) tags.push(`<meta property="og:title" content="${esc(title)}">`);
  if (description) tags.push(`<meta property="og:description" content="${esc(description.slice(0, 155))}">`);
  if (tags.length) out = out.replace('</head>', tags.join('\n') + '\n</head>');
  if (jsonLd) {
    const ld = JSON.stringify(jsonLd).replace(/</g, '\\u003c');
    out = out.replace('</head>', `<script type="application/ld+json">${ld}</script>\n</head>`);
  }
  return out;
}

let written = 0;
function shell(relDir, html) {
  const dir = join(dist, relDir);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), html || shellHtml);
  written++;
}

// Core-only shells at 100k-catalog scale; variant refreshes hydrate via 404.html SPA fallback.
catalog.filter((c) => c.core).forEach((c) => {
  const canonical = `${BASE}/i/${c.slug}/`;
  const title = `${c.name} (${c.ticker}) — RRich`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'DefinedTerm', name: c.name, alternateName: c.ticker,
        description: c.summary, url: canonical,
        inDefinedTermSet: { '@type': 'DefinedTermSet', name: 'RRich — Finance Encyclopedia' }
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE}/` },
          { '@type': 'ListItem', position: 2, name: 'Explore', item: `${BASE}/explore/` },
          { '@type': 'ListItem', position: 3, name: c.name }
        ]
      }
    ]
  };
  shell(join('i', c.slug), inject(shellHtml, { title, description: c.summary, canonical, jsonLd }));
});
['explore', 'studio', 'tools', 'learn', 'about'].forEach((s) => {
  shell(s, inject(shellHtml, { canonical: `${BASE}/${s}/` }));
});
(D.LESSONS || []).forEach((l) => {
  shell(join('learn', l.id), inject(shellHtml, {
    title: `${l.title} — RRich Learn`, description: l.goal, canonical: `${BASE}/learn/${l.id}/`
  }));
});
copyFileSync(indexHtml, join(dist, '404.html'));
console.log(`gen-path-shells: wrote ${written} shells (${catalog.filter((c) => c.core).length} core articles + 5 sections + ${(D.LESSONS || []).length} lessons) + 404.html SPA fallback`);
