import '../logic.js';
import '../data.js';
import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { LineChart } from './charts.jsx';
import { renderInstrumentSvg } from './instrument-art.js';

const Studio = lazy(() => import('./Studio.jsx'));
const L = window.MedLogic;
const D = window.MedData;
let _cat = null, _bySlug = null, _hay = null;
function CAT() {
  if (!_cat) { _cat = D.catalog(); _bySlug = new Map(_cat.map((c) => [c.slug, c])); }
  return _cat;
}
function BY() { CAT(); return _bySlug; }
function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
function ensureHay() {
  if (_hay) return _hay;
  _hay = CAT().map((c) => norm(c.name + ' ' + c.code + ' ' + (c.sector || '') + ' ' + c.cat + ' ' + (c.system || '')));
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
  { path: '/', label: 'Home', icon: '⌂', color: '#4F7CFF' },
  { path: '/explore', label: 'Explore', icon: '⌕', color: '#00C2A8' },
  { path: '/studio', label: 'Case Studio', icon: '◧', color: '#FFB020' },
  { path: '/tools', label: 'Calculators', icon: '%', color: '#64B5F6' },
  { path: '/learn', label: 'Learn', icon: '▦', color: '#B388FF' },
  { path: '/about', label: 'About & Safety', icon: 'i', color: '#E6455A' }
];
const SHORT_DISCLAIMER = 'EDUCATION ONLY — not medical advice, diagnosis, or prescribing guidance. Verify every dose and decision in current local formularies/guidelines with qualified clinicians. In an emergency, call emergency services.';

