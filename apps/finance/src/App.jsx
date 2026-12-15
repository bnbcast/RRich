import '../logic.js';
import '../data.js';
import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { BandChart, LineChart, colorFor } from './charts.jsx';
import { renderInstrumentSvg } from './instrument-art.js';

const Studio = lazy(() => import('./Studio.jsx'));
const L = window.RRichLogic;
const D = window.RRichData;
const CATALOG = D.catalog();
const bySlug = new Map(CATALOG.map((c) => [c.slug, c]));
const COUNTS = {};
CATALOG.forEach((c) => { COUNTS[c.cat] = (COUNTS[c.cat] || 0) + 1; });

const BASE_URL = import.meta.env.BASE_URL || '/';
const BASE_NOSLASH = BASE_URL.replace(/\/$/, '');
function parseRoute() {
  // Legacy hash bridge (Schemarick pattern): #/i/bbca -> /i/bbca via replaceState,
  // so old hash links keep working while canonical URLs are paths.
  if (location.hash && location.hash.startsWith('#/')) {
    try { history.replaceState(null, '', BASE_NOSLASH + location.hash.slice(1)); } catch (e) { /* noop */ }
  }
  let p = location.pathname || '/';
  if (BASE_NOSLASH && (p === BASE_NOSLASH || p.startsWith(BASE_NOSLASH + '/'))) p = p.slice(BASE_NOSLASH.length) || '/';
  const parts = p.split('/').filter(Boolean).map((s) => { try { return decodeURIComponent(s); } catch (e) { return s; } });
  const query = {};
  new URLSearchParams(location.search || '').forEach((v, k) => { query[k] = v; });
  return { parts, query, path: '/' + parts.join('/') };
}
function go(path) {
  const target = path.startsWith('#') ? path : '#' + path;
  if (location.hash === target) { window.scrollTo(0, 0); return; }
  location.hash = target;
}
function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }

const NAV = [
  { path: '/', label: 'Home', icon: '⌂', color: '#4F7CFF' },
  { path: '/explore', label: 'Explore', icon: '⌕', color: '#00C2A8' },
  { path: '/studio', label: 'Portfolio Studio', icon: '◧', color: '#FFB020' },
  { path: '/tools', label: 'Calculators', icon: '%', color: '#64D2FF' },
  { path: '/learn', label: 'Learn', icon: '▦', color: '#B388FF' },
  { path: '/about', label: 'About & Disclaimer', icon: 'i', color: '#7ED491' }
];

function RiskDots({ level }) {
  const names = ['', 'Conservative', 'Low–Moderate', 'Moderate', 'High', 'Very High'];
  return (
    <span className="risk-dots" role="img" aria-label={'Risk ' + level + ' of 5, ' + (names[level] || '')}>
      {[1, 2, 3, 4, 5].map((i) => <span key={i} className={'risk-dot' + (i <= level ? ' f' + level : '')} aria-hidden="true" />)}
      <span className="risk-label">{level}/5 · {names[level]}</span>
    </span>
  );
}

const SHORT_DISCLAIMER = 'Educational only — not financial advice. Investing carries risk, including possible loss of principal. Returns and volatility in this app are illustrative assumptions, not live data or forecasts.';

