import React from 'react';

export const PALETTE = ['#4F7CFF', '#00C2A8', '#FFB020', '#FF6482', '#B388FF', '#64D2FF', '#7ED491', '#FF9F0A'];
export function colorFor(i) { return PALETTE[Math.abs(i) % PALETTE.length]; }

function polar(cx, cy, r, angleDeg) {
  const a = (angleDeg - 90) * Math.PI / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
}
function arcPath(cx, cy, rO, rI, a0, a1) {
  const [x0, y0] = polar(cx, cy, rO, a0), [x1, y1] = polar(cx, cy, rO, a1);
  const [x2, y2] = polar(cx, cy, rI, a1), [x3, y3] = polar(cx, cy, rI, a0);
  const large = (a1 - a0) > 180 ? 1 : 0;
  if (a1 - a0 >= 359.99) {
    const mid = a0 + 180;
    const [mx, my] = polar(cx, cy, rO, mid), [mx2, my2] = polar(cx, cy, rI, mid);
    return [
      `M${x0.toFixed(2)} ${y0.toFixed(2)} A${rO} ${rO} 0 1 1 ${mx.toFixed(2)} ${my.toFixed(2)}`,
      `A${rO} ${rO} 0 1 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`,
      `L${x2.toFixed(2)} ${y2.toFixed(2)}`,
      `A${rI} ${rI} 0 1 0 ${mx2.toFixed(2)} ${my2.toFixed(2)}`,
      `A${rI} ${rI} 0 1 0 ${x3.toFixed(2)} ${y3.toFixed(2)} Z`
    ].join(' ');
  }
  return [
    `M${x0.toFixed(2)} ${y0.toFixed(2)} A${rO} ${rO} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`,
    `L${x2.toFixed(2)} ${y2.toFixed(2)} A${rI} ${rI} 0 ${large} 0 ${x3.toFixed(2)} ${y3.toFixed(2)} Z`
  ].join(' ');
}

export function Donut({ items, totalLabel }) {
  const total = items.reduce((s, x) => s + (x.value > 0 ? x.value : 0), 0);
  if (!total) {
    return (
      <div className="chart-empty" role="status">
        <svg viewBox="0 0 200 200" className="donut-svg" aria-hidden="true"><circle cx="100" cy="100" r="68" fill="none" stroke="var(--border-strong)" strokeWidth="30" /></svg>
        <p>No holdings yet. Add an instrument to see the allocation.</p>
      </div>
    );
  }
  let acc = 0;
  const gap = items.length > 1 ? 1.5 : 0;
  const segs = items.filter((x) => x.value > 0).map((x, i) => {
    const sweep = x.value / total * 360;
    const a0 = acc + (i ? gap / 2 : 0), a1 = acc + sweep - (i ? gap / 2 : 0);
    acc += sweep;
    return { ...x, d: arcPath(100, 100, 84, 52, a0, Math.max(a1, a0 + 0.5)), pct: x.value / total };
  });
  return (
    <svg viewBox="0 0 200 200" className="donut-svg" role="img" aria-label={`Allocation donut. Total ${totalLabel || ''}. Top holding ${segs[0] ? segs[0].label : ''} ${segs[0] ? Math.round(segs[0].pct * 100) : 0}%.`}>
      {segs.map((s, i) => (
        <path key={i} d={s.d} fill={s.color} stroke="var(--bg-canvas)" strokeWidth="1.5">
          <title>{s.label}: {Math.round(s.pct * 100)}%</title>
        </path>
      ))}
      <text x="100" y="96" textAnchor="middle" className="donut-c1">{segs.length} holdings</text>
      <text x="100" y="114" textAnchor="middle" className="donut-c2">100%</text>
    </svg>
  );
}

function niceDomain(values, padFrac) {
  let mn = Infinity, mx = -Infinity;
  values.forEach((v) => { if (v != null && isFinite(v)) { mn = Math.min(mn, v); mx = Math.max(mx, v); } });
  if (!isFinite(mn)) return [0, 1];
  const pad = (mx - mn) * (padFrac == null ? 0.06 : padFrac) || Math.abs(mx) * 0.05 || 1;
  return [mn - pad, mx + pad];
}