function InstrumentArt({ inst, hero }) {
  const html = useMemo(() => renderInstrumentSvg(inst, { width: 560, height: hero ? 200 : 140 }), [inst.slug]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className={hero ? 'art-hero' : 'art-thumb'} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />;
}
function coreBySlug(slug) { return D.CORE.find((c) => c.slug === slug); }
function systemLabel(c) { return c.system || c.classKey || c.sector || ''; }

function Home() {
  const [goal, setGoal] = useState('');
  const countsByCat = useMemo(() => D.catalogCountsByCat(), []);
  const flagship = ['paracetamol', 'amlodipine', 'metformin', 'salbutamol', 'warfarin', 'asthma', 'case-fever', 'creatinine'].map(coreBySlug).filter(Boolean);
  const goals = [
    { id: 'vitals', title: 'Vitals & dose math', body: 'BMI, BSA, CrCl and mg/kg drills with guardrails.', preset: 'fever-child' },
    { id: 'polypharmacy', title: 'Polypharmacy review', body: 'Interaction and renal checks on a real-feeling drug list.', preset: 'hypertension-polypharmacy' },
    { id: 'risk', title: 'NSAID risk audit', body: 'CKD + diabetes + ibuprofen: find every caution.', preset: 'diabetes-nsaid-risk' }
  ];
  return (
    <div className="view home-view">
      <section className="hero">
        <div className="hero-kicker">Medical encyclopedia · Clinical case studio</div>
        <h1>Every drug.<br /><span className="grad">Every red flag. Practiced safely.</span></h1>
        <p className="hero-lead">
          Study common medicines, conditions, and labs — then rehearse reasoning on simulated cases
          with calculators and interaction checks. Education only, never a substitute for clinical care.
        </p>
        <div className="hero-cta">
          <a className="btn btn-primary hero-btn-lg" href="#/studio">▶ Open Case Studio</a>
          <a className="btn hero-btn-lg" href="#/explore">Explore {D.catalogCount().toLocaleString()} Entries</a>
        </div>
        <p className="hero-note">Education only · Simulated cases · Verify in formularies</p>
      </section>

      <div className="sec-head"><h2>Start with a drill</h2><span className="sub">Loads a simulated case preset — patient values included</span></div>
      <div className="goal-picker" role="group" aria-label="Choose a starting drill">
        {goals.map((g) => (
          <button key={g.id} type="button" className={'glass goal-card' + (goal === g.id ? ' on' : '')} onClick={() => setGoal(g.id)} aria-pressed={goal === g.id}>
            <h3>{g.title}</h3><p>{g.body}</p>
          </button>
        ))}
      </div>
      {goal && (
        <p style={{ marginTop: 12 }}>
          <a className="btn btn-primary" href={'#/studio?preset=' + goals.find((g) => g.id === goal).preset}>Load in Case Studio →</a>
        </p>
      )}

      <div className="stats-row" role="list" aria-label="Catalog highlights">
        <div className="stat glass" role="listitem"><b>{D.catalogCount().toLocaleString()}</b><span>Catalog Entries</span></div>
        <div className="stat glass" role="listitem"><b>{D.CORE.length}</b><span>Core Articles</span></div>
        <div className="stat glass" role="listitem"><b>{D.PRESETS.length}</b><span>Case Presets</span></div>
        <div className="stat glass" role="listitem"><b>{D.INTERACTIONS.length}</b><span>Curated Interactions</span></div>
      </div>

      <div className="sec-head"><h2>Browse by Type</h2><span className="sub">Cases are simulated; labs show age/sex reference variants</span><a href="#/explore">Open full catalog →</a></div>
      <div className="fam-grid">
        {D.CATEGORIES.map((cat) => {
          const meta = D.CATEGORY_META[cat] || {};
          return (
            <button key={cat} type="button" className="glass fam-card" onClick={() => go('/explore?cat=' + encodeURIComponent(cat))}>
              <div className="fam-top"><span className="fam-ic" style={{ background: meta.color }}>{meta.icon === 'pill' ? '⬭' : meta.icon === 'stetho' ? '♡' : meta.icon === 'flask' ? '⚗' : '☺'}</span><span className="fam-cnt">{(countsByCat[cat] || 0).toLocaleString()} entries</span></div>
              <h3>{cat}</h3><p>{meta.blurb}</p>
            </button>
          );
        })}
      </div>

      <div className="sec-head"><h2>Flagship Articles</h2><span className="sub">Core drugs, conditions, labs and cases</span><a href="#/explore">All entries →</a></div>
      <div className="card-grid">
        {flagship.map((c) => (
          <a key={c.slug} className="glass inst-card" href={'#/i/' + c.slug}>
            <InstrumentArt inst={c} />
            <div className="inst-top"><span className="ticker-badge">{c.code}</span><span className="badge">{systemLabel(c)}</span></div>
            <h4>{c.name}</h4><p>{c.summary}</p>
            <span className="small" style={{ fontWeight: 700, color: (D.CATEGORY_META[c.cat] || {}).color }}>{c.cat}</span>
          </a>
        ))}
      </div>

      <div className="sec-head"><h2>Case Presets</h2><span className="sub">Simulated patients with drug lists to audit</span><a href="#/learn">Learn first →</a></div>
      <div className="card-grid">
        {D.PRESETS.map((p) => (
          <a key={p.id} className="glass preset-card" href={'#/studio?preset=' + p.id}>
            <span className="badge">Simulated case</span>
            <h4>{p.title}</h4><p>{p.desc}</p>
            <span style={{ fontWeight: 700, fontSize: 13 }}>Load in Case Studio →</span>
          </a>
        ))}
      </div>

      <div className="disclaimer" style={{ marginTop: 26 }}><b>Safety first:</b> {SHORT_DISCLAIMER}</div>
    </div>
  );
}

const EXPLORE_GUIDES = [
  { id: 'drugs', label: 'Drug Core', desc: '54 curated medicines', apply: { cat: 'Drugs', system: '' } },
  { id: 'cases', label: 'Practice Cases', desc: '11,520 simulated vignettes', apply: { cat: 'Practice Cases', system: '' } },
  { id: 'labs', label: 'Lab Reference', desc: 'Age/sex range variants', apply: { cat: 'Lab Tests', system: '' } },
  { id: 'cardio', label: 'Cardiovascular', desc: 'Heart and blood pressure set', apply: { cat: '', system: 'cardiovascular' } }
];

function Explore({ query }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState(query && query.cat ? decodeURIComponent(query.cat) : '');
  const [system, setSystem] = useState('');
  const [sort, setSort] = useState('core');
  const [coreOnly, setCoreOnly] = useState(false);
  const [scrollTop, setScrollTop] = useState(0);
  const vpRef = useRef(null);
  const [previewSlug, setPreviewSlug] = useState('paracetamol');

  useEffect(() => { if (query && query.cat) setCat(decodeURIComponent(query.cat)); }, [query && query.cat]); // eslint-disable-line
  useEffect(() => { setScrollTop(0); if (vpRef.current) vpRef.current.scrollTop = 0; }, [q, cat, system, sort, coreOnly]);

  const systems = useMemo(() => {
    const seen = {};
    D.CORE.forEach((c) => { const s = systemLabel(c); if (s) seen[s] = true; });
    return Object.keys(seen).sort();
  }, []);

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
      if (system && systemLabel(c) !== system) return false;
      if (coreOnly && !c.core) return false;
      return true;
    });
    const by = {
      core: (a, b) => (b.core ? 1 : 0) - (a.core ? 1 : 0) || a.name.localeCompare(b.name),
      az: (a, b) => a.name.localeCompare(b.name)
    };
    return out.slice().sort(by[sort] || by.core);
  }, [q, cat, system, sort, coreOnly]);

  const counts = D.catalogCountsByCat();
  const ROW_STEP = 76;
  const vStart = Math.max(0, Math.floor(scrollTop / ROW_STEP) - 4);
  const vEnd = Math.min(list.length, vStart + Math.ceil(648 / ROW_STEP) + 10);
  const preview = BY().get(previewSlug) || list[0];
  const clearAll = () => { setQ(''); setCat(''); setSystem(''); setCoreOnly(false); setSort('core'); };
  const applyGuide = (g) => { setQ(''); setCat(g.apply.cat || ''); setSystem(g.apply.system || ''); setCoreOnly(false); };

  return (
    <div className="view">
      <h1 style={{ margin: '0 0 6px', fontSize: 32, letterSpacing: '-.02em' }}>Medical Catalog</h1>
      <p className="muted" style={{ marginTop: 0 }}>Browse {D.catalogCount().toLocaleString()} entries. Practice cases are simulations — always labelled (simulated).</p>
      <nav className="chip-row" aria-label="Types" style={{ margin: '14px 0' }}>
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
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by name, code, system… (paracetamol, asthma, creatinine)" aria-label="Search medical catalog" />
          {q && <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => setQ('')} aria-label="Clear search">×</button>}
        </label>
        <select className="sel" value={system} onChange={(e) => setSystem(e.target.value)} aria-label="Body system">
          <option value="">All systems</option>
          {systems.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="sel" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort order">
          <option value="core">Core first</option><option value="az">Name A–Z</option>
        </select>
        <button type="button" className={'chip' + (coreOnly ? ' on' : '')} onClick={() => setCoreOnly(!coreOnly)} aria-pressed={coreOnly}>★ Core ({D.CORE.length})</button>
        <span className="badge">{list.length.toLocaleString()} matching</span>
      </div>

      <div className="exp-layout">
        <div>
          <div className="vp-head">
            <span>{list.length ? `Showing ${vStart + 1}–${vEnd} of ${list.length.toLocaleString()}` : '0 results'}</span>
            <span>Virtualized · hover for Quick Look · click to open</span>
          </div>
          <div className="vp" ref={vpRef} tabIndex={0} role="listbox" aria-label="Medical entries — windowed results" aria-rowcount={list.length}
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
                    <span className="main"><span className="nm">{c.name}</span><span className="sb">{systemLabel(c)} · {c.cat}{c.isModelVariant ? ' · simulated variant' : ''}</span></span>
                    <span className="badge">{c.cat === 'Practice Cases' ? 'SIM' : c.cat}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>
          {!list.length && (
            <div className="chart-empty" style={{ marginTop: 12 }}><b>No entries match.</b><p>Try a broader search.</p>
              <button type="button" className="btn btn-sm btn-primary" onClick={clearAll}>Reset all filters</button></div>
          )}
        </div>

        {preview && (
          <aside className="glass quicklook" aria-label="Quick look">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="ticker-badge">{preview.code}</span>
              {preview.isModelVariant && <span className="badge badge-model">Simulated variant</span>}
            </div>
            <h3>{preview.name}</h3>
            <InstrumentArt inst={preview} hero />
            <p>{preview.summary}</p>
            <dl style={{ margin: 0 }}>
              <div className="spec-mini"><dt>Type</dt><dd>{preview.cat}</dd></div>
              <div className="spec-mini"><dt>System</dt><dd>{systemLabel(preview)}</dd></div>
              {preview.doseNote && <div className="spec-mini"><dt>Dose note</dt><dd style={{ maxWidth: 180 }}>{preview.doseNote}</dd></div>}
              {preview.labRange && <div className="spec-mini"><dt>Reference</dt><dd style={{ maxWidth: 180 }}>{preview.labRange} {preview.currency}</dd></div>}
              {preview.patient && <div className="spec-mini"><dt>Patient</dt><dd>{preview.patient.ageGroup} · {preview.patient.sex} · Scr {preview.patient.scrMgDl}</dd></div>}
            </dl>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
              <a className="btn btn-primary btn-sm" href={'#/i/' + preview.slug}>Open article</a>
              {preview.cat === 'Practice Cases'
                ? <a className="btn btn-sm" href={'#/studio?case=' + preview.slug}>Load in Case Studio</a>
                : <a className="btn btn-sm" href={'#/studio?add=' + preview.slug}>Add to Case Studio</a>}
            </div>
          </aside>
        )}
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

function Article({ slug, onToast }) {
  const bySlug = BY();
  const c = bySlug.get(slug);
  const [weightKg, setWeightKg] = useState(20);
  const [activeSection, setActiveSection] = useState('overview');
  useEffect(() => {
    if (!c) return undefined;
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) setActiveSection(en.target.id.replace('art-', '')); });
    }, { rootMargin: '-35% 0px -55% 0px' });
    ['overview', 'details', 'minisim', 'risks', 'suitability'].forEach((id) => { const el = document.getElementById('art-' + id); if (el) obs.observe(el); });
    return () => obs.disconnect();
  }, [slug]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!c) {
    return <div className="view"><div className="chart-empty"><h2>Entry not found</h2><p>“{slug}” is not in the catalog.</p><a className="btn btn-primary" href="#/explore">Back to Explore</a></div></div>;
  }
  const interactions = c.cat === 'Drugs' ? D.INTERACTIONS.filter((p) => p.a === c.slug || p.b === c.slug) : [];
  const labVariants = c.cat === 'Lab Tests' && c.core ? CAT().filter((x) => x.familySlug === c.slug) : [];
  const similar = CAT().filter((x) => x.cat === c.cat && x.slug !== c.slug && x.core).slice(0, 4);
  const toc = [['overview', 'Overview'], ['details', 'Details'], ...(interactions.length ? [['minisim', 'Interactions']] : []), ['risks', 'Cautions & red flags'], ['suitability', 'Learning points']];
  const doseRange = c.perKg ? [L.doseMgPerKg(weightKg, c.perKg[0]), L.doseMgPerKg(weightKg, c.perKg[1])] : null;
  return (
    <div className="view">
      <nav className="crumbs" aria-label="Breadcrumb"><a href="#/explore">Explore</a> › {c.cat} › <span>{c.code}</span></nav>
      <div className="article-layout">
        <article className="article-body" id="art-overview">
          <InstrumentArt inst={c} hero />
          {c.generated && c.familySlug && bySlug.get(c.familySlug) && (
            <p className="small muted" style={{ margin: '10px 0 0' }}>Variant of <a href={'#/i/' + c.familySlug}>{bySlug.get(c.familySlug).name}</a> — simulated/parameterized entry, education only.</p>
          )}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 12 }}>
            <span className="ticker-badge">{c.code}</span>
            <span className="badge">{systemLabel(c)}</span>
            {c.isModelVariant && <span className="badge badge-model">{c.cat === 'Practice Cases' ? 'Simulated case' : 'Model variant'}</span>}
            {c.core && <span className="badge">Core article</span>}
          </div>
          <h1 className="article-title">{c.name}</h1>
          <p className="small muted">{SHORT_DISCLAIMER}</p>
          <p className="article-lead">{c.summary}</p>
          {c.lead && c.lead !== c.summary && <p style={{ lineHeight: 1.7, color: 'var(--text-2)', fontSize: 15.5 }}>{c.lead}</p>}
          {c.cat === 'Practice Cases' && c.patient && (
            <div className="disclaimer" id="art-details" style={{ marginTop: 14 }}>
              <b>Simulated patient:</b> {c.patient.ageGroup} · {c.patient.sex} · {c.patient.weightKg} kg · {c.patient.heightCm} cm · comorbidity: {c.patient.comorbidity} · severity: {c.patient.severity} · Scr {c.patient.scrMgDl} mg/dL.<br />
              <span className="muted">This vignette was generated for practice. It is not a real patient and carries no diagnosis or treatment recommendation.</span>
            </div>
          )}
          {c.cat === 'Lab Tests' && (
            <div id="art-details" style={{ marginTop: 6 }}>
              <h2>Reference range{labVariants.length ? 's' : ''}</h2>
              <p>Core adult reference: <b>{c.adultRange || c.specs[1] && c.specs[1][1] || '—'} {c.currency}</b>. {c.labNote || ''}</p>
              {labVariants.length > 0 && (
                <table className="data-table"><thead><tr><th>Age group</th><th>Sex</th><th>Reference</th></tr></thead>
                  <tbody>{labVariants.map((v) => <tr key={v.slug}><td>{v.ageGroup}</td><td>{v.sex}</td><td><a href={'#/i/' + v.slug}>{v.labRange} {v.currency}</a></td></tr>)}</tbody>
                </table>
              )}
            </div>
          )}

          {c.perKg && (
            <div id="art-minisim">
              <h2>Try it: weight-based dose range</h2>
              <p className="small muted">Teaching calculation only — confirm drug, indication, route, and max dose in the current formulary before any clinical use.</p>
              <SliderField label="Body weight (kg)" value={weightKg} min={3} max={120} step={1} onChange={setWeightKg} format={(v) => v + ' kg'} />
              {doseRange && (
                <div className="sim-readout" aria-live="polite">
                  {c.perKg[0]}–{c.perKg[1]} mg/kg × {weightKg} kg = <b>{Math.round(doseRange[0])}–{Math.round(doseRange[1])} mg per dose</b> (typical range — verify maxima/intervals in formulary)
                </div>
              )}
            </div>
          )}

          {interactions.length > 0 && (
            <div id={c.perKg ? undefined : 'art-minisim'}>
              <h2 id={c.perKg ? 'art-interactions' : 'art-minisim'}>Curated interactions</h2>
              {interactions.map((p, i) => {
                const other = bySlug.get(p.a === c.slug ? p.b : p.a);
                return (
                  <div className="mini-card glass" key={i} style={{ marginBottom: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                      <b>{other ? <a href={'#/i/' + other.slug}>{other.name}</a> : p.a + '/' + p.b}</b>
                      <span className={'badge' + (p.severity === 'major' ? ' badge-model' : '')}>{p.severity}</span>
                    </div>
                    <p className="small muted" style={{ margin: '6px 0 0' }}>{p.note}</p>
                  </div>
                );
              })}
              <p className="small muted">Absence of a pair here is NOT evidence of safety — check the full interaction resources for any drug list.</p>
            </div>
          )}

          <h2 id="art-risks">How to think about it</h2>
          {c.how && <p>{c.how}</p>}
          <div className="two-col">
            <div className="mini-card glass"><h3>Key points</h3><ul>{(c.pros || []).map((x, i) => <li key={i}>{x}</li>)}{!(c.pros || []).length && <li>See the summary above.</li>}</ul></div>
            <div className="mini-card glass"><h3>Cautions / red flags</h3><ul>{((c.redFlags && c.redFlags.length ? c.redFlags : c.keyRisks) || []).map((x, i) => <li key={i}>{x}</li>)}{!((c.redFlags && c.redFlags.length ? c.redFlags : c.keyRisks) || []).length && <li>General caution applies — verify in formulary.</li>}</ul></div>
          </div>

          <h2 id="art-suitability">Learning points</h2>
          {c.learningPoints ? (
            <ul>{c.learningPoints.map((x, i) => <li key={i}>{x}</li>)}</ul>
          ) : (
            <p>{c.suitableFor || 'Use this article for study and case practice. Clinical decisions require current guidelines and qualified supervision.'}</p>
          )}
          <div className="disclaimer">
            <b>Dose note:</b> {c.doseNote || 'See formulary.'}<br />
            <b>Pregnancy/allergy:</b> always verify — never rely on memory. When in doubt, stop and ask a pharmacist or senior clinician.
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
            {c.cat === 'Practice Cases'
              ? <a className="btn btn-primary" href={'#/studio?case=' + c.slug}>Load case in Case Studio</a>
              : <a className="btn btn-primary" href={'#/studio?add=' + c.slug}>Add to Case Studio</a>}
            <button type="button" className="btn" onClick={() => {
              const text = [c.code + ' — ' + c.name, 'Type: ' + c.cat, 'System: ' + systemLabel(c), ...fullSpecs(c).map((s) => s[0] + ': ' + s[1])].join('\n');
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
                    <div className="inst-top"><span className="ticker-badge">{s.code}</span><span className="badge">{systemLabel(s)}</span></div>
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
          <aside className="glass infobox" aria-label="Fact box">
            <h3>Fact box</h3>
            <dl style={{ margin: 0 }}>
              <div className="spec-mini"><dt>Code</dt><dd className="mono">{c.code}</dd></div>
              <div className="spec-mini"><dt>Type</dt><dd>{c.cat}</dd></div>
              <div className="spec-mini"><dt>System</dt><dd>{systemLabel(c)}</dd></div>
              {c.ageGroup && <div className="spec-mini"><dt>Age group</dt><dd>{c.ageGroup}</dd></div>}
              {c.sex && <div className="spec-mini"><dt>Sex (simulated)</dt><dd>{c.sex}</dd></div>}
              {c.labRange && <div className="spec-mini"><dt>Reference</dt><dd style={{ maxWidth: 170 }}>{c.labRange} {c.currency}</dd></div>}
              {fullSpecs(c).map((s, i) => <div className="spec-mini" key={i}><dt>{s[0]}</dt><dd style={{ maxWidth: 170 }}>{s[1]}</dd></div>)}
              <div className="spec-mini"><dt>Data policy</dt><dd>Educational — verify formulary</dd></div>
            </dl>
            <p className="small muted" style={{ marginBottom: 0 }}>Doses and ranges must be verified in current local formularies/guidelines and laboratory reports before any clinical use.</p>
          </aside>
        </div>
      </div>
    </div>
  );
}

function CalcVitals() {
  const [weight, setWeight] = useState(70);
  const [heightCm, setHeightCm] = useState(172);
  const [sbp, setSbp] = useState(120);
  const [dbp, setDbp] = useState(80);
  const [na, setNa] = useState(140);
  const [cl, setCl] = useState(100);
  const [hco3, setHco3] = useState(24);
  const b = L.bmi(weight, heightCm / 100);
  return (
    <div>
      <p className="muted">Bedside teaching formulas. MAP = DBP + (SBP−DBP)/3. Anion gap = Na − (Cl + HCO3).</p>
      <SliderField label="Weight (kg)" value={weight} min={3} max={180} step={1} onChange={setWeight} format={(v) => v + ' kg'} />
      <SliderField label="Height (cm)" value={heightCm} min={80} max={220} step={1} onChange={setHeightCm} format={(v) => v + ' cm'} />
      <SliderField label="Systolic BP (mmHg)" value={sbp} min={60} max={220} step={1} onChange={setSbp} format={(v) => String(v)} />
      <SliderField label="Diastolic BP (mmHg)" value={dbp} min={30} max={140} step={1} onChange={setDbp} format={(v) => String(v)} />
      <SliderField label="Sodium (mmol/L)" value={na} min={110} max={160} step={1} onChange={setNa} format={(v) => String(v)} />
      <SliderField label="Chloride (mmol/L)" value={cl} min={80} max={120} step={1} onChange={setCl} format={(v) => String(v)} />
      <SliderField label="Bicarbonate (mmol/L)" value={hco3} min={5} max={40} step={1} onChange={setHco3} format={(v) => String(v)} />
      <MetricTiles items={[
        { label: 'BMI', value: b == null ? '—' : L.fmtNum(b, 1), sub: L.bmiCategory(b) || '' },
        { label: 'BSA (Mosteller)', value: L.bsaMosteller(weight, heightCm) == null ? '—' : L.fmtNum(L.bsaMosteller(weight, heightCm), 2) + ' m²' },
        { label: 'MAP', value: L.fmtNum(L.mapCalc(sbp, dbp), 0) + ' mmHg' },
        { label: 'Anion gap', value: L.fmtNum(L.anionGap(na, cl, hco3), 0) + ' mmol/L' }
      ]} />}
    </div>
  );
}
function CalcRenal() {
  const [age, setAge] = useState(65);
  const [sex, setSex] = useState('male');
  const [weight, setWeight] = useState(70);
  const [scr, setScr] = useState(1.2);
  const cr = L.crCl(age, sex, weight, scr);
  const eg = L.eGFR2021(age, sex, scr);
  const band = L.renalDoseBand(cr);
  return (
    <div>
      <p className="muted">Cockcroft-Gault CrCl (ml/min) and CKD-EPI 2021 eGFR (ml/min/1.73m²) teaching estimates. Drug labels specify which estimate they require.</p>
      <SliderField label="Age (years)" value={age} min={1} max={100} step={1} onChange={setAge} format={(v) => String(v)} />
      <div className="ctl-row"><label htmlFor="renal-sex">Sex</label>
        <select id="renal-sex" className="sel" value={sex} onChange={(e) => setSex(e.target.value)}><option value="male">Male</option><option value="female">Female</option></select><output>{sex}</output></div>
      <SliderField label="Weight (kg)" value={weight} min={3} max={180} step={1} onChange={setWeight} format={(v) => v + ' kg'} />
      <SliderField label="Creatinine (mg/dL)" value={scr} min={0.2} max={8} step={0.1} onChange={setScr} format={(v) => L.fmtNum(v, 1)} />
      <MetricTiles items={[
        { label: 'CrCl (Cockcroft-Gault)', value: cr == null ? '—' : L.fmtNum(cr, 0) + ' ml/min' },
        { label: 'eGFR (CKD-EPI 2021)', value: eg == null ? '—' : L.fmtNum(eg, 0) },
        { label: 'Generic renal band', value: band ? band.band : '—', sub: band ? band.label : '' }
      ]} />}
      <p className="small muted">Bands are teaching aids only — renal dose adjustment is drug-specific. Check the label/formulary.</p>
    </div>
  );
}
function CalcDosing() {
  const [weight, setWeight] = useState(20);
  const [mgPerKg, setMgPerKg] = useState(15);
  const [perDose, setPerDose] = useState(300);
  const [dosesPerDay, setDosesPerDay] = useState(4);
  const [cap, setCap] = useState(4000);
  const [volume, setVolume] = useState(1000);
  const [hours, setHours] = useState(8);
  const dose = L.doseMgPerKg(weight, mgPerKg);
  const capCheck = L.doseCapCheck(perDose, dosesPerDay, cap);
  return (
    <div>
      <p className="muted">Dose = weight × mg/kg. Always compare the daily total with the drug-specific maximum — the cap check below is generic arithmetic, not a prescribing rule.</p>
      <SliderField label="Weight (kg)" value={weight} min={3} max={150} step={1} onChange={setWeight} format={(v) => v + ' kg'} />
      <SliderField label="Dose (mg/kg)" value={mgPerKg} min={1} max={40} step={1} onChange={setMgPerKg} format={(v) => v + ' mg/kg'} />
      <SliderField label="Per-dose amount (mg)" value={perDose} min={10} max={2000} step={10} onChange={setPerDose} format={(v) => v + ' mg'} />
      <SliderField label="Doses per day" value={dosesPerDay} min={1} max={8} step={1} onChange={setDosesPerDay} format={(v) => String(v)} />
      <SliderField label="Max daily cap (mg)" value={cap} min={100} max={8000} step={100} onChange={setCap} format={(v) => v + ' mg'} />
      <SliderField label="Infusion volume (ml)" value={volume} min={50} max={3000} step={50} onChange={setVolume} format={(v) => v + ' ml'} />
      <SliderField label="Duration (hours)" value={hours} min={1} max={48} step={1} onChange={setHours} format={(v) => v + ' h'} />
      <MetricTiles items={[
        { label: 'Weight-based dose', value: dose == null ? '—' : Math.round(dose) + ' mg' },
        { label: 'Daily total', value: capCheck ? Math.round(capCheck.totalMg) + ' mg' : '—', sub: capCheck && !capCheck.withinCap ? 'EXCEEDS cap by ' + Math.round(capCheck.excessMg) + ' mg' : 'within entered cap' },
        { label: 'Drip rate', value: L.fmtNum(L.dripRateMlPerHour(volume, hours), 0) + ' ml/h', sub: L.fmtNum(L.dripRateMicrodropsPerMin(volume, hours, 60), 0) + ' microdrops/min (60/ml set)' }
      ]} />}
    </div>
  );
}
function CalcInteractions() {
  const drugs = D.DRUGS;
  const [a, setA] = useState('warfarin');
  const [b, setB] = useState('ibuprofen');
  const hits = L.checkInteractions([a, b], D.INTERACTIONS) || [];
  return (
    <div>
      <p className="muted">Curated teaching pairs only. “No pair found” means <b>not in this short list</b> — never proof a combination is safe. Check a full interaction database for real decisions.</p>
      <div className="ctl-row"><label htmlFor="int-a">Drug A</label>
        <select id="int-a" className="sel" value={a} onChange={(e) => setA(e.target.value)}>{drugs.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}</select><output>{a}</output></div>
      <div className="ctl-row"><label htmlFor="int-b">Drug B</label>
        <select id="int-b" className="sel" value={b} onChange={(e) => setB(e.target.value)}>{drugs.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}</select><output>{b}</output></div>
      {hits.length ? hits.map((p, i) => (
        <div className="disclaimer" key={i} style={{ marginTop: 10 }}><b>{p.severity}:</b> {p.note}</div>
      )) : (
        <div className="disclaimer" style={{ marginTop: 10 }}>No curated pair for this combination in Medimarick&rsquo;s teaching list ({D.INTERACTIONS.length} pairs). Absence is not safety — check a full interaction resource.</div>
      )}
    </div>
  );
}
const TOOLS = [
  { id: 'vitals', label: 'BMI · BSA · MAP · AG', Comp: CalcVitals },
  { id: 'renal', label: 'CrCl · eGFR', Comp: CalcRenal },
  { id: 'dosing', label: 'Dose · Cap · Drip', Comp: CalcDosing },
  { id: 'interactions', label: 'Interactions', Comp: CalcInteractions }
];
function Tools({ query }) {
  const wanted = query && TOOLS.some((t) => t.id === query.t) ? query.t : 'vitals';
  const [tab, setTab] = useState(wanted);
  useEffect(() => { setTab(wanted); }, [wanted]);
  const Active = (TOOLS.find((t) => t.id === tab) || TOOLS[0]).Comp;
  return (
    <div className="view">
      <h1 style={{ margin: '0 0 6px', fontSize: 32, letterSpacing: '-.02em' }}>Clinical Calculators</h1>
      <p className="muted" style={{ marginTop: 0 }}>{SHORT_DISCLAIMER}</p>
      <div className="chip-row" role="tablist" aria-label="Calculator tools" style={{ margin: '14px 0' }}>
        {TOOLS.map((t) => <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={'chip' + (tab === t.id ? ' on' : '')} onClick={() => setTab(t.id)}>{t.label}</button>)}
      </div>
      <section className="glass calc-card"><Active /></section>
      <div className="disclaimer" style={{ marginTop: 14 }}>Teaching formulas with simplified assumptions. Verify inputs (actual vs ideal body weight, fluid status, assay) and drug-specific guidance before any clinical application — these tools do not calculate doses for real patients.</div>
    </div>
  );
}

