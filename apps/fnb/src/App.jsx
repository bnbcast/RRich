import '../logic.js';
import '../data.js';
import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { LineChart } from './charts.jsx';
import { renderInstrumentSvg } from './instrument-art.js';

const Studio = lazy(() => import('./Studio.jsx'));
const L = window.FnBLogic;
const D = window.FnBData;
let _cat = null, _bySlug = null, _counts = null, _hay = null;
function CAT() {
  if (!_cat) {
    _cat = D.catalog();
    _bySlug = new Map(_cat.map((c) => [c.slug, c]));
    _counts = {};
    _cat.forEach((c) => { _counts[c.cat] = (_counts[c.cat] || 0) + 1; });
  }
  return _cat;
}
function BY() { CAT(); return _bySlug; }
function COUNTS() { CAT(); return _counts; }
function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
function ensureHay() {
  if (_hay) return _hay;
  _hay = CAT().map((c) => norm(c.name + ' ' + c.code + ' ' + c.sector + ' ' + c.cat + ' ' + (c.flavorTags || []).join(' ')));
  return _hay;
}
function fullSpecs(c) { return (c.specs || []).concat(c.deltaSpecs || []); }

const BASE_URL = import.meta.env.BASE_URL || '/';
const BASE_NOSLASH = BASE_URL.replace(/\/$/, '');
function parseRoute() {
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

const NAV = [
  { path: '/', label: 'Home', icon: '⌂', color: '#FF7A1A' },
  { path: '/explore', label: 'Explore', icon: '⌕', color: '#2FBF71' },
  { path: '/studio', label: 'Recipe Studio', icon: '◧', color: '#FFB020' },
  { path: '/tools', label: 'Calculators', icon: '%', color: '#64B5F6' },
  { path: '/learn', label: 'Learn', icon: '▦', color: '#B388FF' },
  { path: '/about', label: 'About & Safety', icon: 'i', color: '#00C2A8' }
];
const SHORT_DISCLAIMER = 'Educational only — nutrition/cost figures are typical approximations for simulation. Verify allergens, food safety temperatures, and current prices before cooking or selling food.';

function IntensityDots({ level }) {
  const names = ['', 'Mild', 'Gentle', 'Medium', 'Hot', 'Very Hot'];
  return (
    <span className="risk-dots" role="img" aria-label={'Flavor intensity ' + level + ' of 5, ' + (names[level] || '')}>
      {[1, 2, 3, 4, 5].map((i) => <span key={i} className={'risk-dot' + (i <= level ? ' f' + level : '')} aria-hidden="true" />)}
      <span className="risk-label">{level}/5 · {names[level]}</span>
    </span>
  );
}
function InstrumentArt({ inst, hero }) {
  const html = useMemo(() => renderInstrumentSvg(inst, { width: 560, height: hero ? 200 : 140 }), [inst.slug]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className={hero ? 'art-hero' : 'art-thumb'} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />;
}
function coreBySlug(slug) { return D.CORE.find((c) => c.slug === slug); }

function Home() {
  const [goal, setGoal] = useState('');
  const countsByCat = useMemo(() => D.catalogCountsByCat(), []);
  const flagship = ['chicken-breast', 'egg', 'fresh-chili', 'salmon', 'white-rice', 'tomato', 'nasi-goreng', 'rendang'].map(coreBySlug).filter(Boolean);
  const goals = [
    { id: 'weeknight', title: 'Weeknight dinner', body: 'Fast, forgiving, costed per serving. Start from Nasi Goreng.', preset: 'nasi-goreng-kitchen' },
    { id: 'comfort', title: 'Slow comfort food', body: 'A braise worth the afternoon. Start from Rendang.', preset: 'rendang-kitchen' },
    { id: 'quickprotein', title: 'Quick premium protein', body: 'Ten-minute glazed salmon math. Start from Soy-Glazed Salmon.', preset: 'salmon-kitchen' }
  ];
  return (
    <div className="view home-view">
      <section className="hero">
        <div className="hero-kicker">Food &amp; beverage encyclopedia · Recipe studio</div>
        <h1>Every ingredient.<br /><span className="grad">Every plate. Costed.</span></h1>
        <p className="hero-lead">
          Understand what each ingredient does, then build a recipe in the studio and watch
          nutrition, cost per serving, and flavor pairing update live.
        </p>
        <div className="hero-cta">
          <a className="btn btn-primary hero-btn-lg" href="#/studio">▶ Open Recipe Studio</a>
          <a className="btn hero-btn-lg" href="#/explore">Explore {D.catalogCount().toLocaleString()} Entries</a>
        </div>
        <p className="hero-note">Educational simulation · Nutrition/costs are typical approximations</p>
      </section>

      <div className="sec-head"><h2>Start with a craving</h2><span className="sub">Loads an editable recipe preset — change every gram afterwards</span></div>
      <div className="goal-picker" role="group" aria-label="Choose a starting recipe">
        {goals.map((g) => (
          <button key={g.id} type="button" className={'glass goal-card' + (goal === g.id ? ' on' : '')} onClick={() => setGoal(g.id)} aria-pressed={goal === g.id}>
            <h3>{g.title}</h3><p>{g.body}</p>
          </button>
        ))}
      </div>
      {goal && (
        <p style={{ marginTop: 12 }}>
          <a className="btn btn-primary" href={'#/studio?preset=' + goals.find((g) => g.id === goal).preset}>Load in Recipe Studio →</a>
        </p>
      )}

      <div className="stats-row" role="list" aria-label="Catalog highlights">
        <div className="stat glass" role="listitem"><b>{D.catalogCount().toLocaleString()}</b><span>Catalog Entries</span></div>
        <div className="stat glass" role="listitem"><b>{D.CORE.length}</b><span>Core Articles</span></div>
        <div className="stat glass" role="listitem"><b>{D.PRESETS.length}</b><span>Recipe Presets</span></div>
        <div className="stat glass" role="listitem"><b>{D.LESSONS.length}</b><span>Kitchen Lessons</span></div>
      </div>

      <div className="sec-head"><h2>Browse by Family</h2><span className="sub">Counts include parametric model variants</span><a href="#/explore">Open full catalog →</a></div>
      <div className="fam-grid">
        {D.CATEGORIES.map((cat) => {
          const meta = D.CATEGORY_META[cat] || {};
          return (
            <button key={cat} type="button" className="glass fam-card" onClick={() => go('/explore?cat=' + encodeURIComponent(cat))}>
              <div className="fam-top"><span className="fam-ic" style={{ background: meta.color }}>{meta.icon === 'leaf' ? '❦' : meta.icon === 'jar' ? '▤' : meta.icon === 'bottle' ? '▥' : meta.icon === 'flame' ? '♨' : meta.icon === 'cloche' ? '◠' : meta.icon === 'cup' ? '▽' : '◆'}</span><span className="fam-cnt">{(countsByCat[cat] || 0).toLocaleString()} entries</span></div>
              <h3>{cat}</h3><p>{meta.blurb}</p>
            </button>
          );
        })}
      </div>

      <div className="sec-head"><h2>Flagship Ingredients &amp; Dishes</h2><span className="sub">Deep articles with nutrition and pairing notes</span><a href="#/explore">All entries →</a></div>
      <div className="card-grid">
        {flagship.map((c) => (
          <a key={c.slug} className="glass inst-card" href={'#/i/' + c.slug}>
            <InstrumentArt inst={c} />
            <div className="inst-top"><span className="ticker-badge">{c.code}</span><IntensityDots level={c.risk || 1} /></div>
            <h4>{c.name}</h4><p>{c.summary}</p>
            <span className="small" style={{ fontWeight: 700, color: (D.CATEGORY_META[c.cat] || {}).color }}>{c.cat}</span>
          </a>
        ))}
      </div>

      <div className="sec-head"><h2>Recipe Presets</h2><span className="sub">Pre-loaded in Recipe Studio with grams and costs</span><a href="#/learn">Learn first →</a></div>
      <div className="card-grid">
        {D.PRESETS.slice(0, 4).map((p) => (
          <a key={p.id} className="glass preset-card" href={'#/studio?preset=' + p.id}>
            <span className="badge">{p.holdings.length} ingredients</span>
            <h4>{p.title}</h4><p>{p.desc}</p>
            <span style={{ fontWeight: 700, fontSize: 13 }}>Launch in Studio →</span>
          </a>
        ))}
      </div>

      <div className="disclaimer" style={{ marginTop: 26 }}><b>Before you cook:</b> {SHORT_DISCLAIMER} Allergens and safe cooking temperatures come first — see each article&rsquo;s fact box.</div>
    </div>
  );
}

const EXPLORE_GUIDES = [
  { id: 'proteins', label: 'Proteins Core', desc: 'Meats, fish, tofu, tempeh', apply: { cat: 'Proteins', coreOnly: true } },
  { id: 'dishes', label: 'Dish Variants', desc: 'Protein × method × heat grid', apply: { cat: 'Dishes & Menus', coreOnly: false } },
  { id: 'spices', label: 'Spices & Sauces', desc: 'Heat and umami levers', apply: { cat: 'Spices & Sauces', coreOnly: false } },
  { id: 'hot', label: 'Very Hot · 5/5', desc: 'Chili-maximal entries', apply: { cat: '', coreOnly: false, risk: 5 } }
];

function Explore({ query }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState(query && query.cat ? decodeURIComponent(query.cat) : '');
  const [risk, setRisk] = useState(0);
  const [sort, setSort] = useState('core');
  const [coreOnly, setCoreOnly] = useState(false);
  const [scrollTop, setScrollTop] = useState(0);
  const vpRef = useRef(null);
  const [previewSlug, setPreviewSlug] = useState('chicken-breast');

  useEffect(() => { if (query && query.cat) setCat(decodeURIComponent(query.cat)); }, [query && query.cat]); // eslint-disable-line
  useEffect(() => { setScrollTop(0); if (vpRef.current) vpRef.current.scrollTop = 0; }, [q, cat, risk, sort, coreOnly]);

  const list = useMemo(() => {
    const catalog = CAT();
    const qn = norm(q.trim());
    let idxs = null;
    if (qn) {
      const hay = ensureHay();
      const toks = qn.split(/\s+/);
      idxs = new Set();
      hay.forEach((h, i) => { if (toks.every((t) => h.includes(t))) idxs.add(i); });
    }
    let out = catalog.filter((c, i) => {
      if (idxs && !idxs.has(i)) return false;
      if (cat && c.cat !== cat) return false;
      if (risk && c.risk !== risk) return false;
      if (coreOnly && !c.core) return false;
      return true;
    });
    const by = {
      core: (a, b) => (b.core ? 1 : 0) - (a.core ? 1 : 0) || a.name.localeCompare(b.name),
      az: (a, b) => a.name.localeCompare(b.name),
      kcalLow: (a, b) => (a.nutrition ? a.nutrition.kcal : 0) - (b.nutrition ? b.nutrition.kcal : 0),
      kcalHigh: (a, b) => (b.nutrition ? b.nutrition.kcal : 0) - (a.nutrition ? a.nutrition.kcal : 0),
      costLow: (a, b) => (a.nutrition ? a.nutrition.costIDR : 0) - (b.nutrition ? b.nutrition.costIDR : 0)
    };
    return out.slice().sort(by[sort] || by.core);
  }, [q, cat, risk, sort, coreOnly]);

  const counts = D.catalogCountsByCat();
  const ROW_STEP = 76;
  const vStart = Math.max(0, Math.floor(scrollTop / ROW_STEP) - 4);
  const vEnd = Math.min(list.length, vStart + Math.ceil(648 / ROW_STEP) + 10);
  const preview = BY().get(previewSlug) || list[0];
  const clearAll = () => { setQ(''); setCat(''); setRisk(0); setCoreOnly(false); setSort('core'); };
  const applyGuide = (g) => { setQ(''); setCat(g.apply.cat || ''); setCoreOnly(!!g.apply.coreOnly); setRisk(g.apply.risk || 0); };

  return (
    <div className="view">
      <h1 style={{ margin: '0 0 6px', fontSize: 32, letterSpacing: '-.02em' }}>Ingredient &amp; Dish Catalog</h1>
      <p className="muted" style={{ marginTop: 0 }}>Browse {D.catalogCount().toLocaleString()} entries by family, flavor intensity, or course. Parametric variants are labelled (model).</p>
      <nav className="chip-row" aria-label="Families" style={{ margin: '14px 0' }}>
        <button type="button" className={'chip' + (!cat ? ' on' : '')} onClick={() => setCat('')}>All · {D.catalogCount().toLocaleString()}</button>
        {D.CATEGORIES.map((c) => (
          <button key={c} type="button" className={'chip' + (cat === c ? ' on' : '')} onClick={() => setCat(cat === c ? '' : c)}>{c} · {(counts[c] || 0).toLocaleString()}</button>
        ))}
      </nav>
      {!q && (
        <div className="guide-strip" aria-label="Guided collections">
          {EXPLORE_GUIDES.map((g) => <button key={g.id} type="button" className="chip" onClick={() => applyGuide(g)}><b>{g.label}</b><span className="muted small">{g.desc}</span></button>)}
        </div>
      )}
      <div className="exp-toolbar">
        <label className="search-field"><span aria-hidden="true">⌕</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by name, code, flavor… (e.g. chili, coconut, chicken)" aria-label="Search ingredients and dishes" />
          {q && <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => setQ('')} aria-label="Clear search">×</button>}
        </label>
        <select className="sel" value={risk} onChange={(e) => setRisk(+e.target.value)} aria-label="Flavor intensity">
          <option value={0}>Any intensity</option>
          {[1, 2, 3, 4, 5].map((r) => <option key={r} value={r}>Intensity {r}/5</option>)}
        </select>
        <select className="sel" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort order">
          <option value="core">Deep guides first</option><option value="az">Name A–Z</option>
          <option value="kcalLow">kcal: low → high</option><option value="kcalHigh">kcal: high → low</option><option value="costLow">Cost: low → high</option>
        </select>
        <button type="button" className={'chip' + (coreOnly ? ' on' : '')} onClick={() => setCoreOnly(!coreOnly)} aria-pressed={coreOnly}>★ Core guides ({D.CORE.length})</button>
        <span className="badge">{list.length.toLocaleString()} matching</span>
      </div>

      <div className="exp-layout">
        <div>
          <div className="vp-head">
            <span>{list.length ? `Showing ${vStart + 1}–${vEnd} of ${list.length.toLocaleString()}` : '0 results'}</span>
            <span>Virtualized · hover for Quick Look · click to open</span>
          </div>
          <div className="vp" ref={vpRef} tabIndex={0} role="listbox" aria-label="Ingredients and dishes — windowed results" aria-rowcount={list.length}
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
                    <span className="ticker-badge">{c.code}</span>
                    <span className="main"><span className="nm">{c.name}</span><span className="sb">{c.sector} · {c.nutrition ? Math.round(c.nutrition.kcal) + ' kcal' : ''} · {c.nutrition ? L.fmtCompactIDR(c.nutrition.costIDR) : ''}</span></span>
                    <IntensityDots level={c.risk || 1} />
                  </a>
                ))}
              </div>
            </div>
          </div>
          {!list.length && (
            <div className="chart-empty" style={{ marginTop: 12 }}><b>No entries match those filters.</b><p>Try a broader search.</p>
              <button type="button" className="btn btn-sm btn-primary" onClick={clearAll}>Reset all filters</button></div>
          )}
        </div>

        {preview && (
          <aside className="glass quicklook" aria-label="Quick look">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="ticker-badge">{preview.code}</span>
              {preview.isModelVariant && <span className="badge badge-model">Model variant</span>}
            </div>
            <h3>{preview.name}</h3>
            <InstrumentArt inst={preview} hero />
            <p><IntensityDots level={preview.risk || 1} /> <span className="small muted">{preview.sector}</span></p>
            <p>{preview.summary}</p>
            {preview.nutrition && (
              <dl style={{ margin: 0 }}>
                <div className="spec-mini"><dt>Energy</dt><dd>{Math.round(preview.nutrition.kcal)} kcal {preview.nutrition.costBasis}</dd></div>
                <div className="spec-mini"><dt>Protein</dt><dd>{preview.nutrition.protein} g</dd></div>
                <div className="spec-mini"><dt>Cost</dt><dd>{L.fmtIDR(preview.nutrition.costIDR)} {preview.nutrition.costBasis}</dd></div>
              </dl>
            )}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
              <a className="btn btn-primary btn-sm" href={'#/i/' + preview.slug}>Open article</a>
              {preview.cat !== 'Dishes & Menus' && <a className="btn btn-sm" href={'#/studio?add=' + preview.slug}>Add to Studio</a>}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

const HATNOTES = {
  'money-market-fund': 'Not applicable.',
  'white-rice': 'Dry rice vs cooked rice nutrition differ ~3x by water uptake — this article is per 100 g dry. See variants for jasmine/basmati/brown.',
  'fresh-chili': 'Heat varies wildly by cultivar and ripeness; intensity 5/5 is a planning label — taste before committing the whole batch.',
  'egg': 'Egg nutrition here is per 100 g shelled egg (roughly two medium eggs).',
  'salt': 'Sodium figures are extreme by design: salt is ~39% sodium. Recipe salinity uses added salt, not this row alone.'
};

function Article({ slug, onToast }) {
  const bySlug = BY();
  const c = bySlug.get(slug);
  const [grams, setGrams] = useState(150);
  const [servingsMul, setServingsMul] = useState(1);
  const [activeSection, setActiveSection] = useState('overview');
  useEffect(() => {
    if (!c) return undefined;
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) setActiveSection(en.target.id.replace('art-', '')); });
    }, { rootMargin: '-35% 0px -55% 0px' });
    ['overview', 'nutrition', 'minisim', 'risks', 'suitability'].forEach((id) => { const el = document.getElementById('art-' + id); if (el) obs.observe(el); });
    return () => obs.disconnect();
  }, [slug]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!c) {
    return <div className="view"><div className="chart-empty"><h2>Entry not found</h2><p>“{slug}” is not in the catalog.</p><a className="btn btn-primary" href="#/explore">Back to Explore</a></div></div>;
  }
  const n = c.nutrition || { kcal: 0, protein: 0, fat: 0, carbs: 0, sodiumMg: 0, costIDR: 0, costBasis: 'per 100g' };
  const isDish = c.cat === 'Dishes & Menus';
  const miniTotals = !isDish && c.cat !== 'Techniques'
    ? L.recipeTotals([{ grams: grams, kcal: n.kcal, protein: n.protein, fat: n.fat, carbs: n.carbs, sodiumMg: n.sodiumMg, costPer100g: n.costIDR }], 1)
    : null;
  const similar = CAT().filter((x) => x.cat === c.cat && x.slug !== c.slug && x.core).slice(0, 4);
  const toc = [['overview', 'Overview'], ['nutrition', 'Nutrition'], ['minisim', 'Mini calculator'], ['risks', 'Strengths & watch-outs'], ['suitability', 'Substitutions']];
  return (
    <div className="view">
      <nav className="crumbs" aria-label="Breadcrumb"><a href="#/explore">Explore</a> › {c.cat} › <span>{c.code}</span></nav>
      <div className="article-layout">
        <article className="article-body" id="art-overview">
          <InstrumentArt inst={c} hero />
          {HATNOTES[c.slug] && <p className="small muted" style={{ fontStyle: 'italic', margin: '10px 0 0' }}>{HATNOTES[c.slug]}</p>}
          {c.generated && c.familySlug && bySlug.get(c.familySlug) && (
            <p className="small muted" style={{ margin: '8px 0 0' }}>Model variant of <a href={'#/i/' + c.familySlug}>{bySlug.get(c.familySlug).name}</a> — parametric terms differ; the family article explains the ingredient.</p>
          )}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 12 }}>
            <span className="ticker-badge">{c.code}</span>
            <IntensityDots level={c.risk || 1} />
            {c.isModelVariant && <span className="badge badge-model">Model variant</span>}
            {c.core && <span className="badge">Core article</span>}
          </div>
          <h1 className="article-title">{c.name}</h1>
          <p className="small muted">{SHORT_DISCLAIMER}</p>
          <p className="article-lead">{c.summary}</p>
          {c.lead && <p style={{ lineHeight: 1.7, color: 'var(--text-2)', fontSize: 15.5 }}>{c.lead}</p>}

          <div className="kpi-row" id="art-nutrition">
            <div className="kpi glass"><div className="k">Energy</div><div className="v">{Math.round(n.kcal)} <span className="small muted">kcal</span></div><div className="small muted">{n.costBasis}</div></div>
            <div className="kpi glass"><div className="k">Protein</div><div className="v">{n.protein}<span className="small muted"> g</span></div></div>
            <div className="kpi glass"><div className="k">Fat</div><div className="v">{n.fat}<span className="small muted"> g</span></div></div>
            <div className="kpi glass"><div className="k">Cost</div><div className="v" style={{ fontSize: 17, paddingTop: 5 }}>{L.fmtCompactIDR(n.costIDR)}</div><div className="small muted">{n.costBasis} (model)</div></div>
          </div>

          <div id="art-minisim">
            <h2>Try it: portion calculator</h2>
            {!isDish ? (
              <>
                <SliderField label="Amount (grams)" value={grams} min={10} max={1000} step={10} onChange={setGrams} format={(v) => v + ' g'} />
                {miniTotals && (
                  <div className="sim-readout" aria-live="polite">
                    {grams} g → <b>{Math.round(miniTotals.kcal)} kcal</b> · protein {L.fmtNum(miniTotals.protein, 1)} g · fat {L.fmtNum(miniTotals.fat, 1)} g · sodium {Math.round(miniTotals.sodiumMg)} mg · cost <b>{L.fmtIDR(miniTotals.costIDR)}</b>
                  </div>
                )}
              </>
            ) : (
              <>
                <SliderField label="Servings multiplier" value={servingsMul} min={0.5} max={4} step={0.5} onChange={setServingsMul} format={(v) => '×' + v} />
                <div className="sim-readout" aria-live="polite">
                  ×{servingsMul} → <b>{Math.round(n.kcal * servingsMul)} kcal</b> total · protein {L.fmtNum(n.protein * servingsMul, 1)} g · cost <b>{L.fmtIDR(n.costIDR * servingsMul)}</b> for the batch
                </div>
              </>
            )}
          </div>

          <h2 id="art-risks">How to think about it</h2>
          {c.how && <p>{c.how}</p>}
          <div className="two-col">
            <div className="mini-card glass"><h3>Strengths</h3><ul>{(c.pros || []).map((x, i) => <li key={i}>{x}</li>)}{!(c.pros || []).length && <li>See the rationale above.</li>}</ul></div>
            <div className="mini-card glass"><h3>Watch-outs</h3><ul>{(c.keyRisks || []).map((x, i) => <li key={i}>{x}</li>)}{!(c.keyRisks || []).length && <li>General kitchen safety applies.</li>}</ul></div>
          </div>

          <h2 id="art-suitability">Substitutions &amp; storage</h2>
          <p>{c.suitableFor || ''}</p>
          <div className="disclaimer">
            <b>Substitution:</b> {c.substitute || 'Closest flavor/texture alternative in the same category.'}<br />
            <b>Allergen:</b> {c.allergen || 'None major in plain form.'}<br />
            <b>Storage:</b> {c.storage || 'Perishables refrigerated; pantry cool/dry.'}
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
            {!isDish && c.cat !== 'Techniques' && <a className="btn btn-primary" href={'#/studio?add=' + c.slug}>Add to Recipe Studio</a>}
            {isDish && <a className="btn btn-primary" href="#/studio">Open in Recipe Studio</a>}
            <button type="button" className="btn" onClick={() => {
              const text = [c.code + ' — ' + c.name, 'Category: ' + c.cat, 'Intensity: ' + (c.risk || 1) + '/5', ...fullSpecs(c).map((s) => s[0] + ': ' + s[1])].join('\n');
              if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => onToast && onToast('Specs copied')).catch(() => onToast && onToast(text));
              else onToast && onToast(text);
            }}>⧉ Copy specs</button>
            <a className="btn" href="#/explore">← Back to Explore</a>
          </div>

          {similar.length > 0 && (
            <>
              <h2>Related core entries</h2>
              <div className="card-grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))' }}>
                {similar.map((s) => (
                  <a key={s.slug} className="glass inst-card" href={'#/i/' + s.slug}>
                    <div className="inst-top"><span className="ticker-badge">{s.code}</span><IntensityDots level={s.risk || 1} /></div>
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
            {toc.map(([id, label]) => (
              <button key={id} type="button" className={'toc-btn' + (activeSection === id ? ' on' : '')}
                onClick={() => { setActiveSection(id); const el = document.getElementById('art-' + id); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); }}>
                {label}
              </button>
            ))}
          </nav>
          <aside className="glass infobox" aria-label="Ingredient fact box">
            <h3>Fact box</h3>
            <dl style={{ margin: 0 }}>
              <div className="spec-mini"><dt>Code</dt><dd className="mono">{c.code}</dd></div>
              <div className="spec-mini"><dt>Category</dt><dd>{c.cat}</dd></div>
              <div className="spec-mini"><dt>Flavor group</dt><dd>{c.sector}</dd></div>
              <div className="spec-mini"><dt>Intensity</dt><dd><IntensityDots level={c.risk || 1} /></dd></div>
              <div className="spec-mini"><dt>Basis</dt><dd>{n.costBasis}</dd></div>
              <div className="spec-mini"><dt>Energy</dt><dd>{Math.round(n.kcal)} kcal</dd></div>
              <div className="spec-mini"><dt>Protein</dt><dd>{n.protein} g</dd></div>
              <div className="spec-mini"><dt>Fat</dt><dd>{n.fat} g</dd></div>
              <div className="spec-mini"><dt>Carbs</dt><dd>{n.carbs} g</dd></div>
              <div className="spec-mini"><dt>Sodium</dt><dd>{Math.round(n.sodiumMg)} mg</dd></div>
              {(fullSpecs(c)).map((s, i) => <div className="spec-mini" key={i}><dt>{s[0]}</dt><dd>{s[1]}</dd></div>)}
              <div className="spec-mini"><dt>Data policy</dt><dd>Typical values — verify USDA/TKPI</dd></div>
            </dl>
            <p className="small muted" style={{ marginBottom: 0 }}>Nutrition/cost figures are typical approximations for simulation. Check labels and supplier prices before production use.</p>
          </aside>
        </div>
      </div>
    </div>
  );
}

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

function CalcTotals() {
  const fams = D.FAMILIES;
  const [rows, setRows] = useState([{ slug: 'chicken-breast', grams: 300 }, { slug: 'white-rice', grams: 300 }, { slug: 'fresh-chili', grams: 20 }]);
  const [servings, setServings] = useState(2);
  const items = rows.map((r) => {
    const f = fams.find((x) => x.slug === r.slug);
    const n = f ? f.nutrition : { kcal: 0, protein: 0, fat: 0, carbs: 0, sodiumMg: 0, costIDR: 0 };
    return { grams: r.grams, kcal: n.kcal, protein: n.protein, fat: n.fat, carbs: n.carbs, sodiumMg: n.sodiumMg, costPer100g: n.costIDR };
  });
  const res = L.recipeTotals(items, servings);
  return (
    <div>
      <p className="muted">Add up a recipe from per-100g ingredient values. Defaults: chicken + rice + chili for two.</p>
      {rows.map((r, i) => (
        <div key={i} style={{ display: 'grid', gridTemplateColumns: 'minmax(170px,1fr) 2fr 110px', gap: 12, alignItems: 'center' }}>
          <select className="sel" value={r.slug} aria-label={'Ingredient row ' + (i + 1)} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, slug: e.target.value } : x)))}>
            {fams.map((f) => <option key={f.slug} value={f.slug}>{f.name}</option>)}
          </select>
          <input type="range" min={0} max={1000} step={10} value={r.grams} aria-label={'Grams row ' + (i + 1)} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, grams: +e.target.value } : x)))} />
          <output className="mono">{r.grams} g</output>
        </div>
      ))}
      <SliderField label="Servings" value={servings} min={1} max={12} step={1} onChange={setServings} format={(v) => v + ' servings'} />
      {res && <MetricTiles items={[
        { label: 'Per serving energy', value: Math.round(res.perServing.kcal) + ' kcal' },
        { label: 'Protein / serving', value: L.fmtNum(res.perServing.protein, 1) + ' g' },
        { label: 'Cost / serving', value: L.fmtCompactIDR(res.perServing.costIDR), sub: L.fmtIDR(res.perServing.costIDR) },
        { label: 'Salinity', value: res.salinityPct == null ? '—' : L.fmtNum(res.salinityPct, 1) + '%', sub: 'salt-equivalent estimate' }
      ]} />}
    </div>
  );
}
function CalcBaking() {
  const [flour, setFlour] = useState(500);
  const [water, setWater] = useState(325);
  const [starter, setStarter] = useState(100);
  const res = L.bakerHydration(flour, water, starter);
  return (
    <div>
      <p className="muted">Baker’s percentages: flour is always 100%. Starter at 100% hydration counts half flour, half water.</p>
      <SliderField label="Flour (g)" value={flour} min={50} max={3000} step={25} onChange={setFlour} format={(v) => v + ' g'} />
      <SliderField label="Water (g)" value={water} min={0} max={3000} step={25} onChange={setWater} format={(v) => v + ' g'} />
      <SliderField label="Starter (g)" value={starter} min={0} max={1000} step={10} onChange={setStarter} format={(v) => v + ' g'} />
      {res && <MetricTiles items={[
        { label: 'Hydration', value: L.fmtNum(res.hydrationPct, 1) + '%', sub: 'effective, incl. starter' },
        { label: 'Starter (of flour)', value: L.fmtNum(res.starterPct, 1) + '%' },
        { label: 'Total dough', value: Math.round(res.totalDoughG) + ' g' },
        { label: 'Effective flour', value: Math.round(res.effectiveFlourG) + ' g' }
      ]} />}
    </div>
  );
}
function CalcScaling() {
  const [base, setBase] = useState(2);
  const [target, setTarget] = useState(6);
  const [amounts, setAmounts] = useState([300, 100, 40]);
  const labels = ['Rice (g)', 'Egg (g)', 'Onion (g)'];
  const scaled = L.scaleRecipe(amounts.map((a, i) => ({ name: labels[i], amount: a })), base, target);
  return (
    <div>
      <p className="muted">Scale amounts linearly; adjust salt and chili by taste after scaling.</p>
      <SliderField label="Base servings" value={base} min={1} max={12} step={1} onChange={setBase} format={(v) => String(v)} />
      <SliderField label="Target servings" value={target} min={1} max={24} step={1} onChange={setTarget} format={(v) => String(v)} />
      {amounts.map((a, i) => (
        <SliderField key={i} label={labels[i]} value={a} min={0} max={1000} step={5} onChange={(v) => setAmounts(amounts.map((x, j) => (j === i ? v : x)))} format={(v) => v + ' g'} />
      ))}
      {scaled && <MetricTiles items={scaled.map((s) => ({ label: s.name, value: Math.round(s.amount) + ' g', sub: 'scaled ×' + L.fmtNum(target / base, 1) }))} />}
    </div>
  );
}
function CalcYield() {
  const [raw, setRaw] = useState(1000);
  const [cooked, setCooked] = useState(750);
  const [totalG, setTotalG] = useState(1000);
  const [saltG, setSaltG] = useState(15);
  const [meatG, setMeatG] = useState(1000);
  const [marinadeG, setMarinadeG] = useState(150);
  const [tempC, setTempC] = useState(180);
  const y = L.cookingYield(raw, cooked);
  const curve = L.cookingTempCurve({ cookTempC: 200, minutes: 45, ratePerMin: 0.05 });
  return (
    <div>
      <p className="muted">Cooking yield, salinity, marinade ratio, and temperature conversion in one bench.</p>
      <SliderField label="Raw weight (g)" value={raw} min={100} max={5000} step={25} onChange={setRaw} format={(v) => v + ' g'} />
      <SliderField label="Cooked weight (g)" value={cooked} min={0} max={5000} step={25} onChange={setCooked} format={(v) => v + ' g'} />
      <SliderField label="Dish total (g)" value={totalG} min={100} max={5000} step={25} onChange={setTotalG} format={(v) => v + ' g'} />
      <SliderField label="Salt (g)" value={saltG} min={0} max={100} step={1} onChange={setSaltG} format={(v) => v + ' g'} />
      <SliderField label="Meat (g)" value={meatG} min={100} max={5000} step={25} onChange={setMeatG} format={(v) => v + ' g'} />
      <SliderField label="Marinade (g)" value={marinadeG} min={0} max={2000} step={10} onChange={setMarinadeG} format={(v) => v + ' g'} />
      <SliderField label="Temperature (°C)" value={tempC} min={0} max={300} step={5} onChange={setTempC} format={(v) => v + '°C'} />
      <MetricTiles items={[
        { label: 'Yield', value: y ? L.fmtNum(y.yieldPct, 1) + '%' : '—', sub: y ? 'loss ' + L.fmtNum(y.lossPct, 1) + '%' : '' },
        { label: 'Salinity', value: L.fmtNum(L.salinityPercent(totalG, saltG), 2) + '%' },
        { label: 'Marinade ratio', value: L.fmtNum(L.marinadePercent(meatG, marinadeG), 1) + '%' },
        { label: 'Temp in °F', value: Math.round(L.tempCtoF(tempC)) + '°F', sub: tempC + '°C' }
      ]} />
      {curve && <LineChart series={[
        { label: 'Core temp (median)', data: curve.median, color: '#FF7A1A' },
        { label: 'p10 slow', data: curve.p10, color: '#64B5F6', dash: '6 4' },
        { label: 'p90 fast', data: curve.p90, color: '#2FBF71', dash: '2 4' }
      ]} formatY={(v) => Math.round(v) + '°'} />}
    </div>
  );
}
const TOOLS = [
  { id: 'totals', label: 'Recipe Totals', Comp: CalcTotals },
  { id: 'baking', label: 'Baker’s %', Comp: CalcBaking },
  { id: 'scaling', label: 'Scaling', Comp: CalcScaling },
  { id: 'yield', label: 'Yield · Salt · Temp', Comp: CalcYield }
];
function Tools({ query }) {
  const wanted = query && TOOLS.some((t) => t.id === query.t) ? query.t : 'totals';
  const [tab, setTab] = useState(wanted);
  useEffect(() => { setTab(wanted); }, [wanted]);
  const Active = (TOOLS.find((t) => t.id === tab) || TOOLS[0]).Comp;
  return (
    <div className="view">
      <h1 style={{ margin: '0 0 6px', fontSize: 32, letterSpacing: '-.02em' }}>Kitchen Calculators</h1>
      <p className="muted" style={{ marginTop: 0 }}>{SHORT_DISCLAIMER}</p>
      <div className="chip-row" role="tablist" aria-label="Calculator tools" style={{ margin: '14px 0' }}>
        {TOOLS.map((t) => <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={'chip' + (tab === t.id ? ' on' : '')} onClick={() => setTab(t.id)}>{t.label}</button>)}
      </div>
      <section className="glass calc-card"><Active /></section>
      <div className="disclaimer" style={{ marginTop: 14 }}>Assumptions are editable and approximate. Verify nutrition against labels/USDA-TKPI and prices against suppliers before production or sale.</div>
    </div>
  );
}

