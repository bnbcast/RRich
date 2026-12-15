/* Tiny static server for the built monorepo root dist/ (local verification).
   Usage: node scripts/serve.mjs [port]  — serves dist/ with SPA fallback to each app's index.html. */
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const port = parseInt(process.argv[2] || '4173', 10);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json' };

createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  let rel = decodeURIComponent(url.pathname).replace(/^\/+/, '');
  if (rel.startsWith('RRich/')) rel = rel.slice('RRich/'.length);
  let file = join(dist, rel);
  if (!existsSync(file) || statSync(file).isDirectory()) {
    const appMatch = rel.match(/^(finance|fnb|medicine)(\/|$)/);
    file = appMatch ? join(dist, appMatch[1], 'index.html') : join(dist, 'index.html');
    if (!existsSync(file)) { res.writeHead(404); res.end('not built — run npm run build'); return; }
  }
  const body = readFileSync(file);
  res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
  res.end(body);
}).listen(port, () => console.log(`serving dist/ at http://127.0.0.1:${port}/ (hub at /, apps at /finance /fnb /medicine)`));
