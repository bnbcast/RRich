/* Verify curated official-source links in data.js.
   Policy (mirrors Schemarick's verify-datasheets): https only, no credentials,
   no IP-literal/punycode hosts, no URL shorteners. Classifies each URL as
   live | blocked (403/429 bot wall) | dead | invalid. Exit 2 = security fail,
   --strict also exits 1 on dead links. Usage: node scripts/verify-sources.mjs [--strict] [--write-report] */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const D = require(join(root, 'data.js'));
const strict = process.argv.includes('--strict');
const writeReport = process.argv.includes('--write-report');

const SHORTENERS = new Set(['bit.ly','tinyurl.com','t.co','goo.gl','rb.gy','s.id','cutt.ly','tiny.cc']);
function classifyUrl(raw) {
  let u;
  try { u = new URL(raw); } catch (e) { return { ok: false, why: 'unparseable' }; }
  if (u.protocol !== 'https:') return { ok: false, why: 'not https' };
  if (u.username || u.password) return { ok: false, why: 'embedded credentials' };
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(u.hostname)) return { ok: false, why: 'IP-literal host' };
  if (u.hostname.startsWith('xn--')) return { ok: false, why: 'punycode host' };
  if (SHORTENERS.has(u.hostname.replace(/^www\./, ''))) return { ok: false, why: 'shortener host' };
  return { ok: true, url: u };
}

const byUrl = new Map();
D.catalog().forEach((c) => {
  (c.sources || []).forEach((s) => {
    if (!byUrl.has(s.url)) byUrl.set(s.url, []);
    byUrl.get(s.url).push(c.slug);
  });
});
console.log(`verify-sources: ${byUrl.size} unique URLs across catalog`);

async function probe(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(url, { signal: ctrl.signal, redirect: 'follow', headers: { 'user-agent': 'RRich-source-verifier/0.1' } });
    clearTimeout(timer);
    if (res.status === 403 || res.status === 429) return 'blocked';
    if (res.ok) return 'live';
    return 'dead';
  } catch (e) {
    clearTimeout(timer);
    return 'dead';
  }
}

let securityFail = 0, dead = 0, blocked = 0;
const report = [];
for (const [url, slugs] of byUrl) {
  const c = classifyUrl(url);
  if (!c.ok) {
    securityFail++;
    report.push({ url, status: 'invalid:' + c.why, slugs });
    console.log(`FAIL(invalid:${c.why}) ${url} [${slugs.join(', ')}]`);
    continue;
  }
  const status = await probe(url);
  if (status === 'dead') dead++;
  if (status === 'blocked') blocked++;
  report.push({ url, status, slugs });
  console.log(`${status.toUpperCase().padEnd(7)} ${url} [${slugs.join(', ')}]`);
}
console.log(`\nsummary: ${byUrl.size} urls, live=${byUrl.size - dead - blocked - securityFail}, blocked=${blocked}, dead=${dead}, invalid=${securityFail}`);
if (writeReport) {
  writeFileSync(join(root, 'verify-sources-report.json'), JSON.stringify({ generatedAt: new Date().toISOString(), report }, null, 2));
  console.log('wrote verify-sources-report.json');
}
if (securityFail) process.exit(2);
if (strict && dead) process.exit(1);
