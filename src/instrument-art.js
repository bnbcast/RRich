/* Deterministic per-instrument SVG artwork (seeded by slug), modelled on
   Schemarick's hardware-art.js: same instrument always gets the same art.
   The sparkline shape is drawn from the instrument's illustrative
   return/volatility assumptions — it is decorative, not a price chart. */
/* logic.js is loaded first by App.jsx as a UMD side effect (window.RRichLogic). */

const CAT_COLORS = {
  'Stocks': '#4F7CFF',
  'Bonds': '#00C2A8',
  'Sukuk': '#B388FF',
  'Mutual Funds & ETFs': '#FFB020',
  'Deposits & Money Market': '#7ED491',
  'Gold, Commodities & Crypto': '#FF9F0A'
};
const CAT_GLYPHS = {
  'Stocks': '↗', 'Bonds': '▤', 'Sukuk': '☾', 'Mutual Funds & ETFs': '▦',
  'Deposits & Money Market': '▣', 'Gold, Commodities & Crypto': '◆'
};

function seriesFor(inst, points) {
  const L = window.RRichLogic;
  const rng = L.mulberry32(L.hashSeed(inst.slug));
  const mu = inst.expReturn || 0.07;
  const sigma = Math.max(0.01, inst.vol || 0.15);
  const drift = (Math.log(1 + mu) - 0.5 * sigma * sigma) / 12;
  const volM = sigma / Math.sqrt(12);
  let v = 100;
  const out = [v];
  for (let i = 1; i < points; i++) {
    const u = Math.max(rng(), 1e-9);
    const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
    v *= Math.exp(drift + volM * z);
    out.push(v);
  }
  return out;
}

export function renderInstrumentSvg(inst, opts) {
  const o = opts || {};
  const W = o.width || 560, H = o.height || 200;
  const color = CAT_COLORS[inst.cat] || '#4F7CFF';
  const glyph = CAT_GLYPHS[inst.cat] || '◆';
  const data = seriesFor(inst, 56);
  const mn = Math.min(...data), mx = Math.max(...data);
  const pad = (mx - mn) * 0.15 || 10;
  const lo = mn - pad, hi = mx + pad;
  const X = (i) => 14 + (W - 28) * i / (data.length - 1);
  const Y = (v) => 12 + (H - 24) * (1 - (v - lo) / (hi - lo));
  const line = data.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join(' ');
  const area = line + ` L${X(data.length - 1).toFixed(1)} ${H - 6} L${X(0).toFixed(1)} ${H - 6} Z`;
  const last = data[data.length - 1];
  const endUp = last >= data[0];
  const gid = 'g' + String(inst.slug).replace(/[^a-z0-9]/gi, '');
  const dots = [1, 2, 3, 4, 5].map((i) =>
    `<circle cx="${W - 78 + i * 13}" cy="${H - 18}" r="4" fill="${i <= (inst.risk || 3) ? color : 'rgba(128,128,140,.35)'}" />`
  ).join('');
  const ticker = String(inst.ticker || '').slice(0, 10);
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${ticker} illustrative artwork">` +
    `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="${color}" stop-opacity=".38"/><stop offset="1" stop-color="${color}" stop-opacity=".02"/></linearGradient></defs>` +
    `<rect width="${W}" height="${H}" fill="${color}" opacity=".07"/>` +
    [0.25, 0.5, 0.75].map((f) => `<line x1="14" x2="${W - 14}" y1="${(H * f).toFixed(1)}" y2="${(H * f).toFixed(1)}" stroke="${color}" stroke-opacity=".14" stroke-width="1"/>`).join('') +
    `<path d="${area}" fill="url(#${gid})"/>` +
    `<path d="${line}" fill="none" stroke="${color}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>` +
    `<circle cx="${X(data.length - 1).toFixed(1)}" cy="${Y(last).toFixed(1)}" r="4" fill="${color}"/>` +
    `<text x="18" y="34" font-family="ui-monospace,Menlo,Consolas,monospace" font-size="21" font-weight="800" fill="${color}">${ticker}</text>` +
    `<text x="18" y="${H - 14}" font-size="15" fill="${color}" opacity=".85">${glyph} ${endUp ? '▲' : '▼'} simulated shape — not a price chart</text>` +
    dots +
    `</svg>`;
}

export function artSeedCheck(inst) {
  const a = seriesFor(inst, 8);
  return Math.min(2, Math.max(0.5, a[7] / a[0]));
}
