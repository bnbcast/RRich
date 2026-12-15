import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Donut, LineChart, colorFor } from './charts.jsx';

const L = window.FnBLogic;
const D = window.RRichData || window.FnBData;
const MAX_ITEMS = 10;
const LS_KEY = 'rasarick:studio:v1';
const NODE_W = 232, NODE_H = 108, VIEW_W = 940, VIEW_H = 540;

function gridPositions(items) {
  const pos = {};
  items.forEach((h, i) => { pos[h.slug] = { x: 34 + (i % 3) * 298, y: 36 + Math.floor(i / 3) * 162 }; });
  return pos;
}
function chainLinks(items) {
  const links = [];
  for (let i = 0; i + 1 < items.length; i++) links.push({ id: 'auto-' + items[i].slug + '-' + items[i + 1].slug, from: items[i].slug, to: items[i + 1].slug });
  return links;
}
function validItems(list, bySlug) {
  return Array.isArray(list) && list.length > 0 && list.every((h) => h && bySlug.get(h.slug) && isFinite(h.grams));
}
function initialState(query, bySlug) {
  const q = query || {};
  if (q.p) {
    try {
      const parsed = JSON.parse(decodeURIComponent(escape(atob(q.p))));
      const hs = parsed.holdings || parsed;
      if (validItems(hs, bySlug)) {
        const holdings = hs.slice(0, MAX_ITEMS).map((h) => ({ slug: h.slug, grams: Math.max(0, +h.grams) }));
        return { holdings, links: Array.isArray(parsed.links) ? parsed.links.filter((l) => bySlug.get(l.from) && bySlug.get(l.to)) : chainLinks(holdings), positions: parsed.positions && typeof parsed.positions === 'object' ? parsed.positions : gridPositions(holdings), presetId: '' };
      }
    } catch (e) { /* fall through */ }
  }
  if (q.preset) {
    const p = D.PRESETS.find((x) => x.id === q.preset);
    if (p) return { holdings: p.holdings.map((h) => ({ slug: h.slug, grams: h.grams })), links: chainLinks(p.holdings), positions: gridPositions(p.holdings), presetId: p.id };
  }
  if (q.add && bySlug.get(q.add)) return { holdings: [{ slug: q.add, grams: 150 }], links: [], positions: { [q.add]: { x: 340, y: 200 } }, presetId: '' };
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (validItems(s.holdings, bySlug)) {
        const holdings = s.holdings.slice(0, MAX_ITEMS).map((h) => ({ slug: h.slug, grams: Math.max(0, +h.grams) }));
        return { holdings, links: Array.isArray(s.links) ? s.links : chainLinks(holdings), positions: s.positions && typeof s.positions === 'object' ? s.positions : gridPositions(holdings), presetId: s.presetId || '' };
      }
    }
  } catch (e) { /* ignore */ }
  const p0 = D.PRESETS[0];
  return { holdings: p0.holdings.map((h) => ({ slug: h.slug, grams: h.grams })), links: chainLinks(p0.holdings), positions: gridPositions(p0.holdings), presetId: p0.id };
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
function trunc(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

export default function Studio({ catalog, bySlug, query, onToast, IntensityDots }) {
  const init = useMemo(() => initialState(query || {}, bySlug), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [holdings, setHoldings] = useState(init.holdings);
  const [links, setLinks] = useState(init.links);
  const [positions, setPositions] = useState(init.positions);
  const [presetId, setPresetId] = useState(init.presetId || '');
  const [palQuery, setPalQuery] = useState('');
  const [palCat, setPalCat] = useState('');
  const [selectedSlug, setSelectedSlug] = useState(init.holdings[0] ? init.holdings[0].slug : '');
  const [pendingFrom, setPendingFrom] = useState('');
  const [wireFrom, setWireFrom] = useState('');
  const [wireTo, setWireTo] = useState('');
  const [cam, setCam] = useState({ x: 0, y: 0, k: 1 });
  const [servings, setServings] = useState(2);
  const [cookTemp, setCookTemp] = useState(200);
  const [savedAt, setSavedAt] = useState('');
  const svgRef = useRef(null);
  const dragRef = useRef(null);
  const panRef = useRef(null);
  const undoStack = useRef([]);
  const redoStack = useRef([]);
  const [undoVer, setUndoVer] = useState(0);
  const gramsPushRef = useRef(0);

  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({ version: 1, presetId, holdings, links, positions }));
      setSavedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch (e) { /* ignore */ }
  }, [holdings, links, positions, presetId]);

  const snapshot = () => JSON.parse(JSON.stringify({ holdings, links, positions, presetId }));
  function pushUndo() {
    undoStack.current.push(snapshot());
    if (undoStack.current.length > 40) undoStack.current.shift();
    redoStack.current = [];
    setUndoVer((v) => v + 1);
  }
  function applySnap(s) {
    setHoldings(s.holdings); setLinks(s.links); setPositions(s.positions); setPresetId(s.presetId);
    setSelectedSlug((prev) => (s.holdings.some((h) => h.slug === prev) ? prev : (s.holdings[0] || {}).slug || ''));
  }
  function doUndo() {
    const prev = undoStack.current.pop();
    if (!prev) return;
    redoStack.current.push(snapshot());
    applySnap(prev); setUndoVer((v) => v + 1);
  }
  function doRedo() {
    const nxt = redoStack.current.pop();
    if (!nxt) return;
    undoStack.current.push(snapshot());
    applySnap(nxt); setUndoVer((v) => v + 1);
  }
  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape') { setPendingFrom(''); return; }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); doUndo(); }
      else if ((e.metaKey || e.ctrlKey) && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) { e.preventDefault(); doRedo(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [holdings, links, positions, presetId]); // eslint-disable-line react-hooks/exhaustive-deps

  const resolved = holdings.map((h) => ({ ...h, inst: bySlug.get(h.slug) })).filter((h) => h.inst && h.inst.nutrition);
  const totals = useMemo(() => L.recipeTotals(resolved.map((h) => ({
    grams: h.grams, kcal: h.inst.nutrition.kcal, protein: h.inst.nutrition.protein, fat: h.inst.nutrition.fat,
    carbs: h.inst.nutrition.carbs, sodiumMg: h.inst.nutrition.sodiumMg, costPer100g: h.inst.nutrition.costIDR
  })), servings), [holdings, servings]); // eslint-disable-line react-hooks/exhaustive-deps
  const tempCurve = useMemo(() => L.cookingTempCurve({ cookTempC: cookTemp, minutes: 60, ratePerMin: 0.045, targetCoreC: 75 }), [cookTemp]);

  const coreIngredients = useMemo(() => {
    const q = palQuery.trim().toLowerCase();
    return catalog.filter((c) => c.core && c.cat !== 'Dishes & Menus' && c.cat !== 'Techniques')
      .filter((c) => !palCat || c.cat === palCat)
      .filter((c) => !q || (c.code + ' ' + c.name + ' ' + c.sector).toLowerCase().includes(q));
  }, [catalog, palQuery, palCat]);

  const selected = resolved.find((h) => h.slug === selectedSlug) || null;
  const pairingOf = (aSlug, bSlug) => {
    const a = bySlug.get(aSlug), b = bySlug.get(bSlug);
    return a && b ? L.pairingScore(a.flavorTags || [], b.flavorTags || []) : 0;
  };
  const canUndo = undoStack.current.length > 0;
  const canRedo = redoStack.current.length > 0;
  void undoVer;

  function loadPreset(id) {
    const p = D.PRESETS.find((x) => x.id === id);
    if (!p) return;
    pushUndo();
    const hs = p.holdings.map((h) => ({ slug: h.slug, grams: h.grams }));
    setHoldings(hs); setLinks(chainLinks(hs)); setPositions(gridPositions(hs)); setPresetId(p.id);
    setServings(p.servings || 2); setSelectedSlug(hs[0].slug);
    onToast && onToast('Loaded preset: ' + p.title);
  }
  function addHolding(slug) {
    if (holdings.some((h) => h.slug === slug)) { setSelectedSlug(slug); onToast && onToast('Already in recipe'); return; }
    if (holdings.length >= MAX_ITEMS) { onToast && onToast('Maximum ' + MAX_ITEMS + ' ingredients — remove one first'); return; }
    pushUndo();
    const next = holdings.concat([{ slug, grams: 150 }]);
    const np = { ...positions };
    np[slug] = { x: 34 + (next.length % 3) * 298, y: 36 + Math.floor((next.length - 1) / 3) * 162 + 80 };
    setHoldings(next); setPositions(np); setPresetId(''); setSelectedSlug(slug);
    onToast && onToast('Added ' + (bySlug.get(slug) || {}).name);
  }
  function removeHolding(slug) {
    if (holdings.length <= 1) return;
    pushUndo();
    setHoldings(holdings.filter((h) => h.slug !== slug));
    setLinks(links.filter((l) => l.from !== slug && l.to !== slug));
    setPresetId('');
    if (selectedSlug === slug) setSelectedSlug((holdings.find((h) => h.slug !== slug) || {}).slug || '');
  }
  function setGrams(idx, value, commit) {
    if (commit && Date.now() - gramsPushRef.current > 800) { pushUndo(); gramsPushRef.current = Date.now(); }
    setHoldings(holdings.map((h, i) => (i === idx ? { ...h, grams: Math.max(0, +value || 0) } : h)));
    setPresetId('');
  }
  function addLink(from, to) {
    if (!from || !to || from === to) return;
    if (links.some((l) => (l.from === from && l.to === to) || (l.from === to && l.to === from))) { onToast && onToast('Pairing link already exists'); return; }
    pushUndo();
    setLinks(links.concat([{ id: 'l' + Date.now().toString(36) + '-' + from + '-' + to, from, to }]));
    setPendingFrom('');
    onToast && onToast('Paired ' + (bySlug.get(from) || {}).code + ' ↔ ' + (bySlug.get(to) || {}).code + ' (' + Math.round(pairingOf(from, to) * 100) + '% flavor overlap)');
  }
  function removeLink(id) {
    pushUndo();
    setLinks(links.filter((l) => l.id !== id));
  }
  function exportCsv() {
    const rows = [['slug', 'code', 'name', 'grams', 'kcal', 'protein_g', 'cost_idr']];
    resolved.forEach((h) => {
      const f = h.grams / 100, n = h.inst.nutrition;
      rows.push([h.slug, h.inst.code, h.inst.name, h.grams, Math.round(n.kcal * f), (n.protein * f).toFixed(1), Math.round(n.costIDR * f)].map(csvCell).join(','));
    });
    if (totals) rows.push(['#', 'TOTAL per serving (' + servings + ' servings)', Math.round(totals.perServing.kcal) + ' kcal', '', '', '', Math.round(totals.perServing.costIDR)].map(csvCell).join(','));
    rows.push(['#', 'Rasarick educational simulation — typical values, not a label', '', '', '', '', ''].map(csvCell).join(','));
    download('rasarick-shopping-list.csv', rows.join('\n'), 'text/csv;charset=utf-8');
  }
  function copyShare() {
    const payload = btoa(unescape(encodeURIComponent(JSON.stringify({ holdings, links, positions }))));
    const base = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
    const url = location.origin + base + 'studio?p=' + encodeURIComponent(payload);
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => onToast && onToast('Share link copied'));
    else onToast && onToast(url);
  }

  function svgPoint(e) {
    const svg = svgRef.current;
    if (!svg || !svg.getScreenCTM) return { x: 0, y: 0 };
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const m = svg.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const p = pt.matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  }
  function onNodePointerDown(e, slug) {
    if (e.button !== undefined && e.button !== 0) return;
    e.stopPropagation();
    setSelectedSlug(slug);
    const p = positions[slug] || { x: 40, y: 40 };
    const sp = svgPoint(e);
    dragRef.current = { slug, dx: sp.x - cam.x - p.x * cam.k, dy: sp.y - cam.y - p.y * cam.k, pushed: false };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
  }
  function onBgPointerDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    setSelectedSlug(''); setPendingFrom('');
    panRef.current = { last: svgPoint(e) };
  }
  function onSvgPointerMove(e) {
    if (dragRef.current) {
      const d = dragRef.current;
      if (!d.pushed) { pushUndo(); d.pushed = true; }
      const sp = svgPoint(e);
      const nx = Math.max(6, Math.min(VIEW_W - NODE_W - 6, (sp.x - cam.x - d.dx) / cam.k));
      const ny = Math.max(6, Math.min(VIEW_H - NODE_H - 6, (sp.y - cam.y - d.dy) / cam.k));
      setPositions((prev) => ({ ...prev, [d.slug]: { x: nx, y: ny } }));
    } else if (panRef.current) {
      const sp = svgPoint(e);
      const last = panRef.current.last;
      setCam((c) => ({ ...c, x: c.x + (sp.x - last.x), y: c.y + (sp.y - last.y) }));
      panRef.current.last = sp;
    }
  }
  function onSvgPointerUp() { dragRef.current = null; panRef.current = null; }
  function onWheel(e) {
    const sp = svgPoint(e);
    const dy = Math.max(-240, Math.min(240, e.deltaY));
    const factor = Math.exp(-dy * 0.0012);
    setCam((c) => {
      const k2 = Math.max(0.55, Math.min(1.9, c.k * factor));
      const wx = (sp.x - c.x) / c.k, wy = (sp.y - c.y) / c.k;
      return { k: k2, x: sp.x - wx * k2, y: sp.y - wy * k2 };
    });
  }
  function onPinDown(e, slug, side) {
    e.stopPropagation();
    if (side === 'out') { setPendingFrom(slug); setSelectedSlug(slug); onToast && onToast('Now click a left pin to pair'); }
    else if (pendingFrom && pendingFrom !== slug) addLink(pendingFrom, slug);
    else { setSelectedSlug(slug); onToast && onToast('Click a right pin first, then this left pin'); }
  }
  function onNodeKey(e, slug) {
    const pos = positions[slug] || { x: 40, y: 40 };
    const step = e.shiftKey ? 24 : 10;
    let np = null;
    if (e.key === 'ArrowLeft') np = { x: Math.max(6, pos.x - step), y: pos.y };
    else if (e.key === 'ArrowRight') np = { x: Math.min(VIEW_W - NODE_W - 6, pos.x + step), y: pos.y };
    else if (e.key === 'ArrowUp') np = { x: pos.x, y: Math.max(6, pos.y - step) };
    else if (e.key === 'ArrowDown') np = { x: pos.x, y: Math.min(VIEW_H - NODE_H - 6, pos.y + step) };
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedSlug(slug); return; }
    if (np) { e.preventDefault(); pushUndo(); setPositions((p) => ({ ...p, [slug]: np })); setSelectedSlug(slug); }
  }
  const linkPath = (l) => {
    const a = positions[l.from] || { x: 0, y: 0 }, b = positions[l.to] || { x: 0, y: 0 };
    const x1 = a.x + NODE_W, y1 = a.y + NODE_H / 2, x2 = b.x, y2 = b.y + NODE_H / 2;
    const off = Math.max(50, Math.abs(x2 - x1) * 0.35);
    return { d: `M${x1} ${y1} C ${x1 + off} ${y1}, ${x2 - off} ${y2}, ${x2} ${y2}`, mx: (x1 + x2) / 2, my: (y1 + y2) / 2 - 10 };
  };
  const donutItems = resolved.map((h, i) => ({ label: h.inst.code, value: h.inst.nutrition.costIDR * h.grams / 100, color: colorFor(i) }));
  const preset = D.PRESETS.find((p) => p.id === presetId);

  return (
    <div className="view">
      <div className="sec-head" style={{ marginTop: 0 }}>
        <h1 style={{ margin: 0, fontSize: 30, letterSpacing: '-.02em' }}>Recipe Studio</h1>
        <span className="badge">Illustrative costing</span>
        <span className="small muted" aria-live="polite">{savedAt ? 'Saved locally ' + savedAt : ''}</span>
      </div>
      <p className="muted" style={{ maxWidth: 820, lineHeight: 1.6, marginTop: 0 }}>
        Drag ingredient cards, set grams, and link pairs to see flavor-overlap scores. Totals update live:
        energy, protein, cost per serving, and salinity. Educational simulation — verify allergens and temperatures before cooking.
      </p>

      <div className="studio-topbar glass" role="toolbar" aria-label="Recipe studio controls">
        <label className="small muted" htmlFor="preset-sel">Recipe preset</label>
        <select id="preset-sel" className="sel" value={presetId} onChange={(e) => loadPreset(e.target.value)} aria-label="Load recipe preset">
          <option value="">Custom recipe</option>
          {D.PRESETS.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
        <button type="button" className="btn btn-sm" onClick={doUndo} disabled={!canUndo} aria-label="Undo (Control Z)">↩ Undo</button>
        <button type="button" className="btn btn-sm" onClick={doRedo} disabled={!canRedo} aria-label="Redo (Control Shift Z)">↪ Redo</button>
        <button type="button" className="btn btn-sm" onClick={() => setCam({ x: 0, y: 0, k: 1 })} aria-label="Reset canvas view">⌖ Fit</button>
        <span style={{ flex: 1 }} />
        <button type="button" className="btn btn-sm" onClick={exportCsv}>Export shopping list</button>
        <button type="button" className="btn btn-sm btn-primary" onClick={copyShare}>Copy share link</button>
      </div>
      {preset && <p className="muted small" style={{ margin: '10px 0 0' }}><b>{preset.title}</b> — {preset.desc}</p>}
      {pendingFrom && <p className="small" style={{ margin: '10px 0 0', color: 'var(--accent)' }} aria-live="polite">Pairing from {(bySlug.get(pendingFrom) || {}).code}… click a left pin on another ingredient.</p>}

      <div className="studio-layout">
        <aside className="palette glass" aria-label="Ingredient palette">
          <h3>Ingredients <span className="muted small">({holdings.length}/{MAX_ITEMS})</span></h3>
          <label className="search-field" style={{ marginBottom: 9 }}>
            <span aria-hidden="true">⌕</span>
            <input type="search" value={palQuery} onChange={(e) => setPalQuery(e.target.value)} placeholder="Search ingredient…" aria-label="Search ingredients" />
          </label>
          <select className="sel" value={palCat} onChange={(e) => setPalCat(e.target.value)} aria-label="Filter by category" style={{ width: '100%' }}>
            <option value="">All categories</option>
            {D.CATEGORIES.filter((c) => c !== 'Dishes & Menus' && c !== 'Techniques').map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <div className="palette-list">
            {coreIngredients.slice(0, 70).map((c) => {
              const added = holdings.some((h) => h.slug === c.slug);
              return (
                <div className="pal-row" key={c.slug}>
                  <span className="ticker-badge">{c.code}</span>
                  <span className="info"><span className="nm">{c.name}</span><span className="sb">{c.cat} · {Math.round(c.nutrition ? c.nutrition.kcal : 0)} kcal/100g</span></span>
                  <button type="button" className="btn btn-sm" disabled={added} onClick={() => addHolding(c.slug)} aria-label={added ? c.code + ' already added' : 'Add ' + c.code}>{added ? 'Added' : '+ Add'}</button>
                </div>
              );
            })}
            {!coreIngredients.length && <p className="muted small">No ingredients match.</p>}
          </div>
        </aside>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
          <section className="panel glass canvas-wrap" aria-label="Recipe canvas">
            <svg ref={svgRef} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="canvas-svg" role="group"
              aria-label="Recipe canvas. Drag ingredient cards to arrange them. Click a right pin then a left pin to link flavor pairing. Arrow keys move the selected card."
              onPointerMove={onSvgPointerMove} onPointerUp={onSvgPointerUp} onPointerLeave={onSvgPointerUp} onWheel={onWheel}>
              <defs>
                <pattern id="grid-dots" width="28" height="28" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="1.6" fill="var(--border-strong)" />
                </pattern>
              </defs>
              <rect className="canvas-bg-rect" x="0" y="0" width={VIEW_W} height={VIEW_H} rx="14" />
              <g transform={`translate(${cam.x},${cam.y}) scale(${cam.k})`}>
                <rect x="-2000" y="-2000" width="5000" height="4000" fill="url(#grid-dots)" onPointerDown={onBgPointerDown} />
                {links.map((l) => {
                  const geo = linkPath(l);
                  const score = pairingOf(l.from, l.to);
                  const col = score >= 0.3 ? '#2FBF71' : score >= 0.15 ? '#FFB020' : '#8A919D';
                  return (
                    <g key={l.id}>
                      <path d={geo.d} fill="none" stroke="transparent" strokeWidth="18" style={{ cursor: 'pointer' }} onPointerDown={(e) => { e.stopPropagation(); }} />
                      <path d={geo.d} fill="none" stroke={col} strokeWidth={1.6 + score * 3} strokeLinecap="round" pointerEvents="none" onPointerDown={(e) => { e.stopPropagation(); removeLink(l.id); }} style={{ cursor: 'pointer' }} />
                      <text x={geo.mx} y={geo.my} textAnchor="middle" fontSize="13" fontFamily="ui-monospace,monospace" fontWeight="700" fill={col} style={{ paintOrder: 'stroke', stroke: 'var(--surface-2)', strokeWidth: 5 }} pointerEvents="none">{Math.round(score * 100)}%</text>
                    </g>
                  );
                })}
                {resolved.map((h, i) => {
                  const pos = positions[h.slug] || { x: 40, y: 40 };
                  const sel = selectedSlug === h.slug;
                  const isPending = pendingFrom === h.slug;
                  const col = colorFor(i);
                  const n = h.inst.nutrition;
                  return (
                    <g key={h.slug} className="node-g" transform={`translate(${pos.x},${pos.y})`} tabIndex={0} role="button"
                      aria-label={`${h.inst.code}, ${h.inst.name}, ${h.grams} grams. Drag to move, arrow keys nudge.`}
                      onPointerDown={(e) => onNodePointerDown(e, h.slug)} onKeyDown={(e) => onNodeKey(e, h.slug)} onFocus={() => setSelectedSlug(h.slug)}>
                      <rect width={NODE_W} height={NODE_H} rx="16" fill={sel ? 'var(--surface-3)' : 'var(--surface)'} stroke={isPending ? 'var(--accent)' : sel ? col : 'var(--border-strong)'} strokeWidth={sel || isPending ? 2.6 : 1.4} />
                      <rect width={NODE_W} height={8} rx="4" fill={col} opacity=".85" />
                      <text x="16" y="36" fontSize="19" fontWeight="800" fill="var(--text)" fontFamily="ui-monospace,monospace">{h.inst.code}</text>
                      <text x={NODE_W - 14} y="36" textAnchor="end" fontSize="17" fontWeight="800" fill={col} fontFamily="ui-monospace,monospace">{h.grams}g</text>
                      <text x="16" y="58" fontSize="12.5" fill="var(--text-2)">{trunc(h.inst.name, 31)}</text>
                      <text x="16" y="76" fontSize="11.5" fill="var(--text-3)" fontFamily="ui-monospace,monospace">{Math.round(n.kcal * h.grams / 100)} kcal · {L.fmtCompactIDR(n.costIDR * h.grams / 100)}</text>
                      <text x="16" y="94" fontSize="11.5" fill="var(--text-3)">{h.inst.sector}</text>
                      <g onPointerDown={(e) => onPinDown(e, h.slug, 'in')} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPinDown(e, h.slug, 'in'); } }} tabIndex={0} role="button" style={{ cursor: 'crosshair' }} aria-label={'Input pairing pin ' + h.inst.code}>
                        <circle cx="0" cy={NODE_H / 2} r="15" fill="transparent" />
                        <circle cx="0" cy={NODE_H / 2} r="7" fill={pendingFrom ? 'var(--accent)' : 'var(--surface-3)'} stroke="var(--accent)" strokeWidth="2" />
                      </g>
                      <g onPointerDown={(e) => onPinDown(e, h.slug, 'out')} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPinDown(e, h.slug, 'out'); } }} tabIndex={0} role="button" style={{ cursor: 'crosshair' }} aria-label={'Output pairing pin ' + h.inst.code}>
                        <circle cx={NODE_W} cy={NODE_H / 2} r="15" fill="transparent" />
                        <circle cx={NODE_W} cy={NODE_H / 2} r="7" fill={pendingFrom === h.slug ? 'var(--accent)' : 'var(--surface-3)'} stroke="var(--accent)" strokeWidth="2" />
                      </g>
                    </g>
                  );
                })}
                {!resolved.length && <text x={VIEW_W / 2} y={VIEW_H / 2} textAnchor="middle" fontSize="18" fill="var(--text-2)">Add an ingredient from the palette to begin</text>}
              </g>
            </svg>
            <p className="small muted" style={{ margin: '8px 4px 2px' }}>Canvas: drag background to pan · scroll to zoom · click a wire to remove it · label = flavor-tag overlap.</p>
          </section>

          <section className="panel glass" aria-label="Recipe settings and totals">
            <h3>Servings &amp; cooking curve</h3>
            <div className="ctl-row">
              <label htmlFor="st-servings">Servings</label>
              <input id="st-servings" type="range" min="1" max="12" step="1" value={servings} onChange={(e) => setServings(+e.target.value)} />
              <output>{servings}</output>
            </div>
            <div className="ctl-row">
              <label htmlFor="st-temp">Cook temperature (°C)</label>
              <input id="st-temp" type="range" min="90" max="250" step="5" value={cookTemp} onChange={(e) => setCookTemp(+e.target.value)} />
              <output>{cookTemp}°C</output>
            </div>
            {totals && (
              <div className="metrics-grid" style={{ marginTop: 10 }} aria-live="polite">
                <div className="metric glass"><div className="k">Energy / serving</div><div className="v">{Math.round(totals.perServing.kcal)} kcal</div></div>
                <div className="metric glass"><div className="k">Protein / serving</div><div className="v">{L.fmtNum(totals.perServing.protein, 1)} g</div></div>
                <div className="metric glass"><div className="k">Cost / serving</div><div className="v">{L.fmtCompactIDR(totals.perServing.costIDR)}</div><div className="s">{L.fmtIDR(totals.perServing.costIDR)}</div></div>
              </div>
            )}
            {tempCurve && (
              <LineChart series={[
                { label: 'Median core temp', data: tempCurve.median, color: '#FF7A1A' },
                { label: 'p10 slow', data: tempCurve.p10, color: '#64B5F6', dash: '6 4' },
                { label: 'p90 fast', data: tempCurve.p90, color: '#2FBF71', dash: '2 4' }
              ]} formatY={(v) => Math.round(v) + '°'} />
            )}
            <p className="small muted">Core-temperature curve toward {tempCurve ? tempCurve.targetCoreC : 75}°C (Newton-heating model). Always verify doneness with a thermometer — curves are planning aids, not safety guarantees.</p>
          </section>
        </div>

        <aside className="panel glass" aria-label="Inspector">
          <h3>Inspector</h3>
          {selected ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="ticker-badge">{selected.inst.code}</span>
                <IntensityDots level={selected.inst.risk || 1} />
              </div>
              <h4 style={{ margin: '8px 0 2px', fontSize: 16 }}>{selected.inst.name}</h4>
              <p className="small muted" style={{ marginTop: 0 }}>{selected.inst.cat} · {selected.inst.sector}</p>
              <dl style={{ margin: 0 }}>
                <div className="spec-mini"><dt>Energy</dt><dd>{Math.round(selected.inst.nutrition.kcal)} kcal/100g</dd></div>
                <div className="spec-mini"><dt>Cost share</dt><dd>{totals && totals.costIDR ? Math.round(selected.inst.nutrition.costIDR * selected.grams / 100 / totals.costIDR * 100) : 0}%</dd></div>
                <div className="spec-mini"><dt>Allergen</dt><dd style={{ textAlign: 'right', maxWidth: 170 }}>{selected.inst.allergen || '—'}</dd></div>
              </dl>
              <div className="inspector-sec">
                <h4>Amount</h4>
                <input type="range" min="0" max="1000" step="10" value={selected.grams}
                  onChange={(e) => setGrams(holdings.findIndex((h) => h.slug === selected.slug), e.target.value, true)}
                  aria-label={selected.inst.code + ' grams'} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <output className="mono" style={{ fontWeight: 800 }}>{selected.grams} g</output>
                  <span style={{ display: 'flex', gap: 6 }}>
                    <a className="btn btn-sm" href={'#/i/' + selected.slug}>Article</a>
                    <button type="button" className="btn btn-sm" onClick={() => removeHolding(selected.slug)} disabled={resolved.length <= 1} aria-label={'Remove ' + selected.inst.code}>Remove</button>
                  </span>
                </div>
              </div>
            </>
          ) : (
            <p className="muted small">Click an ingredient card to inspect it.</p>
          )}
          <div className="inspector-sec">
            <h4>Pair by list (keyboard fallback)</h4>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <select className="sel" style={{ flex: 1, minWidth: 100 }} value={wireFrom} onChange={(e) => setWireFrom(e.target.value)} aria-label="Pair from ingredient">
                <option value="">From…</option>
                {resolved.map((h) => <option key={h.slug} value={h.slug}>{h.inst.code}</option>)}
              </select>
              <span aria-hidden="true" style={{ alignSelf: 'center' }}>↔</span>
              <select className="sel" style={{ flex: 1, minWidth: 100 }} value={wireTo} onChange={(e) => setWireTo(e.target.value)} aria-label="Pair to ingredient">
                <option value="">To…</option>
                {resolved.map((h) => <option key={h.slug} value={h.slug}>{h.inst.code}</option>)}
              </select>
              <button type="button" className="btn btn-sm" onClick={() => addLink(wireFrom, wireTo)} disabled={!wireFrom || !wireTo}>Pair</button>
            </div>
            <p className="small muted">Pairings ({links.length}):</p>
            {links.map((l) => (
              <div className="link-row" key={l.id}>
                <span style={{ flex: 1 }}>{(bySlug.get(l.from) || {}).code} ↔ {(bySlug.get(l.to) || {}).code} <span className="mono muted">{Math.round(pairingOf(l.from, l.to) * 100)}% tags</span></span>
                <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => removeLink(l.id)} aria-label="Remove pairing">×</button>
              </div>
            ))}
            {!links.length && <p className="small muted">No pairings yet.</p>}
          </div>
          {totals && (
            <div className="inspector-sec">
              <h4>Recipe totals</h4>
              <dl style={{ margin: 0 }}>
                <div className="spec-mini"><dt>Total grams</dt><dd>{Math.round(totals.totalGrams)} g</dd></div>
                <div className="spec-mini"><dt>Energy (recipe)</dt><dd>{Math.round(totals.kcal)} kcal</dd></div>
                <div className="spec-mini"><dt>Salinity</dt><dd>{totals.salinityPct == null ? '—' : L.fmtNum(totals.salinityPct, 2) + '%'}</dd></div>
                <div className="spec-mini"><dt>Servings</dt><dd>{servings}</dd></div>
              </dl>
            </div>
          )}
        </aside>
      </div>

      <div className="studio-grid-2">
        <section className="panel glass" aria-label="Cost breakdown">
          <h3>Cost share by ingredient</h3>
          <Donut items={donutItems} totalLabel={totals ? L.fmtCompactIDR(totals.costIDR) : ''} />
          <div className="legend-list">
            {resolved.slice().sort((a, b) => b.inst.nutrition.costIDR * b.grams - a.inst.nutrition.costIDR * a.grams).map((h) => (
              <div className="legend-row" key={h.slug}>
                <span className="swatch" style={{ background: colorFor(resolved.findIndex((x) => x.slug === h.slug)) }} aria-hidden="true" />
                <span>{h.inst.code} — {h.inst.name}</span>
                <span className="pct">{totals && totals.costIDR ? Math.round(h.inst.nutrition.costIDR * h.grams / 100 / totals.costIDR * 100) : 0}%</span>
              </div>
            ))}
          </div>
        </section>
        <section className="panel glass" aria-label="Shopping list summary">
          <h3>Shopping list (summary)</h3>
          <table className="data-table"><thead><tr><th>Ingredient</th><th>Grams</th><th>kcal</th><th>Cost</th></tr></thead>
            <tbody>
              {resolved.map((h) => (
                <tr key={h.slug}><td>{h.inst.name}</td><td>{h.grams} g</td><td>{Math.round(h.inst.nutrition.kcal * h.grams / 100)}</td><td>{L.fmtIDR(h.inst.nutrition.costIDR * h.grams / 100)}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="small muted">Export the CSV shopping list from the toolbar. Prices are illustrative — check your supplier.</p>
        </section>
      </div>

      <div className="disclaimer" style={{ marginTop: 16 }}>
        <b>Remember:</b> pairing scores count shared flavor tags — a hypothesis to taste-test, not a guarantee.
        Check allergens on every ingredient card before serving. Nutrition/cost are typical approximations.
      </div>
    </div>
  );
}