function InstrumentArt({ inst, hero }) {
  const html = useMemo(() => renderInstrumentSvg(inst, { width: 560, height: hero ? 200 : 140 }), [inst.slug]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className={hero ? 'art-hero' : 'art-thumb'} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />;
}
function subcatOf(c) {
  const slug = c.slug || '';
  let m;
  if ((m = slug.match(/^gov-bond-(\d+)m/))) return 'Gov Bond · ' + (Math.round(+m[1] / 12 * 10) / 10) + 'Y';
  if ((m = slug.match(/^gov-bond-(\d+)y/))) return 'Gov Bond · ' + m[1] + 'Y';
  if ((m = slug.match(/^corp-bond-([a-z]+)-(\d+)y/))) return 'Corp Bond · ' + m[1].toUpperCase().replace('P', '+') + ' · ' + m[2] + 'Y';
  if ((m = slug.match(/^retail-bond-(\d+)y/))) return 'Retail Bond · ' + m[1] + 'Y';
  if ((m = slug.match(/^sukuk-(sr|st)-(\d+)y/))) return 'Sukuk ' + m[1].toUpperCase() + ' · ' + m[2] + 'Y';
  if ((m = slug.match(/^deposit-(\d+)m/))) return 'Deposit · ' + m[1] + 'mo';
  if ((m = slug.match(/^gold-(?:bar|coin)-([\dp]+)g/))) return 'Gold · ' + m[1].replace('p', '.') + 'g';
  if (c.cat === 'Stocks') return c.sector || 'Stocks';
  return c.cat;
}
const EXPLORE_GUIDES = [
  { id: 'starter', label: 'Starter Core', desc: 'Deep-guide stocks & funds', apply: { cat: '', risk: 0, currency: '', coreOnly: true } },
  { id: 'defensive', label: 'Defensive · Risk ≤2', desc: 'Cash-like & staples', apply: { cat: '', risk: 2, currency: '', coreOnly: false } },
  { id: 'bonds', label: 'Bonds & Sukuk', desc: 'Tenor × coupon model grids', apply: { cat: 'Bonds', risk: 0, currency: 'IDR', coreOnly: false } },
  { id: 'usd', label: 'USD Global', desc: 'US/global equity & cash', apply: { cat: '', risk: 0, currency: 'USD', coreOnly: false } },
  { id: 'gold', label: 'Gold Family', desc: 'Bars, coins, funds', apply: { cat: 'Gold, Commodities & Crypto', risk: 0, currency: '', coreOnly: false } },
  { id: 'aggressive', label: 'Aggressive · Risk 5', desc: 'Speculative satellites', apply: { cat: '', risk: 5, currency: '', coreOnly: false } }
];

function Home() {
  const [goal, setGoal] = useState('');
  const flagship = ['bbca', 'voo', 'indonesia-government-bond', 'money-market-fund', 'physical-gold-bar', 'sukuk-retail-sr', 'idx30-etf', 'bitcoin-btc'].map((s) => bySlug.get(s)).filter(Boolean);
  const goals = [
    { id: 'safe', title: 'Keep it safe & liquid', body: 'Emergency money and near-term goals first. Start from Capital Preservation.', preset: 'preservation' },
    { id: 'balanced', title: 'Grow steadily, diversified', body: 'A balanced starter you can understand in one screen. Start from Balanced Core.', preset: 'balanced-core' },
    { id: 'growth', title: 'Long-term growth', body: 'Equity-led compounding with honest volatility. Start from Growth Core.', preset: 'growth-core' }
  ];
  return (
    <div className="view home-view">
      <section className="hero">
        <div className="hero-kicker">Finance encyclopedia · Portfolio simulator</div>
        <h1>Every instrument.<br /><span className="grad">Every risk. Before real money.</span></h1>
        <p className="hero-lead">
          Understand what you own and why, then build a model portfolio and watch return, volatility,
          and stress scenarios update live — safely, with labelled illustrative assumptions.
        </p>
        <div className="hero-cta">
          <a className="btn btn-primary hero-btn-lg" href="#/studio">▶ Open Portfolio Studio</a>
          <a className="btn hero-btn-lg" href="#/explore">Explore {CATALOG.length.toLocaleString()} Instruments</a>
        </div>
        <p className="hero-note">Educational only · No live prices · No buy/sell recommendations</p>
      </section>

      <div className="sec-head"><h2>Start with a goal</h2><span className="sub">Pick one — it only loads an editable example preset, never a recommendation</span></div>
      <div className="goal-picker" role="group" aria-label="Choose a starting goal">
        {goals.map((g) => (
          <button key={g.id} type="button" className={'glass goal-card' + (goal === g.id ? ' on' : '')} onClick={() => setGoal(g.id)} aria-pressed={goal === g.id}>
            <h3>{g.title}</h3><p>{g.body}</p>
          </button>
        ))}
      </div>
      {goal && (
        <p style={{ marginTop: 12 }}>
          <a className="btn btn-primary" href={'#/studio?preset=' + goals.find((g) => g.id === goal).preset}>Load this example in Studio →</a>
          <span className="muted small" style={{ marginLeft: 10 }}>You can change every allocation afterwards.</span>
        </p>
      )}

      <div className="stats-row" role="list" aria-label="Catalog highlights">
        <div className="stat glass" role="listitem"><b>{CATALOG.length.toLocaleString()}</b><span>Catalog Entries</span></div>
        <div className="stat glass" role="listitem"><b>{D.CORE.length}</b><span>Core Deep Articles</span></div>
        <div className="stat glass" role="listitem"><b>{D.PRESETS.length}</b><span>Model Portfolios</span></div>
        <div className="stat glass" role="listitem"><b>{D.LESSONS.length}</b><span>Beginner Lessons</span></div>
      </div>

      <div className="sec-head"><h2>Browse by Asset Family</h2><span className="sub">Organized the way portfolios are actually built</span><a href="#/explore">Open full catalog →</a></div>
      <div className="fam-grid">
        {D.CATEGORIES.map((cat) => {
          const meta = D.CATEGORY_META[cat] || {};
          return (
            <button key={cat} type="button" className="glass fam-card" onClick={() => go('/explore?cat=' + encodeURIComponent(cat))}>
              <div className="fam-top"><span className="fam-ic" style={{ background: meta.color }}>{meta.icon === 'chart' ? '↗' : meta.icon === 'scroll' ? '▤' : meta.icon === 'layers' ? '▦' : meta.icon === 'vault' ? '▣' : meta.icon === 'gem' ? '◆' : '✦'}</span><span className="fam-cnt">{(COUNTS[cat] || 0).toLocaleString()} entries</span></div>
              <h3>{cat}</h3><p>{meta.blurb}</p>
            </button>
          );
        })}
      </div>

      <div className="sec-head"><h2>Flagship Instruments</h2><span className="sub">Deep articles with risk labels and simulator assumptions</span><a href="#/explore">All instruments →</a></div>
      <div className="card-grid">
        {flagship.map((c, i) => (
          <a key={c.slug} className="glass inst-card" href={'#/i/' + c.slug}>
            <InstrumentArt inst={c} />
            <div className="inst-top"><span className="ticker-badge">{c.ticker}</span><RiskDots level={c.risk} /></div>
            <h4>{c.name}</h4><p>{c.summary}</p>
            <span className="small" style={{ color: colorFor(i), fontWeight: 700 }}>{c.cat}</span>
          </a>
        ))}
      </div>

      <div className="sec-head"><h2>Model Portfolios</h2><span className="sub">Load one in Studio, then make it yours</span><a href="#/learn">Learn first →</a></div>
      <div className="card-grid">
        {D.PRESETS.slice(0, 4).map((p) => (
          <a key={p.id} className="glass preset-card" href={'#/studio?preset=' + p.id}>
            <span className="badge">{p.riskLabel}</span>
            <h4>{p.title}</h4><p>{p.desc}</p>
            <span style={{ fontWeight: 700, fontSize: 13 }}>Launch in Studio →</span>
          </a>
        ))}
      </div>

      <div className="disclaimer" style={{ marginTop: 26 }}><b>Before you decide:</b> {SHORT_DISCLAIMER} Past or simulated performance does not predict future results.</div>
    </div>
  );
}

function Explore({ query }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState(query && query.cat ? decodeURIComponent(query.cat) : '');
  const [risk, setRisk] = useState(0);
  const [currency, setCurrency] = useState('');
  const [sort, setSort] = useState('core');
  const [sub, setSub] = useState('');
  const [coreOnly, setCoreOnly] = useState(false);
  const [scrollTop, setScrollTop] = useState(0);
  const vpRef = React.useRef(null);
  const [previewSlug, setPreviewSlug] = useState('bbca');

  useEffect(() => { if (query && query.cat) setCat(decodeURIComponent(query.cat)); }, [query && query.cat]); // eslint-disable-line
  useEffect(() => {
    setScrollTop(0);
    if (vpRef.current) vpRef.current.scrollTop = 0;
  }, [q, cat, risk, currency, sort, sub, coreOnly]);

  const list = useMemo(() => {
    const qn = norm(q.trim());
    let out = CATALOG.filter((c) => {
      if (cat && c.cat !== cat) return false;
      if (risk && c.risk !== risk) return false;
      if (currency && c.currency !== currency) return false;
      if (coreOnly && !c.core) return false;
      if (sub && subcatOf(c) !== sub) return false;
      if (qn && !norm(c.name + ' ' + c.ticker + ' ' + c.sector + ' ' + c.cat + ' ' + (c.specs || []).map((s) => s.join(' ')).join(' ')).includes(qn)) return false;
      return true;
    });
    const by = {
      core: (a, b) => (b.core ? 1 : 0) - (a.core ? 1 : 0) || a.name.localeCompare(b.name),
      az: (a, b) => a.name.localeCompare(b.name),
      riskLow: (a, b) => a.risk - b.risk || a.name.localeCompare(b.name),
      riskHigh: (a, b) => b.risk - a.risk || a.name.localeCompare(b.name),
      volLow: (a, b) => a.vol - b.vol
    };
    out = out.slice().sort(by[sort] || by.core);
    return out;
  }, [q, cat, risk, currency, sort, sub, coreOnly]);

  const subOptions = useMemo(() => {
    const counts = {};
    CATALOG.forEach((c) => { if (!cat || c.cat === cat) { const s = subcatOf(c); counts[s] = (counts[s] || 0) + 1; } });
    return Object.entries(counts).sort((x, y) => y[1] - x[1]).slice(0, 24);
  }, [cat]);
  const clearAll = () => { setQ(''); setCat(''); setRisk(0); setCurrency(''); setSub(''); setCoreOnly(false); setSort('core'); };
  const applyGuide = (g) => { setQ(''); setCat(g.apply.cat); setRisk(g.apply.risk); setCurrency(g.apply.currency); setCoreOnly(g.apply.coreOnly); setSub(''); };
  const ROW_STEP = 76;
  const vStart = Math.max(0, Math.floor(scrollTop / ROW_STEP) - 4);
  const vEnd = Math.min(list.length, vStart + Math.ceil(648 / ROW_STEP) + 10);
  const preview = bySlug.get(previewSlug) || list[0];
  return (
    <div className="view">
      <h1 style={{ margin: '0 0 6px', fontSize: 32, letterSpacing: '-.02em' }}>Instrument Catalog</h1>
      <p className="muted" style={{ marginTop: 0 }}>Browse {CATALOG.length.toLocaleString()} entries by asset family, risk level, or currency. Hover or tap a row for a quick look; click to open the full article.</p>

      <nav className="chip-row" aria-label="Asset families" style={{ margin: '14px 0' }}>
        <button type="button" className={'chip' + (!cat ? ' on' : '')} onClick={() => setCat('')}>All · {CATALOG.length.toLocaleString()}</button>
        {D.CATEGORIES.map((c) => (
          <button key={c} type="button" className={'chip' + (cat === c ? ' on' : '')} onClick={() => setCat(cat === c ? '' : c)}>{c} · {(COUNTS[c] || 0).toLocaleString()}</button>
        ))}
      </nav>

      {!q && !sub && (
        <div className="guide-strip" aria-label="Guided collections">
          {EXPLORE_GUIDES.map((g) => (
            <button key={g.id} type="button" className="chip" onClick={() => applyGuide(g)} title={g.desc}>
              <b>{g.label}</b><span className="muted small">{g.desc}</span>
            </button>
          ))}
        </div>
      )}

      <div className="exp-toolbar">
        <label className="search-field"><span aria-hidden="true">⌕</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by name, ticker, sector… (e.g. BBCA, sukuk, gold)" aria-label="Search instruments" />
          {q && <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => setQ('')} aria-label="Clear search">×</button>}
        </label>
        <select className="sel" value={risk} onChange={(e) => setRisk(+e.target.value)} aria-label="Risk level">
          <option value={0}>Any risk</option>
          {[1, 2, 3, 4, 5].map((r) => <option key={r} value={r}>Risk {r}/5</option>)}
        </select>
        <select className="sel" value={currency} onChange={(e) => setCurrency(e.target.value)} aria-label="Currency">
          <option value="">Any currency</option><option value="IDR">IDR</option><option value="USD">USD</option>
        </select>
        <select className="sel" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort order">
          <option value="core">Deep guides first</option><option value="az">Name A–Z</option>
          <option value="riskLow">Risk: low → high</option><option value="riskHigh">Risk: high → low</option><option value="volLow">Volatility: low → high</option>
        </select>
        <select className="sel" value={sub} onChange={(e) => setSub(e.target.value)} aria-label="Subcategory facet">
          <option value="">All subcategories</option>
          {subOptions.map(([s, n]) => <option key={s} value={s}>{s} ({n.toLocaleString()})</option>)}
        </select>
        <button type="button" className={'chip' + (coreOnly ? ' on' : '')} onClick={() => setCoreOnly(!coreOnly)} aria-pressed={coreOnly}>★ Deep guides ({D.CORE.length})</button>
        <span className="badge">{list.length.toLocaleString()} matching</span>
      </div>

      <div className="exp-layout">
        <div>
          <div className="vp-head">
            <span>{list.length ? `Showing ${vStart + 1}–${vEnd} of ${list.length.toLocaleString()}` : '0 results'}</span>
            <span>Virtualized list · hover for Quick Look · click to open</span>
          </div>
          <div className="vp" ref={vpRef} tabIndex={0} role="listbox" aria-label="Instruments — windowed results" aria-rowcount={list.length}
            onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
            onKeyDown={(e) => {
              const el = vpRef.current; if (!el) return;
              if (e.key === 'ArrowDown') { el.scrollTop += ROW_STEP * 3; e.preventDefault(); }
              else if (e.key === 'ArrowUp') { el.scrollTop = Math.max(0, el.scrollTop - ROW_STEP * 3); e.preventDefault(); }
              else if (e.key === 'PageDown') { el.scrollTop += el.clientHeight; e.preventDefault(); }
              else if (e.key === 'PageUp') { el.scrollTop = Math.max(0, el.scrollTop - el.clientHeight); e.preventDefault(); }
            }}>
            <div className="vp-spacer" style={{ height: list.length * ROW_STEP }}>
              <div className="vp-window" style={{ transform: `translateY(${vStart * ROW_STEP}px)` }}>
                {list.slice(vStart, vEnd).map((c, i) => (
                  <a key={c.slug} href={'#/i/' + c.slug} className={'inst-row' + (preview && preview.slug === c.slug ? ' active' : '')}
                    role="option" aria-selected={preview && preview.slug === c.slug} aria-rowindex={vStart + i + 1}
                    onMouseEnter={() => setPreviewSlug(c.slug)} onFocus={() => setPreviewSlug(c.slug)}>
                    <span className="ticker-badge">{c.ticker}</span>
                    <span className="main"><span className="nm">{c.name}</span><span className="sb">{c.sector} · {c.market} · {c.currency} · {subcatOf(c)}</span></span>
                    <RiskDots level={c.risk} />
                  </a>
                ))}
              </div>
            </div>
          </div>
          {!list.length && (
            <div className="chart-empty" style={{ marginTop: 12 }}><b>No instruments match those filters.</b><p>Try a broader search or clear the filters.</p>
              <button type="button" className="btn btn-sm btn-primary" onClick={clearAll}>Reset all filters</button></div>
          )}
        </div>

        {preview && (
          <aside className="glass quicklook" aria-label="Quick look">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="ticker-badge">{preview.ticker}</span>
              {preview.isModelVariant && <span className="badge badge-model">Model variant</span>}
            </div>
            <h3>{preview.name}</h3>
            <InstrumentArt inst={preview} hero />
            <p><RiskDots level={preview.risk} /> <span className="small muted">{preview.classKey}</span></p>
            <p>{preview.summary}</p>
            <dl style={{ margin: 0 }}>
              {(preview.specs || []).slice(0, 4).map((s, i) => (
                <div className="spec-mini" key={i}><dt>{s[0]}</dt><dd>{s[1]}</dd></div>
              ))}
              <div className="spec-mini"><dt>Assumed return*</dt><dd>{L.fmtPctAbs(preview.expReturn, 1)} / yr</dd></div>
              <div className="spec-mini"><dt>Assumed volatility*</dt><dd>{L.fmtPctAbs(preview.vol, 1)} / yr</dd></div>
            </dl>
            <p className="small muted">* {D.ASSUMPTIONS_NOTE}</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <a className="btn btn-primary btn-sm" href={'#/i/' + preview.slug}>Open article</a>
              <a className="btn btn-sm" href={'#/studio?add=' + preview.slug}>Add to Studio</a>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

const HATNOTES = {
  'money-market-fund': 'Not a bank deposit: money-market fund units are not LPS-guaranteed. For insured deposits, see Term Deposit.',
  'sukuk-retail-sr': 'Tradable fixed-rate sukuk. For the non-tradable floating-with-floor variant, see ST.',
  'sukuk-retail-st': 'Non-tradable floating-with-floor sukuk. For the tradable fixed variant, see SR.',
  'voo': 'Broad US equity. For a growth/tech tilt, see QQQ; for ex-US, see VXUS.',
  'qqq': 'Growth-tilted Nasdaq-100 exposure — not the broad US market. See VOO for S&P 500.',
  'bitcoin-btc': 'Spot exposure with self-custody risk. This is speculation, not a savings product.',
  'physical-gold-bar': 'Physical bars carry premiums and buyback spreads. For paper gold exposure, see the Gold Fund.',
  'term-deposit': 'Coverage is conditional on LPS criteria (including recorded-rate limits) — verify current terms before relying on it.'
};
const ARTICLE_SECTIONS = [['overview', 'Overview'], ['chart', 'Growth chart'], ['minisim', 'Mini simulator'], ['risks', 'Risks & strengths'], ['suitability', 'Suitability'], ['sources', 'Official sources'], ['fees', 'Fees & tax']];

function Article({ slug, onToast }) {
  const c = bySlug.get(slug);
  const band = useMemo(() => c ? L.monteCarloBand({ expectedReturn: c.expReturn, volatility: c.vol, years: 20, paths: 120, seed: L.hashSeed(c.slug), initial: 100 }) : null, [slug]); // eslint-disable-line
  const [activeSection, setActiveSection] = useState('overview');
  const [mAmount, setMAmount] = useState(10000000);
  const [mYears, setMYears] = useState(20);
  const [mReturn, setMReturn] = useState(() => c ? +(c.expReturn * 100).toFixed(1) : 7);
  const [mInfl, setMInfl] = useState(3);
  useEffect(() => {
    if (!c) return undefined;
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) setActiveSection(en.target.id); });
    }, { rootMargin: '-35% 0px -55% 0px' });
    ARTICLE_SECTIONS.forEach(([id]) => { const el = document.getElementById('art-' + id); if (el) obs.observe(el); });
    return () => obs.disconnect();
  }, [slug]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!c) {
    return (
      <div className="view"><div className="chart-empty"><h2>Instrument not found</h2><p>“{slug}” is not in the catalog.</p><a className="btn btn-primary" href="#/explore">Back to Explore</a></div></div>
    );
  }
  const similar = CATALOG.filter((x) => x.cat === c.cat && x.slug !== c.slug && x.core).slice(0, 4);
  return (
    <div className="view">
      <nav className="crumbs" aria-label="Breadcrumb"><a href="#/explore">Explore</a> › {c.cat} › <span>{c.ticker}</span></nav>
      <div className="article-layout">
        <article className="article-body" id="art-overview">
          <InstrumentArt inst={c} hero />
          {HATNOTES[c.slug] && <p className="small muted" style={{ fontStyle: 'italic', margin: '10px 0 0' }}>{HATNOTES[c.slug]}</p>}
          {c.generated && c.familySlug && bySlug.get(c.familySlug) && (
            <p className="small muted" style={{ margin: '8px 0 0' }}>Model variant of <a href={'#/i/' + c.familySlug}>{bySlug.get(c.familySlug).name}</a> — parametric terms differ; the family article explains the instrument type.</p>
          )}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 12 }}>
            <span className="ticker-badge">{c.ticker}</span>
            <RiskDots level={c.risk} />
            {c.isModelVariant && <span className="badge badge-model">Model variant</span>}
            {c.core && <span className="badge">Core article</span>}
          </div>
          <h1 className="article-title">{c.name}</h1>
          <p className="small muted">{SHORT_DISCLAIMER}</p>
          <p className="article-lead">{c.summary}</p>
          {c.lead && <p style={{ lineHeight: 1.7, color: 'var(--text-2)', fontSize: 15.5 }}>{c.lead}</p>}

          <div className="kpi-row">
            <div className="kpi glass"><div className="k">Risk level</div><div className="v">{c.risk}/5</div></div>
            <div className="kpi glass"><div className="k">Assumed return*</div><div className="v">{L.fmtPctAbs(c.expReturn, 1)}</div><div className="small muted">per year, illustrative</div></div>
            <div className="kpi glass"><div className="k">Assumed volatility*</div><div className="v">{L.fmtPctAbs(c.vol, 1)}</div><div className="small muted">per year, illustrative</div></div>
            <div className="kpi glass"><div className="k">Horizon</div><div className="v" style={{ fontSize: 16, paddingTop: 6 }}>{c.horizon}</div></div>
          </div>

          <h2 id="art-chart">Illustrative growth of 100</h2>
          <p>Simulated median path (seeded Monte Carlo) if Rp100 followed this archetype&rsquo;s assumptions for 20 years. This is <b>not</b> a price history and not a forecast.</p>
          {band && <BandChart band={band} formatY={(v) => 'Rp' + Math.round(v)} title={c.name + ' illustrative growth of 100'} />}
          <p className="small muted">* {D.ASSUMPTIONS_NOTE} Fees and taxes are not deducted in this chart.</p>

          <div id="art-minisim">
            <h2>Try it: mini simulator</h2>
            <p>Same engine as Portfolio Studio, on one instrument. Drag the sliders — return and inflation are <b>your assumptions to vary</b>, starting from this article&rsquo;s illustrative defaults.</p>
            <SliderField label="Amount (Rp)" value={mAmount} min={1000000} max={200000000} step={1000000} onChange={setMAmount} format={(v) => L.fmtCompactIDR(v)} />
            <SliderField label="Assumed return (%/yr)" value={mReturn} min={0} max={15} step={0.1} onChange={setMReturn} format={(v) => v.toFixed(1) + '%'} />
            <SliderField label="Inflation (%/yr)" value={mInfl} min={0} max={12} step={0.1} onChange={setMInfl} format={(v) => v.toFixed(1) + '%'} />
            <SliderField label="Years" value={mYears} min={1} max={40} step={1} onChange={setMYears} format={(v) => v + ' yrs'} />
            {(() => {
              const r = L.compoundInterest({ principal: mAmount, annualRate: mReturn / 100, compoundsPerYear: 12, years: mYears, contributionPerPeriod: 0 });
              const real = r ? L.inflationAdjusted(r.futureValue, mInfl / 100, mYears) : null;
              if (!r) return null;
              return (
                <>
                  <div className="sim-readout" aria-live="polite">
                    Rp{mAmount.toLocaleString('id-ID')} → <b>{L.fmtCompactIDR(r.futureValue)}</b> nominal · <b>{real ? L.fmtCompactIDR(real.realValue) : '—'}</b> in today&rsquo;s money · growth {L.fmtPct(L.roi(mAmount, r.futureValue), 0)}
                  </div>
                  <LineChart series={[
                    { label: 'Nominal value', data: r.schedule.map((s) => s.value), color: '#00C2A8' },
                    { label: 'Contributed (flat)', data: r.schedule.map((s) => s.contributions), color: '#FFB020', dash: '6 4' }
                  ]} formatY={(v) => L.fmtCompactIDR(v)} />
                </>
              );
            })()}
          </div>

          <h2 id="art-risks">How to think about it</h2>
          <p>{c.rationale}</p>
          {c.how && (<><h3 style={{ fontSize: 16, margin: '18px 0 8px' }}>How it works / what to check</h3><p>{c.how}</p></>)}
          {c.deep && (<><h3 style={{ fontSize: 16, margin: '18px 0 8px' }}>Deep dive</h3><p>{c.deep}</p></>)}
          <div className="two-col">
            <div className="mini-card glass"><h3>Potential strengths</h3><ul>{(c.pros || []).map((x, i) => <li key={i}>{x}</li>)}{!(c.pros || []).length && <li>See the rationale above.</li>}</ul></div>
            <div className="mini-card glass"><h3>Key risks</h3><ul>{(c.keyRisks || []).map((x, i) => <li key={i}>{x}</li>)}{!(c.keyRisks || []).length && <li>General market risk applies.</li>}</ul></div>
          </div>

          <h2 id="art-suitability">Who this may suit — and who it may not</h2>
          <p>{c.suitableFor}</p>
          <div className="disclaimer" id="art-fees"><b>Fees:</b> {c.feeNote}<br /><b>Tax:</b> {c.taxNote} Verify current treatment, rates, and eligibility with official sources (issuer prospectus, OJK/IDX, tax authority) before acting.</div>

          <div id="art-sources">
            <h2>Official sources</h2>
            {(c.sources || []).length ? (c.sources || []).map((s, i) => {
              let host = '';
              try { host = new URL(s.url).host; } catch (e) { host = ''; }
              return (
                <div className="mini-card glass" key={i} style={{ marginBottom: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                    <b>{s.label}</b><span className="badge">{s.kind}</span>
                  </div>
                  <p className="small muted" style={{ margin: '6px 0 8px' }}>
                    {host} · {s.status === 'blocked' ? 'Official site — automated checks are blocked (403); open in your browser. ' : 'Fetched successfully. '}Recorded {s.verified}.
                  </p>
                  <a href={s.url} target="_blank" rel="noopener noreferrer">Open official source ↗</a>
                </div>
              );
            }) : (
              <div className="disclaimer">No verified official link recorded yet for this instrument. Check the issuer or regulator directly — RRich never guesses URLs. (Run <span className="mono">npm run verify:sources</span> after curating links.)</div>
            )}
            <p className="small muted">Links go to the official publisher only; documents are linked, not republished. Always read the current prospectus/factsheet before acting.</p>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
            <a className="btn btn-primary" href={'#/studio?add=' + c.slug}>Add to Portfolio Studio</a>
            <button type="button" className="btn" onClick={() => {
              const text = [c.ticker + ' — ' + c.name, 'Category: ' + c.cat, 'Risk: ' + c.risk + '/5', ...(c.specs || []).map((s) => s[0] + ': ' + s[1]), 'Assumed return (illustrative): ' + L.fmtPctAbs(c.expReturn, 1) + '/yr', 'Assumed volatility (illustrative): ' + L.fmtPctAbs(c.vol, 1) + '/yr'].join('\n');
              if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => onToast && onToast('Specs copied')).catch(() => onToast && onToast(text));
              else onToast && onToast(text);
            }}>⧉ Copy specs</button>
            <a className="btn" href="#/explore">← Back to Explore</a>
          </div>

          {similar.length > 0 && (
            <>
              <h2>Related core instruments</h2>
              <div className="card-grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))' }}>
                {similar.map((s) => (
                  <a key={s.slug} className="glass inst-card" href={'#/i/' + s.slug}>
                    <div className="inst-top"><span className="ticker-badge">{s.ticker}</span><RiskDots level={s.risk} /></div>
                    <h4>{s.name}</h4><p>{s.summary}</p>
                  </a>
                ))}
              </div>
            </>
          )}
        </article>

        <div className="side-stack">
          <nav className="glass toc" aria-label="Article contents">
            <h3>On this page</h3>
            {ARTICLE_SECTIONS.map(([id, label]) => (
              <button key={id} type="button" className={'toc-btn' + (activeSection === id ? ' on' : '')} aria-current={activeSection === id ? 'true' : undefined}
                onClick={() => { setActiveSection(id); const el = document.getElementById('art-' + id); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); }}>
                {label}
              </button>
            ))}
          </nav>
        <aside className="glass infobox" aria-label="Instrument fact box">
          <h3>Fact box</h3>
          <dl style={{ margin: 0 }}>
            <div className="spec-mini"><dt>Ticker</dt><dd className="mono">{c.ticker}</dd></div>
            <div className="spec-mini"><dt>Category</dt><dd>{c.cat}</dd></div>
            <div className="spec-mini"><dt>Asset class</dt><dd>{c.classKey}</dd></div>
            <div className="spec-mini"><dt>Market</dt><dd>{c.market}</dd></div>
            <div className="spec-mini"><dt>Currency</dt><dd>{c.currency}</dd></div>
            <div className="spec-mini"><dt>Sector</dt><dd>{c.sector}</dd></div>
            <div className="spec-mini"><dt>Risk</dt><dd><RiskDots level={c.risk} /></dd></div>
            {(c.specs || []).map((s, i) => <div className="spec-mini" key={i}><dt>{s[0]}</dt><dd>{s[1]}</dd></div>)}
            <div className="spec-mini"><dt>Data policy</dt><dd>Illustrative snapshot — no live price</dd></div>
          </dl>
          <p className="small muted" style={{ marginBottom: 0 }}>Official documents (prospectus, factsheet, annual report) are the source of truth. RRich links to issuers/regulators rather than republishing documents.</p>
        </aside>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Tools ---------------- */