function Learn() {
  const toolHref = (tool) => tool === 'studio' ? '#/studio?preset=nasi-goreng-kitchen' : '#/tools?t=' + tool;
  return (
    <div className="view">
      <h1 style={{ margin: '0 0 6px', fontSize: 32, letterSpacing: '-.02em' }}>Learn — Kitchen Track</h1>
      <p className="muted" style={{ marginTop: 0, maxWidth: 760, lineHeight: 1.6 }}>Eight lessons from heat control to menu costing, each tied to a calculator or the Recipe Studio.</p>
      <div className="card-grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', marginTop: 18 }}>
        {D.LESSONS.map((l, i) => (
          <article className="glass lesson-card" key={l.id}>
            <span className="badge">Lesson {i + 1} · {l.minutes} min</span>
            <h3 style={{ marginTop: 10 }}>{l.title}</h3>
            <p style={{ margin: '0 0 8px' }}><b style={{ color: 'var(--text)' }}>Goal:</b> {l.goal}</p>
            <p>{l.body}</p>
            <a className="btn btn-sm" href={toolHref(l.tool)}>{l.tool === 'studio' ? 'Try in Studio' : 'Open calculator'} →</a>
          </article>
        ))}
      </div>
      <div className="sec-head"><h2>Guided Projects</h2><span className="sub">Hands-on builds in Recipe Studio</span></div>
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
      <h1 style={{ margin: '0 0 10px', fontSize: 32, letterSpacing: '-.02em' }}>About Rasarick</h1>
      <p style={{ lineHeight: 1.7, color: 'var(--text-2)' }}>
        <b style={{ color: 'var(--text)' }}>Goal:</b> Rasarick is the FnB sibling of Schemarick/RRich — an ingredient and dish
        encyclopedia fused with a Recipe Studio where beginners safely experiment with grams, pairings, nutrition, and cost.
      </p>
      <h2 style={{ fontSize: 20 }}>Data honesty</h2>
      <p style={{ lineHeight: 1.7, color: 'var(--text-2)' }}>
        Nutrition values are typical per-100g (or per-serving for dishes) approximations for simulation, based on standard
        food-composition patterns (USDA-style). Costs are illustrative IDR retail approximations — always verify against
        labels, TKPI/USDA rows, and current supplier prices. Parametric variants are labelled (model): they are costing
        scenarios, not shelf audits.
      </p>
      <h2 style={{ fontSize: 20 }}>Safety disclaimer</h2>
      <div className="disclaimer">
        Rasarick is educational only — not medical, dietary, or food-safety certification advice. Always check allergens,
        observe safe storage and cooking temperatures with a thermometer, and follow local food-safety rules. Recipes here
        are simulations; taste and verify before serving others, especially children, pregnant people, and anyone with allergies or medical conditions.
      </div>
    </div>
  );
}