function Learn() {
  const toolHref = (tool) => tool === 'studio' ? '#/studio?preset=hypertension-polypharmacy' : '#/tools?t=' + tool;
  return (
    <div className="view">
      <h1 style={{ margin: '0 0 6px', fontSize: 32, letterSpacing: '-.02em' }}>Learn — Clinical Reasoning Track</h1>
      <p className="muted" style={{ marginTop: 0, maxWidth: 760, lineHeight: 1.6 }}>Eight lessons from ABCDE to SBAR, each tied to a calculator or the Case Studio. Education only — supervised practice is irreplaceable.</p>
      <div className="card-grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', marginTop: 18 }}>
        {D.LESSONS.map((l, i) => (
          <article className="glass lesson-card" key={l.id}>
            <span className="badge">Lesson {i + 1} · {l.minutes} min</span>
            <h3 style={{ marginTop: 10 }}>{l.title}</h3>
            <p style={{ margin: '0 0 8px' }}><b style={{ color: 'var(--text)' }}>Goal:</b> {l.goal}</p>
            <p>{l.body}</p>
            <a className="btn btn-sm" href={toolHref(l.tool)}>{l.tool === 'studio' ? 'Open Case Studio' : 'Open calculator'} →</a>
          </article>
        ))}
      </div>
      <div className="sec-head"><h2>Guided Drills</h2><span className="sub">Simulated cases in Case Studio</span></div>
      <div className="card-grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))' }}>
        {D.PROJECTS.map((p) => (
          <article className="glass project-card" key={p.id}>
            <span className="badge">{'★'.repeat(p.difficulty)}{'☆'.repeat(Math.max(0, 3 - p.difficulty))} · {p.time}</span>
            <h3 style={{ marginTop: 10 }}>{p.title}</h3>
            <p>{p.desc}</p>
            <ol>{p.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
            <a className="btn btn-sm btn-primary" href={'#/studio?preset=' + p.preset}>Load in Case Studio →</a>
          </article>
        ))}
      </div>
    </div>
  );
}

function About() {
  return (
    <div className="view" style={{ maxWidth: 820 }}>
      <h1 style={{ margin: '0 0 10px', fontSize: 32, letterSpacing: '-.02em' }}>About Medimarick</h1>
      <p style={{ lineHeight: 1.7, color: 'var(--text-2)' }}>
        <b style={{ color: 'var(--text)' }}>Goal:</b> Medimarick is the medicine sibling of Schemarick/RRich — a drug/condition/lab
        encyclopedia fused with a Case Studio where students safely rehearse reasoning, dose math, renal checks, and interaction screening on simulated patients.
      </p>
      <h2 style={{ fontSize: 20 }}>Safety boundaries</h2>
      <div className="disclaimer">
        <b>EDUCATION ONLY — not medical advice.</b> Nothing here diagnoses, prescribes, or doses a real patient.
        Doses/ranges are summarized teaching points that must be verified in current local formularies and guidelines
        (e.g. BPOM/FDA labels, Kemenkes/WHO guidance) with a licensed prescriber or pharmacist.
        Simulated cases are generated vignettes — not real patients. In a real emergency, call emergency services immediately.
        Interaction lists are short teaching sets; absence of a pair never means a combination is safe.
      </div>
      <h2 style={{ fontSize: 20 }}>Data honesty</h2>
      <p style={{ lineHeight: 1.7, color: 'var(--text-2)' }}>
        Drugs and conditions are curated real entities; lab variants are age/sex reference-range teaching entries;
        practice cases are explicitly simulated. No invented drug dose permutations are generated. Reference ranges are
        typical adult values — the reporting laboratory\u2019s intervals always win.
      </p>
    </div>
  );
}

export default function App() {
  const [route, setRoute] = useState(() => parseRoute());
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem('medimarick:theme') || document.documentElement.dataset.theme || 'dark'; } catch (e) { return 'dark'; } });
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
    try { localStorage.setItem('medimarick:theme', theme); } catch (e) { /* ignore */ }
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
    const titles = { '': 'Medimarick — Medical encyclopedia & case studio', explore: 'Explore Drugs, Conditions & Cases — Medimarick', studio: 'Case Studio — Medimarick', tools: 'Clinical Calculators — Medimarick', learn: 'Learn — Medimarick', about: 'About & Safety — Medimarick', i: 'Entry — Medimarick' };
    let title = titles[section] || titles[''];
    if (section === 'i') { const c = BY().get(route.parts[1]); if (c) title = c.name + ' — Medimarick'; }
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
    <svg className="brand-mark" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#00C2A8" /><stop offset="1" stopColor="#4F7CFF" /></linearGradient></defs><rect width="64" height="64" rx="14" fill="url(#lg)" /><path d="M28 14 L28 50 M22 32 L34 32" stroke="white" strokeWidth="6" strokeLinecap="round" /><path d="M40 20 L40 44 M34 32 L46 32" stroke="white" strokeWidth="6" strokeLinecap="round" opacity=".75" /></svg>
  );

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">Skip to content</a>
      <aside className={'sidebar' + (navOpen ? ' open' : '')} aria-label="Primary">
        <a className="brand" href="#/" onClick={() => setNavOpen(false)}>
          {brandMark}
          <span><span className="brand-name">Medimarick</span><br /><span className="brand-tag">Medical encyclopedia<br />&amp; Case Studio</span></span>
        </a>
        <button type="button" className="btn btn-sm" onClick={() => setPalOpen(true)} aria-label="Search catalog (Control K)">
          ⌕ Search catalog <span className="kbd" style={{ marginLeft: 'auto' }}>{navigator.platform && navigator.platform.includes('Mac') ? '⌘K' : 'Ctrl K'}</span>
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
          <a className="brand" href="#/">{brandMark}<span className="brand-name">Medimarick</span></a>
          <button type="button" className="btn btn-sm" style={{ marginLeft: 'auto' }} onClick={() => setPalOpen(true)}>⌕ Search</button>
        </header>

        <main className="page" id="main" tabIndex="-1">
          {section === '' && <Home />}
          {section === 'explore' && <Explore query={route.query} key={route.path} />}
          {section === 'i' && <Article slug={route.parts[1]} key={route.parts[1]} onToast={setToast} />}
          {section === 'studio' && (
            <Suspense fallback={<div className="chart-empty">Loading Case Studio…</div>}>
              <Studio bySlug={BY()} catalog={CAT()} query={route.query} key={'studio:' + (route.query.p || route.query.preset || route.query.case || route.query.add || '')} onToast={setToast} />
            </Suspense>
          )}
          {section === 'tools' && <Tools query={{ ...route.query, t: route.query.t || route.parts[1] }} />}
          {section === 'learn' && <Learn />}
          {section === 'about' && <About />}
          {!['', 'explore', 'i', 'studio', 'tools', 'learn', 'about'].includes(section) && (
            <div className="chart-empty"><h2>Page not found</h2><p>That page does not exist in Medimarick.</p><a className="btn btn-primary" href="#/">Go home</a></div>
          )}
        </main>

        <footer className="footer">
          <b style={{ color: 'var(--text)' }}>Medimarick — education only.</b> {SHORT_DISCLAIMER} Verify all clinical information in current formularies/guidelines. · <a href="#/about">About &amp; safety</a>
        </footer>
      </div>

      {palOpen && (
        <div className="palette-overlay" onClick={() => setPalOpen(false)} role="presentation">
          <div className="palette-box glass" role="dialog" aria-modal="true" aria-label="Search catalog" onClick={(e) => e.stopPropagation()}>
            <label className="search-field"><span aria-hidden="true">⌕</span>
              <input autoFocus type="search" value={palQ} onChange={(e) => setPalQ(e.target.value)} placeholder="Jump to a drug, condition, lab or case… (paracetamol, asthma)" aria-label="Search catalog" />
              <span className="kbd">esc</span>
            </label>
            <div className="palette-results">
              {palResults.map((c) => (
                <a key={c.slug} className="inst-row" style={{ marginBottom: 0 }} href={'#/i/' + c.slug} onClick={() => setPalOpen(false)}>
                  <span className="ticker-badge">{c.code}</span>
                  <span className="main"><span className="nm">{c.name}</span><span className="sb">{c.cat} · {systemLabel(c)}</span></span>
                  <span className="badge">{c.cat}</span>
                </a>
              ))}
              {!palResults.length && <p className="muted small">No matches. Try paracetamol or asthma.</p>}
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast" role="status" aria-live="polite">{toast}</div>}
    </div>
  );
}