function SliderField({ label, value, min, max, step, onChange, format }) {
  const id = 'ctl-' + label.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
  return (
    <div className="ctl-row">
      <label htmlFor={id}>{label}</label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} aria-valuetext={format ? format(value) : String(value)} />
      <output>{format ? format(value) : value}</output>
    </div>
  );
}
function MetricTiles({ items }) {
  return (
    <div className="calc-metrics" aria-live="polite">
      {items.map((m) => (
        <div className="metric glass" key={m.label}><div className="k">{m.label}</div><div className={'v ' + (m.cls || '')}>{m.value}</div>{m.sub ? <div className="s">{m.sub}</div> : null}</div>
      ))}
    </div>
  );
}
const fmtM = (v) => L.fmtCompactIDR(v);

function CalcCompound() {
  const [principal, setPrincipal] = useState(10000000);
  const [rate, setRate] = useState(7);
  const [years, setYears] = useState(20);
  const [monthly, setMonthly] = useState(1000000);
  const [infl, setInfl] = useState(3);
  const res = L.compoundInterest({ principal, annualRate: rate / 100, compoundsPerYear: 12, years, contributionPerPeriod: monthly });
  const real = res ? L.inflationAdjusted(res.futureValue, infl / 100, years) : null;
  return (
    <div>
      <p className="muted">FV = P(1+r/n)<sup>nt</sup> + monthly contributions compounded monthly, end-of-period. {SHORT_DISCLAIMER}</p>
      <SliderField label="Starting amount (Rp)" value={principal} min={0} max={200000000} step={1000000} onChange={setPrincipal} format={fmtM} />
      <SliderField label="Annual return (%)" value={rate} min={0} max={15} step={0.1} onChange={setRate} format={(v) => v.toFixed(1) + '%'} />
      <SliderField label="Monthly contribution (Rp)" value={monthly} min={0} max={10000000} step={100000} onChange={setMonthly} format={fmtM} />
      <SliderField label="Years" value={years} min={1} max={40} step={1} onChange={setYears} format={(v) => v + ' yrs'} />
      <SliderField label="Inflation assumption (%)" value={infl} min={0} max={12} step={0.1} onChange={setInfl} format={(v) => v.toFixed(1) + '%'} />
      {res && <MetricTiles items={[
        { label: 'Future value', value: fmtM(res.futureValue), sub: L.fmtIDR(res.futureValue) },
        { label: 'In today’s money', value: real ? fmtM(real.realValue) : '—', sub: 'after inflation assumption' },
        { label: 'Total contributed', value: fmtM(res.totalContributions) },
        { label: 'Growth', value: fmtM(res.interestEarned), cls: 'pos' }
      ]} />}
      {res && <LineChart series={[
        { label: 'Value', data: res.schedule.map((s) => s.value), color: '#00C2A8' },
        { label: 'Contributed', data: res.schedule.map((s) => s.contributions), color: '#FFB020', dash: '6 4' }
      ]} formatY={fmtM} />}
    </div>
  );
}
function CalcKPR() {
  const [price, setPrice] = useState(500000000);
  const [dpPct, setDpPct] = useState(20);
  const [rate, setRate] = useState(9);
  const [years, setYears] = useState(20);
  const principal = price * (1 - dpPct / 100);
  const amort = L.amortize(principal, rate / 100, years * 12);
  const yearly = [];
  if (amort) {
    yearly.push(principal);
    amort.schedule.forEach((s) => { if (s.month % 12 === 0) yearly.push(s.balance); });
  }
  return (
    <div>
      <p className="muted">Fixed-annuity estimate. Excludes insurance, bank fees, and notary costs. Most KPR offers fix the rate only for an initial period, then float — treat the later years as an estimate, and stress-test +2pp:</p>
      <SliderField label="Property price (Rp)" value={price} min={100000000} max={5000000000} step={25000000} onChange={setPrice} format={fmtM} />
      <SliderField label="Down payment (%)" value={dpPct} min={0} max={80} step={1} onChange={setDpPct} format={(v) => v + '%'} />
      <SliderField label="Interest rate (%/yr)" value={rate} min={1} max={18} step={0.05} onChange={setRate} format={(v) => v.toFixed(2) + '%'} />
      <SliderField label="Tenor (years)" value={years} min={1} max={30} step={1} onChange={setYears} format={(v) => v + ' yrs'} />
      <span className="badge">Loan principal: {fmtM(principal)}</span>
      {amort && <MetricTiles items={[
        { label: 'Monthly payment', value: fmtM(amort.payment), sub: L.fmtIDR(amort.payment) + ' / month' },
        { label: 'Total interest', value: fmtM(amort.totalInterest), cls: 'neg' },
        { label: 'Total paid', value: fmtM(amort.totalPaid) },
        { label: 'At +2pp rate', value: fmtM(L.loanPayment(principal, (rate + 2) / 100, years * 12)), sub: 'stress payment / month' }
      ]} />}
      {amort && <LineChart series={[{ label: 'Remaining balance', data: yearly, color: '#4F7CFF' }]} formatY={fmtM} />}
      <p className="small muted">Verify the fixed/floating schedule, penalties, and fees in the bank&rsquo;s official offer before signing anything.</p>
    </div>
  );
}
const DCA_ARCHETYPES = [
  { id: 'global-equity', label: 'Global Equity (illustrative)', annualReturn: 0.095, annualVol: 0.18 },
  { id: 'id-equity', label: 'Indonesia Equity (illustrative)', annualReturn: 0.10, annualVol: 0.20 },
  { id: 'bonds', label: 'Bonds (illustrative)', annualReturn: 0.06, annualVol: 0.04 },
  { id: 'balanced', label: 'Balanced (illustrative)', annualReturn: 0.085, annualVol: 0.12 },
  { id: 'gold', label: 'Gold (illustrative)', annualReturn: 0.07, annualVol: 0.15 }
];
function CalcDCA() {
  const [archId, setArchId] = useState('global-equity');
  const [monthly, setMonthly] = useState(1000000);
  const [months, setMonths] = useState(120);
  const arch = DCA_ARCHETYPES.find((a) => a.id === archId);
  const res = L.dcaSimulate({ monthly, months, annualReturn: arch.annualReturn, annualVol: arch.annualVol, seed: 42 });
  return (
    <div>
      <p className="muted">Seeded hypothetical simulation (index starts at 100) — <b>not real prices or history</b>. Same seed always reproduces the same path, which makes the mechanics easy to study.</p>
      <div className="ctl-row"><label htmlFor="dca-arch">Archetype assumption</label>
        <select id="dca-arch" className="sel" value={archId} onChange={(e) => setArchId(e.target.value)}>
          {DCA_ARCHETYPES.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
        </select><output>{L.fmtPctAbs(arch.annualReturn, 1)} · vol {L.fmtPctAbs(arch.annualVol, 0)}</output></div>
      <SliderField label="Monthly contribution (Rp)" value={monthly} min={100000} max={20000000} step={100000} onChange={setMonthly} format={fmtM} />
      <SliderField label="Duration (months)" value={months} min={6} max={360} step={6} onChange={setMonths} format={(v) => v + ' mo'} />
      {res && <MetricTiles items={[
        { label: 'Final value', value: fmtM(res.finalValue), cls: 'pos' },
        { label: 'Total invested', value: fmtM(res.totalInvested) },
        { label: 'Gain', value: L.fmtPct(res.gainPct, 1), sub: fmtM(res.gain) },
        { label: 'Avg cost / unit', value: res.avgCost ? res.avgCost.toFixed(2) : '—', sub: 'index units: ' + res.shares.toFixed(4) }
      ]} />}
      {res && <LineChart series={[
        { label: 'Portfolio value', data: res.values, color: '#00C2A8' },
        { label: 'Invested', data: res.investedSeries, color: '#FFB020', dash: '6 4' }
      ]} formatY={fmtM} />}
    </div>
  );
}
function CalcRetirement() {
  const [age, setAge] = useState(30);
  const [retireAge, setRetireAge] = useState(65);
  const [monthly, setMonthly] = useState(2000000);
  const [rate, setRate] = useState(7);
  const [infl, setInfl] = useState(3);
  const res = L.retirementProjection({ age, retireAge: Math.max(retireAge, age + 1), monthlySaving: monthly, annualReturn: rate / 100, inflation: infl / 100 });
  return (
    <div>
      <p className="muted">Contributions are fixed in nominal terms (not inflation-indexed), paid monthly. Small return changes have outsized long-term effects — always look at the range, not one number.</p>
      <SliderField label="Current age" value={age} min={18} max={70} step={1} onChange={setAge} format={(v) => v + ' yrs'} />
      <SliderField label="Retirement age" value={retireAge} min={40} max={80} step={1} onChange={setRetireAge} format={(v) => v + ' yrs'} />
      <SliderField label="Monthly saving (Rp)" value={monthly} min={0} max={50000000} step={250000} onChange={setMonthly} format={fmtM} />
      <SliderField label="Assumed return (%/yr)" value={rate} min={0} max={12} step={0.25} onChange={setRate} format={(v) => v.toFixed(2) + '%'} />
      <SliderField label="Inflation (%/yr)" value={infl} min={0} max={10} step={0.25} onChange={setInfl} format={(v) => v.toFixed(2) + '%'} />
      {res && <MetricTiles items={[
        { label: 'Nominal at retirement', value: fmtM(res.nominalValue), sub: L.fmtIDR(res.nominalValue) },
        { label: 'In today’s money', value: fmtM(res.realValue), sub: 'purchasing-power terms' },
        { label: 'Total contributions', value: fmtM(res.totalContributions) },
        { label: 'Growth portion', value: fmtM(res.growth), cls: 'pos' }
      ]} />}
      <p className="small muted">Hypothetical projection, not a forecast or guarantee. Taxes, fees, and changing contributions are not modelled.</p>
    </div>
  );
}
function CalcEmergency() {
  const [expense, setExpense] = useState(8000000);
  const [months, setMonths] = useState(6);
  const [saved, setSaved] = useState(2000000);
  const [monthlySaving, setMonthlySaving] = useState(1000000);
  const [monthsToTarget, setMonthsToTarget] = useState(12);
  const res = L.emergencyFund({ monthlyExpense: expense, months, saved, monthlySaving, monthsToTarget });
  return (
    <div>
      <p className="muted">Base this on <b>essential</b> monthly expenses (housing, food, transport, insurance, minimum payments) — not salary. 3 months suits dual-income stability; 6 is the common default; 12 for single-income or freelance households. Keep this fund liquid and separate — do not invest it.</p>
      <SliderField label="Essential expenses / month (Rp)" value={expense} min={1000000} max={100000000} step={500000} onChange={setExpense} format={fmtM} />
      <SliderField label="Months of cover" value={months} min={1} max={12} step={1} onChange={setMonths} format={(v) => v + ' months'} />
      <SliderField label="Already saved (Rp)" value={saved} min={0} max={500000000} step={500000} onChange={setSaved} format={fmtM} />
      <SliderField label="Monthly saving (Rp)" value={monthlySaving} min={0} max={20000000} step={100000} onChange={setMonthlySaving} format={fmtM} />
      <SliderField label="Target horizon (months)" value={monthsToTarget} min={1} max={60} step={1} onChange={setMonthsToTarget} format={(v) => v + ' mo'} />
      {res && (
        <>
          <MetricTiles items={[
            { label: 'Target fund', value: fmtM(res.target) },
            { label: 'Still needed', value: fmtM(res.gap), cls: res.gap > 0 ? 'neg' : 'pos' },
            { label: 'Months at current saving', value: res.monthsNeeded == null ? (res.fullyFunded ? 'Done ✓' : '—') : res.monthsNeeded + ' mo' },
            { label: 'Needed / month for horizon', value: res.requiredMonthlyMonths ? fmtM(res.requiredMonthlyMonths) : '—' }
          ]} />
          <div className="progress-track" role="progressbar" aria-valuenow={Math.round(res.fundedPct * 100)} aria-valuemin="0" aria-valuemax="100" aria-label="Emergency fund progress">
            <div className="progress-fill" style={{ width: (res.fundedPct * 100).toFixed(1) + '%' }} />
          </div>
          <p className="small muted">{Math.round(res.fundedPct * 100)}% funded{res.fullyFunded ? ' — fund complete. Keep it liquid; do not invest this bucket.' : ''}</p>
        </>
      )}
    </div>
  );
}
function CalcReturns() {
  const [start, setStart] = useState(100000000);
  const [end, setEnd] = useState(200000000);
  const [years, setYears] = useState(10);
  const [cf0, setCf0] = useState(-100);
  const [cf1, setCf1] = useState(60);
  const [cf2, setCf2] = useState(60);
  const c = L.cagr(start, end, years);
  const cfs = [cf0, cf1, cf2];
  const npvVal = L.npv(0.10, cfs);
  const irrVal = L.irr(cfs);
  const num = (label, val, set) => (
    <label style={{ display: 'inline-flex', flexDirection: 'column', gap: 4, marginRight: 12 }}>
      <span className="small muted">{label} (Rp jt)</span>
      <input className="txt-in mono" type="number" step="any" value={val} onChange={(e) => set(parseFloat(e.target.value) || 0)} aria-label={label} />
    </label>
  );
  return (
    <div>
      <p className="muted">CAGR smooths a start→end journey into one annual rate. NPV discounts cash flows at 10%; IRR is the rate that makes NPV zero (bisection). Cash flows below are in Rp millions.</p>
      <SliderField label="Start value (Rp)" value={start} min={10000000} max={1000000000} step={5000000} onChange={setStart} format={fmtM} />
      <SliderField label="End value (Rp)" value={end} min={0} max={5000000000} step={5000000} onChange={setEnd} format={fmtM} />
      <SliderField label="Years" value={years} min={1} max={30} step={1} onChange={setYears} format={(v) => v + ' yrs'} />
      <MetricTiles items={[{ label: 'CAGR', value: c == null ? '—' : L.fmtPctAbs(c, 2), sub: 'annualized growth' }, { label: 'Total ROI', value: L.roi(start, end) == null ? '—' : L.fmtPct(L.roi(start, end), 1) }]} />
      <h3 style={{ fontSize: 15 }}>NPV &amp; IRR — 3 cash flows</h3>
      <div>{num('Year 0', cf0, setCf0)}{num('Year 1', cf1, setCf1)}{num('Year 2', cf2, setCf2)}</div>
      <MetricTiles items={[
        { label: 'NPV @ 10%', value: npvVal == null ? '—' : 'Rp' + npvVal.toFixed(2) + ' jt', cls: npvVal >= 0 ? 'pos' : 'neg' },
        { label: 'IRR', value: irrVal == null ? '— (no sign change)' : L.fmtPctAbs(irrVal, 2) }
      ]} />
    </div>
  );
}

const TOOLS = [
  { id: 'compound', label: 'Compound Growth', Comp: CalcCompound },
  { id: 'kpr', label: 'KPR / Mortgage', Comp: CalcKPR },
  { id: 'dca', label: 'DCA Simulator', Comp: CalcDCA },
  { id: 'retirement', label: 'Retirement', Comp: CalcRetirement },
  { id: 'emergency', label: 'Emergency Fund', Comp: CalcEmergency },
  { id: 'returns', label: 'CAGR · NPV · IRR', Comp: CalcReturns }
];
function Tools({ query }) {
  const wanted = query && TOOLS.some((t) => t.id === query.t) ? query.t : 'compound';
  const [tab, setTab] = useState(wanted);
  useEffect(() => { setTab(wanted); }, [wanted]);
  const Active = (TOOLS.find((t) => t.id === tab) || TOOLS[0]).Comp;
  return (
    <div className="view">
      <h1 style={{ margin: '0 0 6px', fontSize: 32, letterSpacing: '-.02em' }}>Calculators</h1>
      <p className="muted" style={{ marginTop: 0 }}>{SHORT_DISCLAIMER}</p>
      <div className="chip-row" role="tablist" aria-label="Calculator tools" style={{ margin: '14px 0' }}>
        {TOOLS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={'chip' + (tab === t.id ? ' on' : '')} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>
      <section className="glass calc-card"><Active /></section>
      <div className="disclaimer" style={{ marginTop: 14 }}>Assumptions are editable and hypothetical. Results exclude taxes and most fees unless stated. Verify rates, fees, and terms with official sources before making decisions.</div>
    </div>
  );
}

function makeQuiz(seed) {
  const rng = L.mulberry32(seed);
  const qs = [];
  function build(q, values, fmt, explain) {
    const seen = new Set();
    const opts = [];
    values.forEach((v, i) => {
      let t = fmt(v), guard = 0;
      while (seen.has(t) && guard < 8) { v = v * 1.03 + 0.001; t = fmt(v); guard++; }
      seen.add(t);
      opts.push({ t, ok: i === 0 });
    });
    for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const tmp = opts[i]; opts[i] = opts[j]; opts[j] = tmp; }
    qs.push({ q, options: opts, explain });
  }
  { // CAGR
    const S = 50 + Math.floor(rng() * 150), yrs = 4 + Math.floor(rng() * 9), mult = 1.5 + rng(), E = S * mult;
    const ans = L.cagr(S, E, yrs);
    build(`An investment grows from Rp${S} million to Rp${Math.round(E)} million in ${yrs} years. Its CAGR is closest to:`,
      [ans, ans * 0.55, ans * 1.6, ans + 0.04], (v) => L.fmtPctAbs(v, 1),
      `CAGR = (end/start)^(1/years) − 1 = (${Math.round(E)}/${S})^(1/${yrs}) − 1 = ${L.fmtPctAbs(ans, 1)} per year. It smooths the whole journey into one annual rate.`);
  }
  { // loan payment
    const P = (100 + Math.floor(rng() * 400)) * 1000000;
    const rate = +(5 + rng() * 7).toFixed(1);
    const yrs = [10, 15, 20, 25, 30][Math.floor(rng() * 5)];
    const pay = L.loanPayment(P, rate / 100, yrs * 12);
    build(`A loan of ${L.fmtIDR(P)} at ${rate.toFixed(1)}%/year over ${yrs} years has a monthly payment closest to:`,
      [pay, pay * 0.75, pay * 1.3, pay * 0.9], (v) => L.fmtIDR(v) + '/mo',
      `Annuity payment = P·r(1+r)^n/((1+r)^n−1) with r = ${rate.toFixed(1)}%/12 and n = ${yrs * 12} gives ${L.fmtIDR(pay)}/month.`);
  }
  { // inflation future cost
    const amt = 100000000, infl = +(3 + rng() * 5).toFixed(1), yrs = 5 + Math.floor(rng() * 11);
    const fut = L.futureCost(amt, infl / 100, yrs);
    build(`At ${infl.toFixed(1)}% inflation, something costing ${L.fmtIDR(amt)} today will cost about how much in ${yrs} years?`,
      [fut, fut * 0.82, fut * 1.22, amt], (v) => L.fmtCompactIDR(v),
      `Future cost = today × (1+inflation)^years = ${L.fmtIDR(fut)} after ${yrs} years at ${infl.toFixed(1)}%.`);
  }
  { // real return
    const nom = +(7 + rng() * 5).toFixed(1), infl = +(2 + rng() * 4).toFixed(1);
    const real = L.realRate(nom / 100, infl / 100);
    build(`Nominal return ${nom.toFixed(1)}% with inflation ${infl.toFixed(1)}% gives a real return closest to:`,
      [real, real - 0.02, real * 1.4, (nom - infl) / 100], (v) => L.fmtPctAbs(v, 1),
      `Fisher: real = (1+nominal)/(1+inflation) − 1 = ${L.fmtPctAbs(real, 2)} — close to, but not exactly, nominal minus inflation (${(nom - infl).toFixed(1)}%).`);
  }
  { // emergency fund
    const exp = (5 + Math.floor(rng() * 10)) * 1000000;
    const months = [3, 6, 12][Math.floor(rng() * 3)];
    const target = exp * months;
    build(`Essential monthly expenses are ${L.fmtIDR(exp)}. A ${months}-month emergency fund target is:`,
      [target, exp * Math.max(1, months - 2), exp * (months + 3), exp * 1], (v) => L.fmtIDR(v),
      `Target = expenses × months = ${months} × ${L.fmtIDR(exp)} = ${L.fmtIDR(target)}. Base it on essentials, not salary.`);
  }
  const concepts = ['risk-return', 'defensive', 'inflasi', 'inflasi', 'dana-darurat'];
  qs.forEach((q, i) => { q.concept = concepts[i] || 'risk-return'; });
  return qs;
}
function Quiz({ initialSeed, onMastered, onToast }) {
  const [seed, setSeed] = useState(() => (initialSeed != null && isFinite(initialSeed) ? Math.floor(initialSeed) : 42));
  const [picked, setPicked] = useState({});
  const [best, setBest] = useState(null);
  const [mastered, setMastered] = useState([]);
  const recordedRef = React.useRef(false);
  const qs = useMemo(() => makeQuiz(seed), [seed]);
  const answered = Object.keys(picked).length;
  const score = qs.reduce((s, q, i) => s + (picked[i] != null && q.options[picked[i]].ok ? 1 : 0), 0);
  useEffect(() => {
    recordedRef.current = false;
    setMastered([]);
    try {
      const raw = localStorage.getItem('rrich:learn:v1');
      const data = raw ? JSON.parse(raw) : {};
      const b = data.quizBestBySeed ? data.quizBestBySeed[String(seed)] : null;
      setBest(b == null ? null : b);
    } catch (e) { setBest(null); }
  }, [seed]);
  useEffect(() => {
    if (answered !== qs.length || recordedRef.current) return;
    recordedRef.current = true;
    const correctConcepts = [];
    qs.forEach((q, i) => { if (picked[i] != null && q.options[picked[i]].ok && !correctConcepts.includes(q.concept)) correctConcepts.push(q.concept); });
    try {
      const raw = localStorage.getItem('rrich:learn:v1');
      const data = raw ? JSON.parse(raw) : {};
      const doneObj = data.done || {};
      correctConcepts.forEach((id) => { doneObj[id] = true; });
      const bySeed = data.quizBestBySeed || {};
      bySeed[String(seed)] = Math.max(bySeed[String(seed)] || 0, score);
      const attempts = data.attempts || {};
      attempts[String(seed)] = (attempts[String(seed)] || 0) + 1;
      localStorage.setItem('rrich:learn:v1', JSON.stringify({ ...data, done: doneObj, quizBestBySeed: bySeed, attempts }));
      setBest(bySeed[String(seed)]);
    } catch (e) { /* ignore */ }
    setMastered(correctConcepts);
    if (onMastered) onMastered(correctConcepts);
  }, [answered, qs, picked, seed, score]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section className="glass" style={{ padding: 20, marginTop: 22 }} aria-label="Seeded quiz">
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, alignItems: 'baseline' }}>
        <h2 style={{ margin: 0, fontSize: 20 }}>Quick Quiz <span className="small muted">(seed #{seed} · answers recomputed from the same logic.js)</span></h2>
        <span style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn-sm" onClick={() => {
            const url = location.origin + BASE_URL + 'learn/?quiz=' + seed;
            if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => onToast && onToast('Quiz link copied (seed ' + seed + ')'));
          }}>Copy quiz link</button>
          <button type="button" className="btn btn-sm" onClick={() => { setSeed((s) => s + 1); setPicked({}); }}>New seed</button>
          <button type="button" className="btn btn-sm" onClick={() => setPicked({})}>Reset</button>
        </span>
      </div>
      <p className="small muted">Educational check only — not a suitability or risk assessment. Each question locks once answered, with the working shown.</p>
      {qs.map((q, qi) => (
        <div key={qi} style={{ marginTop: 16 }}>
          <p style={{ fontWeight: 700, margin: '0 0 8px' }}>{qi + 1}. {q.q}</p>
          {q.options.map((o, oi) => {
            const isPicked = picked[qi] === oi;
            const cls = picked[qi] != null ? (o.ok ? ' correct' : isPicked ? ' wrong' : '') : '';
            return (
              <button key={oi} type="button" className={'quiz-opt' + cls} disabled={picked[qi] != null}
                onClick={() => setPicked((p) => ({ ...p, [qi]: oi }))} aria-label={'Option ' + o.t}>
                {o.t}{picked[qi] != null && o.ok ? ' ✓' : ''}{isPicked && !o.ok ? ' ✗' : ''}
              </button>
            );
          })}
          {picked[qi] != null && <p className="small muted" aria-live="polite" style={{ marginTop: 2 }}>{q.explain}</p>}
        </div>
      ))}
      {answered === qs.length && (
        <div className="disclaimer" style={{ marginTop: 14 }} aria-live="polite">
          <b>Score: {score}/{qs.length}.</b> {best != null ? `Best on seed #${seed}: ${best}/${qs.length}. ` : ''}{score === qs.length ? 'Perfect — the mechanics are yours. Revisit the lessons behind any misses.' : score >= 3 ? 'Solid — review the explanations above for the misses, then try a new seed.' : 'Good start — work through the lessons above, then retry with a new seed.'}
          {mastered.length > 0 && <><br />Mastered lesson{mastered.length > 1 ? 's' : ''} marked done: {mastered.map((id) => (D.LESSONS.find((l) => l.id === id) || {}).title || id).join(' · ')}. Mastery is never revoked by later attempts.</>}
        </div>
      )}
    </section>
  );
}