export default function App() {
  const [route, setRoute] = useState(() => parseRoute());
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem('rasarick:theme') || document.documentElement.dataset.theme || 'dark'; } catch (e) { return 'dark'; } });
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
    try { localStorage.setItem('rasarick:theme', theme); } catch (e) { /* ignore */ }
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

  const section = route.parts[0] || '';
  useEffect(() => {
    const titles = { '': 'Rasarick — FnB encyclopedia & recipe studio', explore: 'Explore Ingredients & Dishes — Rasarick', studio: 'Recipe Studio — Rasarick', tools: 'Kitchen Calculators — Rasarick', learn: 'Learn — Rasarick', about: 'About & Safety — Rasarick', i: 'Entry — Rasarick' };
    let title = titles[section] || titles[''];
    if (section === 'i') { const c = BY().get(route.parts[1]); if (c) title = c.name + ' — Rasarick'; }
    document.title = title;
  }, [route]); // eslint-disable-line react-hooks/exhaustive-deps

  const palResults = useMemo(() => {
    if (!palOpen) return [];
    const q = norm(palQ.trim());
    const catalog = CAT();
    if (!q) return catalog.filter((c) => c.core).slice(0, 8);
    const hay = ensureHay();
    const out = [];
    for (let i = 0; i < catalog.length && out.length < 12; i++) if (hay[i].includes(q)) out.push(catalog[i]);
    return out;
  }, [palOpen, palQ]);

  const navPath = section === 'i' ? '/explore' : '/' + section;
  const brandMark = (
    <svg className="brand-mark" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFB020" /><stop offset="1" stopColor="#E85D04" /></linearGradient></defs><rect width="64" height="64" rx="14" fill="url(#lg)" /><path d="M14 44 Q32 18 50 44" stroke="white" strokeWidth="5" fill="none" strokeLinecap="round" /><path d="M10 50 L54 50" stroke="white" strokeWidth="5" strokeLinecap="round" /></svg>
  );

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">Skip to content</a>
      <aside className={'sidebar' + (navOpen ? ' open' : '')} aria-label="Primary">
        <a className="brand" href="#/" onClick={() => setNavOpen(false)}>
          {brandMark}
          <span><span className="brand-name">Rasarick</span><br /><span className="brand-tag">FnB encyclopedia<br />&amp; Recipe Studio</span></span>
        </a>
        <button type="button" className="btn btn-sm" onClick={() => setPalOpen(true)} aria-label="Search ingredients (Control K)">
          ⌕ Search ingredients <span className="kbd" style={{ marginLeft: 'auto' }}>{navigator.platform && navigator.platform.includes('Mac') ? '⌘K' : 'Ctrl K'}</span>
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
          <a className="brand" href="#/">{brandMark}<span className="brand-name">Rasarick</span></a>
          <button type="button" className="btn btn-sm" style={{ marginLeft: 'auto' }} onClick={() => setPalOpen(true)}>⌕ Search</button>
        </header>

        <main className="page" id="main" tabIndex="-1">
          {section === '' && <Home />}
          {section === 'explore' && <Explore query={route.query} key={route.path} />}
          {section === 'i' && <Article slug={route.parts[1]} key={route.parts[1]} onToast={setToast} />}
          {section === 'studio' && (
            <Suspense fallback={<div className="chart-empty">Loading Recipe Studio…</div>}>
              <Studio bySlug={BY()} catalog={CAT()} query={route.query} key={'studio:' + (route.query.p || route.query.preset || route.query.add || '')} onToast={setToast} IntensityDots={IntensityDots} />
            </Suspense>
          )}
          {section === 'tools' && <Tools query={{ ...route.query, t: route.query.t || route.parts[1] }} />}
          {section === 'learn' && <Learn />}
          {section === 'about' && <About />}
          {!['', 'explore', 'i', 'studio', 'tools', 'learn', 'about'].includes(section) && (
            <div className="chart-empty"><h2>Page not found</h2><p>That page does not exist in Rasarick.</p><a className="btn btn-primary" href="#/">Go home</a></div>
          )}
        </main>

        <footer className="footer">
          <b style={{ color: 'var(--text)' }}>Rasarick — educational simulation.</b> {SHORT_DISCLAIMER} Verify allergens, temperatures, and prices with official/label sources before cooking or selling food. · <a href="#/about">About &amp; safety</a>
        </footer>
      </div>

      {palOpen && (
        <div className="palette-overlay" onClick={() => setPalOpen(false)} role="presentation">
          <div className="palette-box glass" role="dialog" aria-modal="true" aria-label="Search ingredients" onClick={(e) => e.stopPropagation()}>
            <label className="search-field"><span aria-hidden="true">⌕</span>
              <input autoFocus type="search" value={palQ} onChange={(e) => setPalQ(e.target.value)} placeholder="Jump to an ingredient or dish… (chili, rendang, salmon)" aria-label="Search ingredients" />
              <span className="kbd">esc</span>
            </label>
            <div className="palette-results">
              {palResults.map((c) => (
                <a key={c.slug} className="inst-row" style={{ marginBottom: 0 }} href={'#/i/' + c.slug} onClick={() => setPalOpen(false)}>
                  <span className="ticker-badge">{c.code}</span>
                  <span className="main"><span className="nm">{c.name}</span><span className="sb">{c.cat} · {c.sector}</span></span>
                  <IntensityDots level={c.risk || 1} />
                </a>
              ))}
              {!palResults.length && <p className="muted small">No matches. Try chicken, chili, or rendang.</p>}
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast" role="status" aria-live="polite">{toast}</div>}
    </div>
  );
}
