/* Bundle budget gate (build-time): fail the build if JS/CSS gzip sizes breach caps.
   Mirrors Schemarick's check-bundle.mjs, retargeted to RRich chunks. */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
if (!existsSync(join(dist, 'index.html'))) {
  console.error('check-bundle: dist/index.html missing.');
  process.exit(1);
}

const CAPS = { mainGzip: 125000, studioGzip: 20000, cssGzip: 8000, totalJsGzip: 150000, totalRaw: 700000 };
const SHELL_RE = /(^|\/)(i\/.+|explore|studio|tools|learn|about)\/index\.html$/;

function walk(dir, out) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}
const files = walk(dist, []);
let totalRaw = 0, mainGzip = 0, studioGzip = 0, cssGzip = 0, totalJsGzip = 0, sawStudio = false;
for (const f of files) {
  const rel = relative(dist, f).replace(/\\/g, '/');
  if (SHELL_RE.test(rel) || rel === 'sitemap.xml' || rel === 'robots.txt') continue;
  const buf = readFileSync(f);
  totalRaw += buf.length;
  if (rel.endsWith('.js')) {
    const gz = gzipSync(buf).length;
    totalJsGzip += gz;
    if (/Studio-.*\.js$/.test(rel)) { studioGzip = gz; sawStudio = true; }
    else mainGzip = Math.max(mainGzip, gz);
  } else if (rel.endsWith('.css')) {
    cssGzip += gzipSync(buf).length;
  }
}
let fail = 0;
function check(label, value, cap) {
  const status = value <= cap ? 'OK  ' : 'OVER';
  if (value > cap) fail++;
  console.log(`${status} ${label}: ${value.toLocaleString('en-US')} (cap ${cap.toLocaleString('en-US')})`);
}
check('main JS gzip', mainGzip, CAPS.mainGzip);
check('Studio chunk gzip', studioGzip, CAPS.studioGzip);
check('CSS gzip', cssGzip, CAPS.cssGzip);
check('total JS gzip', totalJsGzip, CAPS.totalJsGzip);
check('total raw (excl. shells)', totalRaw, CAPS.totalRaw);
if (!sawStudio) { console.log('OVER Studio chunk missing — lazy split lost'); fail++; }
if (fail) { console.error(`check-bundle: ${fail} budget breach(es)`); process.exit(1); }
console.log('check-bundle: within budget');