function LessonDetail({ id }) {
  const idx = D.LESSONS.findIndex((l) => l.id === id);
  const l = idx >= 0 ? D.LESSONS[idx] : null;
  if (!l) return <div className="chart-empty"><h2>Lesson not found</h2><a className="btn btn-primary" href="#/learn">Back to Learn</a></div>;
  const prev = D.LESSONS[idx - 1], next = D.LESSONS[idx + 1];
  const href = l.tool === 'studio' ? '#/studio?preset=balanced-core' : l.tool === 'explore' ? '#/explore' : '#/tools?t=' + l.tool;
  return (
    <article className="view" style={{ maxWidth: 820 }}>
      <nav className="crumbs"><a href="#/learn">Learn</a> › Lesson {idx + 1}</nav>
      <span className="badge">Lesson {idx + 1} of {D.LESSONS.length} · {l.minutes} min</span>
      <h1 style={{ fontSize: 34, letterSpacing: '-.02em', margin: '12px 0 10px' }}>{l.title}</h1>
      <div className="disclaimer" style={{ marginBottom: 16 }}><b>Goal:</b> {l.goal}</div>
      {l.body.split(/\n\n+/).map((p, i) => <p key={i} style={{ lineHeight: 1.75, color: 'var(--text-2)', fontSize: 16 }}>{p}</p>)}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
        <a className="btn btn-primary" href={href}>{l.tool === 'studio' ? 'Try it in Studio →' : l.tool === 'explore' ? 'Browse instruments →' : 'Open the calculator →'}</a>
        <a className="btn" href="#/learn">All lessons</a>
      </div>
      <nav style={{ display: 'flex', justifyContent: 'space-between', marginTop: 28, gap: 10, flexWrap: 'wrap' }} aria-label="Lesson pager">
        {prev ? <a className="btn" href={'#/learn/' + prev.id}>← {prev.title}</a> : <span />}
        {next && <a className="btn" href={'#/learn/' + next.id}>{next.title} →</a>}
      </nav>
      <p className="small muted" style={{ marginTop: 18 }}>{SHORT_DISCLAIMER}</p>
    </article>
  );
}