export function BandChart({ band, formatY, title, marker }) {
  if (!band || !band.median || band.median.length < 2) return <div className="chart-empty">Not enough data to chart.</div>;
  const W = 720, H = 300, mL = 74, mR = 16, mT = 14, mB = 32;
  const iw = W - mL - mR, ih = H - mT - mB;
  const [mn, mx] = niceDomain(band.p10.concat(band.p90));
  const X = (i) => mL + iw * i / (band.median.length - 1);
  const Y = (v) => mT + ih - (v - mn) / (mx - mn) * ih;
  const line = (arr) => arr.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(' ');
  const bandPath = line(band.p90) + ' ' + band.p10.slice().reverse().map((v, ri) => {
    const i = band.p10.length - 1 - ri;
    return `L${X(i).toFixed(1)} ${Y(v).toFixed(1)}`;
  }).join(' ') + ' Z';
  const ticks = [0, 0.33, 0.66, 1].map((f) => mn + (mx - mn) * f);
  const fmt = formatY || ((v) => String(Math.round(v)));
  return (
    <figure className="chart-fig">
      <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg" role="img" aria-label={title || `Simulated growth band, median ending at ${fmt(band.median[band.median.length - 1])}`}>
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={mL} x2={W - mR} y1={Y(t)} y2={Y(t)} className="grid-line" />
            <text x={mL - 8} y={Y(t) + 4} textAnchor="end" className="axis-label">{fmt(t)}</text>
          </g>
        ))}
        <path d={bandPath} className="band-fill" />
        <path d={line(band.median)} className="band-median" fill="none" />
        {marker != null && marker >= 0 && marker < band.median.length && (
          <g pointerEvents="none">
            <line x1={X(marker)} x2={X(marker)} y1={mT} y2={mT + ih} stroke="var(--accent)" strokeWidth="2" strokeDasharray="5 4" />
            <circle cx={X(marker)} cy={Y(band.median[marker])} r="5" fill="var(--accent)" stroke="var(--surface)" strokeWidth="2" />
            <circle cx={X(marker)} cy={Y(band.p10[marker])} r="4" fill="var(--text-2)" />
            <circle cx={X(marker)} cy={Y(band.p90[marker])} r="4" fill="var(--text-2)" />
          </g>
        )}
        {[0, 0.5, 1].map((f, i) => {
          const idx = Math.round(f * (band.median.length - 1));
          return <text key={i} x={X(idx)} y={H - 8} textAnchor="middle" className="axis-label">Year {idx}</text>;
        })}
      </svg>
      <figcaption>Median simulated path (line) with p10–p90 range (shaded). Illustrative simulation — not a projection or guarantee.</figcaption>
    </figure>
  );
}

export function LineChart({ series, formatY }) {
  const all = [];
  series.forEach((s) => s.data.forEach((v) => { if (isFinite(v)) all.push(v); }));
  if (!all.length) return <div className="chart-empty">No data.</div>;
  const W = 720, H = 260, mL = 74, mR = 16, mT = 14, mB = 32;
  const iw = W - mL - mR, ih = H - mT - mB;
  const [mn, mx] = niceDomain(all.concat([0]));
  const n = Math.max(...series.map((s) => s.data.length));
  const X = (i) => mL + iw * i / Math.max(1, n - 1);
  const Y = (v) => mT + ih - (v - mn) / (mx - mn) * ih;
  const fmt = formatY || ((v) => String(Math.round(v)));
  const ticks = [0, 0.5, 1].map((f) => mn + (mx - mn) * f);
  return (
    <figure className="chart-fig">
      <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg" role="img" aria-label={series.map((s) => `${s.label}: ${fmt(s.data[s.data.length - 1])}`).join('. ')}>
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={mL} x2={W - mR} y1={Y(t)} y2={Y(t)} className="grid-line" />
            <text x={mL - 8} y={Y(t) + 4} textAnchor="end" className="axis-label">{fmt(t)}</text>
          </g>
        ))}
        {series.map((s, si) => (
          <path key={si} d={s.data.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(' ')} fill="none" stroke={s.color} strokeWidth="2.5" strokeDasharray={s.dash || ''} />
        ))}
      </svg>
      <figcaption>{series.map((s) => `${s.label}: ${fmt(s.data[s.data.length - 1])}`).join(' · ')}</figcaption>
    </figure>
  );
}

export function Scatter({ points }) {
  if (!points.length) return <div className="chart-empty">Add holdings to plot risk vs return.</div>;
  const W = 720, H = 300, mL = 58, mR = 80, mT = 16, mB = 36;
  const iw = W - mL - mR, ih = H - mT - mB;
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
  const [xmn, xmx] = niceDomain(xs.concat([0]), 0.15);
  const [ymn, ymx] = niceDomain(ys.concat([0]), 0.15);
  const X = (v) => mL + (v - xmn) / (xmx - xmn) * iw;
  const Y = (v) => mT + ih - (v - ymn) / (ymx - ymn) * ih;
  const fmtP = (v) => (v * 100).toFixed(0) + '%';
  return (
    <figure className="chart-fig">
      <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg" role="img" aria-label="Risk versus assumed return scatter for current holdings. Bubble size grows with allocation weight.">
        {[0, 0.5, 1].map((f, i) => (
          <g key={'x' + i}>
            <text x={X(xmn + (xmx - xmn) * f)} y={H - 10} textAnchor="middle" className="axis-label">{fmtP(xmn + (xmx - xmn) * f)}</text>
          </g>
        ))}
        {[0, 0.5, 1].map((f, i) => (
          <g key={'y' + i}>
            <line x1={mL} x2={W - mR} y1={Y(ymn + (ymx - ymn) * f)} y2={Y(ymn + (ymx - ymn) * f)} className="grid-line" />
            <text x={mL - 8} y={Y(ymn + (ymx - ymn) * f) + 4} textAnchor="end" className="axis-label">{fmtP(ymn + (ymx - ymn) * f)}</text>
          </g>
        ))}
        <text x={mL + iw / 2} y={H - 10} textAnchor="middle" className="axis-title" />
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={X(p.x)} cy={Y(p.y)} r={5 + Math.sqrt(Math.max(0, p.weight)) * 22} fill={p.color} fillOpacity="0.55" stroke={p.color} strokeWidth="1.5">
              <title>{p.label}: assumed {fmtP(p.y)} return, {fmtP(p.x)} volatility, weight {Math.round(p.weight * 100)}%</title>
            </circle>
            <text x={X(p.x) + 10} y={Y(p.y) - 8} className="scatter-label">{p.label}</text>
          </g>
        ))}
      </svg>
      <figcaption>Horizontal: assumed volatility · Vertical: assumed return · Bubble size: allocation weight. Illustrative assumptions only.</figcaption>
    </figure>
  );
}
