import React, { useEffect, useMemo, useState } from 'react';
import { Donut, BandChart, Scatter, colorFor } from './charts.jsx';

const L = window.RRichLogic;
const D = window.RRichData;
const MAX_HOLDINGS = 8;
const LS_KEY = 'rrich:portfolio:v1';

function normalize(list) {
  const sum = list.reduce((s, h) => s + (h.weight > 0 ? h.weight : 0), 0);
  if (sum <= 0) return list.map((h, i) => ({ ...h, weight: i === 0 ? 100 : 0 }));
  return list.map((h) => ({ ...h, weight: h.weight / sum * 100 }));
}
function fromPreset(id) {
  const p = D.PRESETS.find((x) => x.id === id) || D.PRESETS[2];
  return { holdings: normalize(p.holdings.map((h) => ({ slug: h.slug, weight: h.weight }))), presetId: p.id };
}
function initialHoldings(query, bySlug) {
  if (query && query.p) {
    try {
      const parsed = JSON.parse(decodeURIComponent(escape(atob(query.p))));
      if (Array.isArray(parsed) && parsed.length && parsed.every((h) => h && bySlug.get(h.slug) && isFinite(h.weight))) {
        return { holdings: normalize(parsed.slice(0, MAX_HOLDINGS).map((h) => ({ slug: h.slug, weight: Math.max(0, +h.weight) }))), presetId: '' };
      }
    } catch (e) { /* fall through */ }
  }
  if (query && query.preset) return fromPreset(query.preset);
  if (query && query.add && bySlug.get(query.add)) {
    return { holdings: [{ slug: query.add, weight: 100 }], presetId: '' };
  }
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (Array.isArray(saved.holdings) && saved.holdings.length && saved.holdings.every((h) => bySlug.get(h.slug))) {
        return { holdings: normalize(saved.holdings.slice(0, MAX_HOLDINGS)), presetId: saved.presetId || '' };
      }
    }
  } catch (e) { /* ignore */ }
  return fromPreset('balanced-core');
}
function download(name, text, type) {
  const blob = new Blob([text], { type: type || 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 800);
}
function csvCell(v) {
  const s = String(v == null ? '' : v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

export default function Studio({ catalog, bySlug, query, onToast, RiskDots }) {
  const init = useMemo(() => initialHoldings(query || {}, bySlug), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [holdings, setHoldings] = useState(init.holdings);
  const [presetId, setPresetId] = useState(init.presetId || '');
  const [palQuery, setPalQuery] = useState('');
  const [palCat, setPalCat] = useState('');
  const [amount, setAmount] = useState(10000000);
  const [years, setYears] = useState(20);
  const [scenarioId, setScenarioId] = useState('');

  useEffect(() => {
    try { localStorage.setItem(LS_KEY, JSON.stringify({ version: 1, presetId, holdings })); } catch (e) { /* private mode */ }
  }, [holdings, presetId]);

  const resolved = holdings.map((h) => ({ ...h, inst: bySlug.get(h.slug) })).filter((h) => h.inst);
  const stats = useMemo(() => L.portfolioStats(resolved.map((h) => ({
    slug: h.slug, weight: h.weight, expectedReturn: h.inst.expReturn, volatility: h.inst.vol, classKey: h.inst.classKey
  })), { riskFree: 0.04 }), [holdings]); // eslint-disable-line react-hooks/exhaustive-deps

  const band = useMemo(() => {
    if (!stats) return null;
    return L.monteCarloBand({ expectedReturn: stats.expectedReturn, volatility: stats.volatility, years, paths: 200, seed: 42, initial: amount });
  }, [stats, amount, years]);

  const scenario = D.SCENARIOS.find((s) => s.id === scenarioId) || null;
  const stress = useMemo(() => {
    if (!scenario || !stats) return null;
    return L.stressImpact(resolved.map((h) => ({ slug: h.slug, weight: h.weight, classKey: h.inst.classKey, ticker: h.inst.ticker })), (h) => {
      const sh = scenario.shocks;
      if (sh[h.classKey] != null) return sh[h.classKey];
      const g = L.groupOf(h.classKey);
      return sh[g] != null ? sh[g] : 0;
    });
  }, [scenario, holdings]); // eslint-disable-line react-hooks/exhaustive-deps

  const coreList = useMemo(() => {
    const q = palQuery.trim().toLowerCase();
    return catalog.filter((c) => c.core).filter((c) => !palCat || c.cat === palCat)
      .filter((c) => !q || (c.ticker + ' ' + c.name + ' ' + c.sector).toLowerCase().includes(q));
  }, [catalog, palQuery, palCat]);

  function loadPreset(id) {
    const loaded = fromPreset(id);
    setHoldings(loaded.holdings); setPresetId(loaded.presetId);
    onToast && onToast('Loaded preset: ' + (D.PRESETS.find((p) => p.id === id) || {}).title);
  }
  function addHolding(slug) {
    if (holdings.some((h) => h.slug === slug)) { onToast && onToast('Already in portfolio'); return; }
    if (holdings.length >= MAX_HOLDINGS) { onToast && onToast('Maximum ' + MAX_HOLDINGS + ' holdings — remove one first'); return; }
    const share = 100 / (holdings.length + 1);
    const next = holdings.map((h) => ({ slug: h.slug, weight: h.weight * (100 - share) / 100 }));
    next.push({ slug, weight: share });
    setHoldings(normalize(next)); setPresetId('');
  }
  function removeHolding(slug) {
    if (holdings.length <= 1) return;
    setHoldings(normalize(holdings.filter((h) => h.slug !== slug))); setPresetId('');
  }
  function setWeight(idx, value) {
    const v = Math.max(0, Math.min(100, +value || 0));
    const next = holdings.map((h) => ({ ...h }));
    const others = next.reduce((s, h, i) => (i === idx ? s : s + h.weight), 0);
    const remaining = 100 - v;
    next.forEach((h, i) => { if (i !== idx) h.weight = others > 0 ? h.weight * remaining / others : remaining / (next.length - 1 || 1); });
    next[idx].weight = v;
    setHoldings(next); setPresetId('');
  }
  function equalWeight() {
    if (!holdings.length) return;
    setHoldings(holdings.map((h) => ({ slug: h.slug, weight: 100 / holdings.length }))); setPresetId('');
  }
  function exportCsv() {
    const rows = [['slug', 'ticker', 'name', 'weight_pct', 'assumed_return_pct', 'assumed_volatility_pct', 'risk_1_5', 'currency']];
    resolved.slice().sort((a, b) => b.weight - a.weight).forEach((h) => {
      rows.push([h.slug, h.inst.ticker, h.inst.name, h.weight.toFixed(2), (h.inst.expReturn * 100).toFixed(2), (h.inst.vol * 100).toFixed(2), h.inst.risk, h.inst.currency].map(csvCell).join(','));
    });
    rows.push(['#', 'RRich educational simulation — illustrative assumptions, not a recommendation', '', '', '', '', '', ''].map(csvCell).join(','));
    download('rrich-portfolio.csv', rows.join('\n'), 'text/csv;charset=utf-8');
  }
  function exportJson() {
    download('rrich-portfolio.json', JSON.stringify({ app: 'RRich Portfolio Studio', kind: 'portfolio', version: 1, presetId, holdings: resolved.map((h) => ({ slug: h.slug, ticker: h.inst.ticker, weight: +h.weight.toFixed(2) })) }, null, 2), 'application/json');
  }
  function copyShare() {
    const payload = btoa(unescape(encodeURIComponent(JSON.stringify(holdings.map((h) => ({ slug: h.slug, weight: Math.round(h.weight * 10) / 10 }))))));
    const url = location.origin + location.pathname + '#/studio?p=' + encodeURIComponent(payload);
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => onToast && onToast('Share link copied'));
    else onToast && onToast(url);
  }

  const donutItems = resolved.map((h, i) => ({ label: h.inst.ticker, value: h.weight, color: colorFor(i) }));
  const scatterPts = resolved.map((h, i) => ({ x: h.inst.vol, y: h.inst.expReturn, weight: h.weight / 100, label: h.inst.ticker, color: colorFor(i) }));
  const medianEnd = band ? band.median[band.median.length - 1] : null;
  const p10End = band ? band.p10[band.p10.length - 1] : null;

  const metricTile = (label, value, sub, cls) => (
    <div className="metric glass" key={label}><div className="k">{label}</div><div className={'v ' + (cls || '')}>{value}</div>{sub ? <div className="s">{sub}</div> : null}</div>
  );

  return (
    <div className="view">
      <div className="sec-head" style={{ marginTop: 0 }}>
        <h1 style={{ margin: 0, fontSize: 30, letterSpacing: '-.02em' }}>Portfolio Studio</h1>
        <span className="badge">Illustrative simulation</span>
      </div>
      <p className="muted" style={{ maxWidth: 760, lineHeight: 1.6, marginTop: 0 }}>
        Add instruments, drag allocations, and watch risk/return consequences update live.
        Educational only — not financial advice, and every return/volatility figure is a labelled illustrative assumption.
      </p>

      <div className="disclaimer" style={{ marginBottom: 14 }}>
        <b>How to read this:</b> the band shows simulated outcomes under the assumptions in each instrument page — not a forecast.
        Past or simulated performance does not predict future results. Allocation examples are not recommendations.
      </div>

      <div className="chip-row" aria-label="Model portfolio presets" style={{ marginBottom: 4 }}>
        {D.PRESETS.map((p) => (
          <button key={p.id} type="button" className={'chip' + (presetId === p.id ? ' on' : '')} onClick={() => loadPreset(p.id)}>{p.title}</button>
        ))}
      </div>
      {presetId && (() => { const p = D.PRESETS.find((x) => x.id === presetId); return p ? <p className="muted small" style={{ margin: '10px 0 0' }}><b>{p.riskLabel}</b> — {p.desc}</p> : null; })()}

      <div className="studio-layout">
        <aside className="palette glass" aria-label="Instrument palette">
          <h3>Instrument Library <span className="muted small">({holdings.length}/{MAX_HOLDINGS} in portfolio)</span></h3>
          <label className="search-field" style={{ marginBottom: 9 }}>
            <span aria-hidden="true">⌕</span>
            <input type="search" value={palQuery} onChange={(e) => setPalQuery(e.target.value)} placeholder="Search ticker or name…" aria-label="Search instruments" />
          </label>
          <select className="sel" value={palCat} onChange={(e) => setPalCat(e.target.value)} aria-label="Filter by category" style={{ width: '100%' }}>
            <option value="">All categories</option>
            {D.CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <div className="palette-list">
            {coreList.slice(0, 60).map((c) => {
              const added = holdings.some((h) => h.slug === c.slug);
              return (
                <div className="pal-row" key={c.slug}>
                  <span className="ticker-badge">{c.ticker}</span>
                  <span className="info"><span className="nm">{c.name}</span><span className="sb">{c.cat} · Risk {c.risk}/5 · {c.currency}</span></span>
                  <button type="button" className="btn btn-sm" disabled={added} onClick={() => addHolding(c.slug)} aria-label={added ? c.ticker + ' already added' : 'Add ' + c.ticker}>{added ? 'Added' : '+ Add'}</button>
                </div>
              );
            })}
            {!coreList.length && <p className="muted small">No instruments match. Try another search.</p>}
          </div>
        </aside>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
          <section className="panel glass" aria-label="Holdings and allocations">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <h3 style={{ margin: 0 }}>Allocations <span className="muted small">(always totals 100%)</span></h3>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-sm" onClick={equalWeight}>Equal weight</button>
                <button type="button" className="btn btn-sm" onClick={exportCsv}>Export CSV</button>
                <button type="button" className="btn btn-sm" onClick={exportJson}>Export JSON</button>
                <button type="button" className="btn btn-sm btn-primary" onClick={copyShare}>Copy share link</button>
              </div>
            </div>
            {resolved.map((h, i) => (
              <div className="holding-row" key={h.slug}>
                <span className="swatch" style={{ background: colorFor(resolved.findIndex((x) => x.slug === h.slug)) }} aria-hidden="true" />
                <span>
                  <a className="holding-name" href={'#/i/' + h.slug}>{h.inst.ticker} · {h.inst.name}</a>
                  <span className="holding-sub">{h.inst.classKey} <RiskDots level={h.inst.risk} /></span>
                </span>
                <span className="slider-cell">
                  <input type="range" min="0" max="100" step="1" value={Math.round(h.weight)} disabled={resolved.length <= 1}
                    onChange={(e) => setWeight(i, e.target.value)}
                    aria-label={h.inst.ticker + ' allocation percent'} />
                </span>
                <output className="wt-out" aria-live="off">{Math.round(h.weight)}%</output>
                <button type="button" className="icon-btn" onClick={() => removeHolding(h.slug)} disabled={resolved.length <= 1} aria-label={'Remove ' + h.inst.ticker}>×</button>
              </div>
            ))}
            {!resolved.length && <p className="muted">Add at least one instrument from the library.</p>}
          </section>

          {stats && (
            <section className="metrics-grid" aria-label="Portfolio metrics" aria-live="polite">
              {metricTile('Assumed return', L.fmtPctAbs(stats.expectedReturn, 1), 'per year, illustrative', stats.expectedReturn >= 0.04 ? 'pos' : '')}
              {metricTile('Volatility', L.fmtPctAbs(stats.volatility, 1), 'weighted avg ' + L.fmtPctAbs(stats.weightedAvgVolatility, 1))}
              {metricTile('Sharpe ratio', stats.sharpe == null ? '—' : stats.sharpe.toFixed(2), 'vs 4% assumed risk-free')}
              {metricTile('Diversification ratio', stats.diversificationRatio == null ? '—' : stats.diversificationRatio.toFixed(2), 'avg vol ÷ portfolio vol')}
              {metricTile('Effective holdings', stats.effectiveHoldings == null ? '—' : stats.effectiveHoldings.toFixed(1), 'concentration-adjusted count')}
              {metricTile('Median outcome', medianEnd == null ? '—' : L.fmtCompactIDR(medianEnd), p10End == null ? '' : 'p10: ' + L.fmtCompactIDR(p10End))}
            </section>
          )}

          <section className="panel glass" aria-label="Simulation settings">
            <h3>Simulation</h3>
            <div className="ctl-row">
              <label htmlFor="st-amount">Starting amount (Rp)</label>
              <input id="st-amount" type="range" min="1000000" max="200000000" step="1000000" value={amount} onChange={(e) => setAmount(+e.target.value)} />
              <output>{L.fmtCompactIDR(amount)}</output>
            </div>
            <div className="ctl-row">
              <label htmlFor="st-years">Horizon (years)</label>
              <input id="st-years" type="range" min="1" max="40" step="1" value={years} onChange={(e) => setYears(+e.target.value)} />
              <output>{years} yrs</output>
            </div>
            {band && <BandChart band={band} formatY={(v) => L.fmtCompactIDR(v)} title={'Simulated portfolio growth from ' + L.fmtIDR(amount) + ' over ' + years + ' years'} />}
          </section>
        </div>
      </div>

      <div className="studio-grid-2">
        <section className="panel glass" aria-label="Allocation breakdown">
          <h3>Allocation</h3>
          <Donut items={donutItems} totalLabel="100%" />
          <div className="legend-list">
            {resolved.slice().sort((a, b) => b.weight - a.weight).map((h) => (
              <div className="legend-row" key={h.slug}>
                <span className="swatch" style={{ background: colorFor(resolved.findIndex((x) => x.slug === h.slug)) }} aria-hidden="true" />
                <span>{h.inst.ticker} — {h.inst.name}</span>
                <span className="pct">{Math.round(h.weight)}%</span>
              </div>
            ))}
          </div>
          <details style={{ marginTop: 12 }}>
            <summary className="small muted">Allocation data table</summary>
            <table className="data-table"><thead><tr><th>Ticker</th><th>Share</th></tr></thead>
              <tbody>{resolved.map((h) => <tr key={h.slug}><td className="mono">{h.inst.ticker}</td><td>{h.weight.toFixed(1)}%</td></tr>)}</tbody>
            </table>
          </details>
        </section>

        <section className="panel glass" aria-label="Risk return scatter">
          <h3>Risk vs Assumed Return</h3>
          <Scatter points={scatterPts} />
        </section>
      </div>

      <section className="panel glass" aria-label="Stress scenarios" style={{ marginTop: 16 }}>
        <h3>Stress Scenarios</h3>
        <p className="muted small" style={{ marginTop: 0 }}>Apply an instant shock per asset group (no trading, taxes, or fees modelled) and see which sleeve drives the pain.</p>
        <div className="chip-row">
          <button type="button" className={'chip' + (!scenarioId ? ' on' : '')} onClick={() => setScenarioId('')}>None</button>
          {D.SCENARIOS.map((s) => (
            <button key={s.id} type="button" className={'chip' + (scenarioId === s.id ? ' on' : '')} onClick={() => setScenarioId(s.id)}>{s.label}</button>
          ))}
        </div>
        {scenario && stress && (
          <div style={{ marginTop: 14 }}>
            <p style={{ margin: '0 0 8px' }}>{scenario.desc}</p>
            <p aria-live="polite">
              <b>Portfolio impact:</b> <span className={stress.impact >= 0 ? 'pos' : 'neg'}>{L.fmtPct(stress.impact, 1)}</span>
              {' '}({L.fmtIDR(amount * stress.impact)} on {L.fmtCompactIDR(amount)})
            </p>
            {stress.contributions.map((c) => {
              const h = resolved.find((x) => x.slug === c.slug);
              return (
                <div className="contrib-row" key={c.slug}>
                  <span>{h ? h.inst.ticker : c.slug} <span className="muted">({Math.round(c.weight * 100)}% × {L.fmtPct(c.shock, 0)})</span></span>
                  <span className={'mono ' + (c.contribution >= 0 ? 'pos' : 'neg')}>{L.fmtPct(c.contribution, 2)}</span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