function Learn({ query, onToast }) {
  const [done, setDone] = useState(() => {
    try { const raw = localStorage.getItem('rrich:learn:v1'); return raw ? (JSON.parse(raw).done || {}) : {}; } catch (e) { return {}; }
  });
  const toggleDone = (id) => {
    setDone((prev) => {
      const next = { ...prev };
      if (next[id]) delete next[id]; else next[id] = true;
      try {
        const raw = localStorage.getItem('rrich:learn:v1');
        const data = raw ? JSON.parse(raw) : {};
        localStorage.setItem('rrich:learn:v1', JSON.stringify({ ...data, done: next }));
      } catch (e) { /* ignore */ }
      return next;
    });
  };
  const applyMastery = (ids) => {
    if (!ids || !ids.length) return;
    setDone((prev) => {
      const next = { ...prev };
      ids.forEach((id) => { next[id] = true; });
      return next;
    });
  };
  const doneCount = D.LESSONS.filter((l) => done[l.id]).length;
  const toolHref = (tool) => {
    if (tool === 'studio') return '#/studio?preset=balanced-core';
    if (tool === 'explore') return '#/explore';
    return '#/tools?t=' + tool;
  };
  const toolLabel = (tool) => tool === 'studio' ? 'Try in Studio' : tool === 'explore' ? 'Browse instruments' : 'Open calculator';
  return (
    <div className="view">
      <h1 style={{ margin: '0 0 6px', fontSize: 32, letterSpacing: '-.02em' }}>Learn — Beginner Track</h1>
      <p className="muted" style={{ marginTop: 0, maxWidth: 760, lineHeight: 1.6 }}>Twelve short lessons in the order that protects you: survive first (inflation, emergency fund), then understand risk, then build with Studio.</p>
      <div className="glass" style={{ padding: 16, marginTop: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <b>Your progress: {doneCount}/{D.LESSONS.length} lessons</b>
          <span className="small muted">{doneCount === D.LESSONS.length ? 'Track complete — try the quiz below with a new seed.' : 'Mark lessons done as you finish them; progress is stored locally.'}</span>
        </div>
        <div className="progress-track" role="progressbar" aria-valuenow={Math.round(doneCount / D.LESSONS.length * 100)} aria-valuemin="0" aria-valuemax="100" aria-label="Lesson progress">
          <div className="progress-fill" style={{ width: (doneCount / D.LESSONS.length * 100).toFixed(1) + '%' }} />
        </div>
      </div>
      <div className="card-grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', marginTop: 18 }}>
        {D.LESSONS.map((l, i) => (
          <article className="glass lesson-card" key={l.id} style={done[l.id] ? { borderColor: 'var(--gain)' } : undefined}>
            <span className="badge">Lesson {i + 1} · {l.minutes} min</span>
            <h3 style={{ marginTop: 10 }}><a href={'#/learn/' + l.id} style={{ color: 'var(--text)' }}>{l.title}</a></h3>
            <p style={{ margin: '0 0 8px' }}><b style={{ color: 'var(--text)' }}>Goal:</b> {l.goal}</p>
            <p>{l.body}</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <a className="btn btn-sm" href={toolHref(l.tool)}>{toolLabel(l.tool)} →</a>
              <button type="button" className={'btn btn-sm' + (done[l.id] ? ' btn-primary' : '')} aria-pressed={!!done[l.id]} onClick={() => toggleDone(l.id)}>{done[l.id] ? '✓ Done' : 'Mark done'}</button>
            </div>
          </article>
        ))}
      </div>

      <Quiz initialSeed={query && query.quiz != null ? parseInt(query.quiz, 10) : undefined} onMastered={applyMastery} onToast={onToast} />

      <div className="sec-head"><h2>Guided Projects</h2><span className="sub">Hands-on builds in Studio and Calculators</span></div>
      <div className="card-grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))' }}>
        {D.PROJECTS.map((p) => (
          <article className="glass project-card" key={p.id}>
            <span className="badge">{'★'.repeat(p.difficulty)}{'☆'.repeat(Math.max(0, 3 - p.difficulty))} · {p.time}</span>
            <h3 style={{ marginTop: 10 }}>{p.title}</h3>
            <p>{p.desc}</p>
            <ol>{p.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
            <a className="btn btn-sm btn-primary" href={'#/studio?preset=' + p.preset}>Load preset in Studio →</a>
          </article>
        ))}
      </div>
    </div>
  );
}

function About() {
  return (
    <div className="view" style={{ maxWidth: 820 }}>
      <h1 style={{ margin: '0 0 10px', fontSize: 32, letterSpacing: '-.02em' }}>About RRich</h1>
      <p style={{ lineHeight: 1.7, color: 'var(--text-2)' }}>
        <b style={{ color: 'var(--text)' }}>Goal:</b> RRich = finance encyclopedia + Portfolio Studio that lets beginners
        safely experiment with asset allocation and see risk/return consequences — before using real money.
      </p>
      <h2 style={{ fontSize: 20 }}>Data honesty policy</h2>
      <p style={{ lineHeight: 1.7, color: 'var(--text-2)' }}>
        RRich shows no live prices, no price targets, no analyst ratings, and no dividend forecasts.
        Return and volatility figures are illustrative long-run assumptions by asset archetype, used by the
        simulator and always labelled as such. Bond, deposit, and gold entries generated from tenor/coupon/rate
        grids are <b style={{ color: 'var(--text)' }}>model variants</b> — real series codes are never invented.
        Official documents (prospectus, factsheet, annual report, regulator pages) remain the source of truth;
        tax treatment always says “check the official source” with dated verification.
      </p>
      <h2 style={{ fontSize: 20 }}>Disclaimer</h2>
      <div className="disclaimer">
        RRich provides general educational information only — not personalized financial, investment, tax, or legal advice,
        and not a recommendation or solicitation. RRich does not provide brokerage, custody, or portfolio management.
        Content may be inaccurate or outdated; verify independently and consider consulting a licensed adviser in your jurisdiction.
        Investing carries risk, including possible loss of principal. Hypothetical/illustrative results omit fees, taxes,
        slippage, and liquidity constraints, and do not represent actual trading. Laws and product terms vary (including OJK-regulated
        products in Indonesia) — check official sources before acting.
      </div>
      <h2 style={{ fontSize: 20 }}>How the simulator works</h2>
      <p style={{ lineHeight: 1.7, color: 'var(--text-2)' }}>
        Expected return is the weighted average of instrument assumptions. Volatility uses an asset-class correlation
        matrix (equities with equities ≈ 0.85, bonds with sukuk ≈ 0.70, gold largely independent, and so on), so
        diversification visibly reduces total volatility. The equity band is a seeded Monte Carlo simulation
        (percentiles from 200 lognormal paths) — deterministic for a given seed, illustrative by design.
      </p>
    </div>
  );
}

export default function App() {
  const [route, setRoute] = useState(() => parseRoute());
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem('rrich:theme') || document.documentElement.dataset.theme || 'dark'; } catch (e) { return 'dark'; } });
  const [navOpen, setNavOpen] = useState(false);
  const [palOpen, setPalOpen] = useState(false);
  const [palQ, setPalQ] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    const onHash = () => { setRoute(parseRoute()); setNavOpen(false); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('rrich:theme', theme); } catch (e) { /* ignore */ }
  }, [theme]);
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalOpen((v) => !v); }
      if (e.key === 'Escape') setPalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const titles = { '': 'RRich — Finance encyclopedia & portfolio simulator', explore: 'Explore Instruments — RRich', studio: 'Portfolio Studio — RRich', tools: 'Calculators — RRich', learn: 'Learn — RRich', about: 'About & Disclaimer — RRich', i: 'Instrument — RRich' };
  useEffect(() => {
    const section = route.parts[0] || '';
    let title = titles[section] || titles[''];
    if (section === 'i' && bySlug.get(route.parts[1])) title = bySlug.get(route.parts[1]).name + ' — RRich';
    document.title = title;
  }, [route]); // eslint-disable-line react-hooks/exhaustive-deps

  const palResults = useMemo(() => {
    const q = norm(palQ.trim());
    if (!q) return CATALOG.filter((c) => c.core).slice(0, 8);
    return CATALOG.filter((c) => norm(c.ticker + ' ' + c.name + ' ' + c.sector).includes(q)).slice(0, 12);
  }, [palQ]);

  const section = route.parts[0] || '';
  const navPath = section === 'i' ? '/explore' : '/' + section;

  const brandMark = (
    <svg className="brand-mark" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#00C2A8" /><stop offset="1" stopColor="#4F7CFF" /></linearGradient></defs><rect width="64" height="64" rx="14" fill="url(#lg)" /><path d="M10 42 L24 42 L32 22 L40 34 L54 34" stroke="white" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
  );

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">Skip to content</a>
      <aside className={'sidebar' + (navOpen ? ' open' : '')} aria-label="Primary">
        <a className="brand" href="#/" onClick={() => setNavOpen(false)}>
          {brandMark}
          <span><span className="brand-name">RRich</span><br /><span className="brand-tag">Finance encyclopedia<br />&amp; Portfolio Studio</span></span>
        </a>
        <button type="button" className="btn btn-sm" onClick={() => setPalOpen(true)} aria-label="Search instruments (Control K)">
          ⌕ Search instruments <span className="kbd" style={{ marginLeft: 'auto' }}>{navigator.platform && navigator.platform.includes('Mac') ? '⌘K' : 'Ctrl K'}</span>
        </button>
        <nav className="nav-list" aria-label="Main navigation">
          {NAV.map((n) => (
            <a key={n.path} href={'#' + n.path} className={'nav-item' + (((n.path === '/' && section === '') || n.path === navPath) ? ' on' : '')} aria-current={((n.path === '/' && section === '') || n.path === navPath) ? 'page' : undefined} onClick={() => setNavOpen(false)}>
              <span className="nav-ic" style={{ background: n.color }} aria-hidden="true">{n.icon}</span>{n.label}
            </a>
          ))}
        </nav>
        <div className="side-tools">
          <div className="disclaimer" style={{ fontSize: 12 }}>{SHORT_DISCLAIMER}</div>
          <button type="button" className="btn btn-sm" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Toggle light and dark theme">
            {theme === 'dark' ? '☀ Light theme' : '☾ Dark theme'}
          </button>
        </div>
      </aside>

      <div className="main-col">
        <header className="topbar">
          <button type="button" className="icon-btn" onClick={() => setNavOpen(!navOpen)} aria-expanded={navOpen} aria-label="Toggle navigation">☰</button>
          <a className="brand" href="#/">{brandMark}<span className="brand-name">RRich</span></a>
          <button type="button" className="btn btn-sm" style={{ marginLeft: 'auto' }} onClick={() => setPalOpen(true)}>⌕ Search</button>
        </header>

        <main className="page" id="main" tabIndex="-1">
          {section === '' && <Home />}
          {section === 'explore' && <Explore query={route.query} key={route.path + (route.query.cat || '')} />}
          {section === 'i' && <Article slug={route.parts[1]} key={route.parts[1]} onToast={setToast} />}
          {section === 'studio' && (
            <Suspense fallback={<div className="chart-empty">Loading Portfolio Studio…</div>}>
              <Studio catalog={CATALOG} bySlug={bySlug} query={route.query} key={'studio:' + (route.query.p || route.query.preset || route.query.add || '')} onToast={setToast} RiskDots={RiskDots} />
            </Suspense>
          )}
          {section === 'tools' && <Tools query={{ ...route.query, t: route.query.t || route.parts[1] }} />}
          {section === 'learn' && (route.parts[1] ? <LessonDetail id={route.parts[1]} /> : <Learn query={route.query} onToast={setToast} />)}
          {section === 'about' && <About />}
          {!['', 'explore', 'i', 'studio', 'tools', 'learn', 'about'].includes(section) && (
            <div className="chart-empty"><h2>Page not found</h2><p>That page does not exist in RRich.</p><a className="btn btn-primary" href="#/">Go home</a></div>
          )}
        </main>

        <footer className="footer">
          <b style={{ color: 'var(--text)' }}>RRich — educational only.</b> {SHORT_DISCLAIMER} Hypothetical results are based on illustrative assumptions, omit fees/taxes/slippage unless stated, and do not represent actual trading. Past or simulated performance does not predict future results. Verify all product terms, fees, and tax treatment with official sources (issuer, OJK/IDX, tax authority) and consider a licensed adviser before making investment decisions. · <a href="#/about">About &amp; data policy</a>
        </footer>
      </div>

      {palOpen && (
        <div className="palette-overlay" onClick={() => setPalOpen(false)} role="presentation">
          <div className="palette-box glass" role="dialog" aria-modal="true" aria-label="Search instruments" onClick={(e) => e.stopPropagation()}>
            <label className="search-field"><span aria-hidden="true">⌕</span>
              <input autoFocus type="search" value={palQ} onChange={(e) => setPalQ(e.target.value)} placeholder="Jump to an instrument… (BBCA, VOO, sukuk)" aria-label="Search instruments" />
              <span className="kbd">esc</span>
            </label>
            <div className="palette-results">
              {palResults.map((c) => (
                <a key={c.slug} className="inst-row" style={{ marginBottom: 0 }} href={'#/i/' + c.slug} onClick={() => setPalOpen(false)}>
                  <span className="ticker-badge">{c.ticker}</span>
                  <span className="main"><span className="nm">{c.name}</span><span className="sb">{c.cat} · {c.sector}</span></span>
                  <RiskDots level={c.risk} />
                </a>
              ))}
              {!palResults.length && <p className="muted small">No matches. Try a ticker like BBCA or VOO.</p>}
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast" role="status" aria-live="polite">{toast}</div>}
    </div>
  );
}
