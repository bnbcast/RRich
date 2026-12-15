import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Donut, colorFor } from './charts.jsx';

const L = window.MedLogic;
const D = window.MedData;
const MAX_ITEMS = 10;
const LS_KEY = 'medimarick:studio:v1';
const NODE_W = 232, NODE_H = 108, VIEW_W = 940, VIEW_H = 540;
const RENAL_RISK_DRUGS = ['metformin', 'ibuprofen', 'diclofenac', 'gabapentin', 'enoxaparin', 'spironolactone'];

function gridPositions(items) {
  const pos = {};
  items.forEach((h, i) => { pos[h.slug] = { x: 34 + (i % 3) * 298, y: 36 + Math.floor(i / 3) * 162 }; });
  return pos;
}
function defaultPatient() {
  return { ageYears: 35, sex: 'female', weightKg: 65, heightCm: 162, scrMgDl: 0.8, sbp: 120, dbp: 80 };
}
function validSlugs(list, bySlug) {
  return Array.isArray(list) && list.length > 0 && list.every((s) => bySlug.get(s));
}
function initialState(query, bySlug) {
  const q = query || {};
  if (q.p) {
    try {
      const parsed = JSON.parse(decodeURIComponent(escape(atob(q.p))));
      if (validSlugs(parsed.holdings, bySlug)) {
        const holdings = parsed.holdings.slice(0, MAX_ITEMS).map((slug) => ({ slug }));
        return { holdings, links: Array.isArray(parsed.links) ? parsed.links.filter((l) => bySlug.get(l.from) && bySlug.get(l.to)) : [], positions: parsed.positions && typeof parsed.positions === 'object' ? parsed.positions : gridPositions(holdings), presetId: '', patient: { ...defaultPatient(), ...(parsed.patient || {}) } };
      }
    } catch (e) { /* fall through */ }
  }
  if (q.case) {
    const entry = bySlug.get(q.case);
    if (entry && entry.patient) {
      const fam = entry.familySlug && bySlug.get(entry.familySlug) ? entry.familySlug : entry.slug;
      const holdings = fam === entry.slug && entry.cat === 'Practice Cases' ? [] : [{ slug: fam }];
      const p = entry.patient;
      return {
        holdings, links: [], positions: holdings.length ? gridPositions(holdings) : {},
        presetId: '',
        patient: { ageYears: p.ageYears, sex: p.sex, weightKg: p.weightKg, heightCm: p.heightCm, scrMgDl: p.scrMgDl, sbp: 120, dbp: 80 }
      };
    }
  }
  if (q.preset) {
    const p = D.PRESETS.find((x) => x.id === q.preset);
    if (p) {
      const holdings = p.drugs.concat(p.conditions).map((slug) => ({ slug }));
      return { holdings, links: [], positions: gridPositions(holdings), presetId: p.id, patient: { ...defaultPatient(), ...p.patient } };
    }
  }
  if (q.add && bySlug.get(q.add)) return { holdings: [{ slug: q.add }], links: [], positions: { [q.add]: { x: 340, y: 200 } }, presetId: '', patient: defaultPatient() };
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (validSlugs(s.holdings, bySlug)) {
        const holdings = s.holdings.slice(0, MAX_ITEMS).map((slug) => ({ slug }));
        return { holdings, links: Array.isArray(s.links) ? s.links : [], positions: s.positions && typeof s.positions === 'object' ? s.positions : gridPositions(holdings), presetId: s.presetId || '', patient: { ...defaultPatient(), ...(s.patient || {}) } };
      }
    }
  } catch (e) { /* ignore */ }
  const p0 = D.PRESETS[0];
  const holdings = p0.drugs.concat(p0.conditions).map((slug) => ({ slug }));
  return { holdings, links: [], positions: gridPositions(holdings), presetId: p0.id, patient: { ...defaultPatient(), ...p0.patient } };
}
function download(name, text, type) {
  const blob = new Blob([text], { type: type || 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 800);
}
function trunc(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

export default function Studio({ catalog, bySlug, query, onToast }) {
  const init = useMemo(() => initialState(query || {}, bySlug), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [holdings, setHoldings] = useState(init.holdings);
  const [links, setLinks] = useState(init.links);
  const [positions, setPositions] = useState(init.positions);
  const [presetId, setPresetId] = useState(init.presetId || '');
  const [patient, setPatient] = useState(init.patient);
  const [allergy, setAllergy] = useState('');
  const [palQuery, setPalQuery] = useState('');
  const [palCat, setPalCat] = useState('Drugs');
  const [selectedSlug, setSelectedSlug] = useState(init.holdings[0] ? init.holdings[0].slug : '');
  const [pendingFrom, setPendingFrom] = useState('');
  const [wireFrom, setWireFrom] = useState('');
  const [wireTo, setWireTo] = useState('');
  const [cam, setCam] = useState({ x: 0, y: 0, k: 1 });
  const [savedAt, setSavedAt] = useState('');
  const svgRef = useRef(null);
  const dragRef = useRef(null);
  const panRef = useRef(null);
  const undoStack = useRef([]);
  const redoStack = useRef([]);
  const [undoVer, setUndoVer] = useState(0);

  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({ version: 1, presetId, holdings: holdings.map((h) => h.slug), links, positions, patient }));
      setSavedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch (e) { /* ignore */ }
  }, [holdings, links, positions, presetId, patient]);

  const snapshot = () => JSON.parse(JSON.stringify({ holdings, links, positions, presetId, patient }));
  function pushUndo() {
    undoStack.current.push(snapshot());
    if (undoStack.current.length > 40) undoStack.current.shift();
    redoStack.current = [];
    setUndoVer((v) => v + 1);
  }
  function applySnap(s) {
    setHoldings(s.holdings); setLinks(s.links); setPositions(s.positions); setPresetId(s.presetId); setPatient(s.patient);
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
  }, [holdings, links, positions, presetId, patient]); // eslint-disable-line react-hooks/exhaustive-deps

  const resolved = holdings.map((h) => ({ ...h, inst: bySlug.get(h.slug) })).filter((h) => h.inst);
  const drugSlugs = resolved.filter((h) => h.inst.cat === 'Drugs').map((h) => h.slug);
  const interactionHits = useMemo(() => L.checkInteractions(drugSlugs, D.INTERACTIONS) || [], [holdings]); // eslint-disable-line react-hooks/exhaustive-deps
  const bmiVal = L.bmi(patient.weightKg, patient.heightCm / 100);
  const bsaVal = L.bsaMosteller(patient.weightKg, patient.heightCm);
  const crclVal = L.crCl(patient.ageYears, patient.sex, patient.weightKg, patient.scrMgDl);
  const egfrVal = L.eGFR2021(patient.ageYears, patient.sex, patient.scrMgDl);
  const mapVal = L.mapCalc(patient.sbp, patient.dbp);
  const renalBand = L.renalDoseBand(crclVal);
  const allergyHit = allergy.trim()
    ? resolved.filter((h) => {
        const hay = (h.inst.name + ' ' + h.inst.code + ' ' + (h.inst.system || h.inst.classKey || '') + ' ' + h.slug).toLowerCase();
        return hay.includes(allergy.trim().toLowerCase());
      })
    : [];
  const renalCautionDrugs = drugSlugs.filter((s) => RENAL_RISK_DRUGS.includes(s) && crclVal != null && crclVal < 50);
  const selected = resolved.find((h) => h.slug === selectedSlug) || null;
  const canUndo = undoStack.current.length > 0;
  const canRedo = redoStack.current.length > 0;
  void undoVer;

  const paletteList = useMemo(() => {
    const q = palQuery.trim().toLowerCase();
    return catalog.filter((c) => c.core && (c.cat === 'Drugs' || c.cat === 'Conditions'))
      .filter((c) => !palCat || c.cat === palCat)
      .filter((c) => !q || (c.code + ' ' + c.name + ' ' + (c.system || c.classKey || '')).toLowerCase().includes(q));
  }, [catalog, palQuery, palCat]);

  function loadPreset(id) {
    const p = D.PRESETS.find((x) => x.id === id);
    if (!p) return;
    pushUndo();
    const hs = p.drugs.concat(p.conditions).map((slug) => ({ slug }));
    setHoldings(hs); setLinks([]); setPositions(gridPositions(hs)); setPresetId(p.id);
    setPatient({ ...defaultPatient(), ...p.patient });
    setSelectedSlug(hs[0] ? hs[0].slug : '');
    onToast && onToast('Loaded case: ' + p.title);
  }
  function addHolding(slug) {
    if (holdings.some((h) => h.slug === slug)) { setSelectedSlug(slug); onToast && onToast('Already in case'); return; }
    if (holdings.length >= MAX_ITEMS) { onToast && onToast('Maximum ' + MAX_ITEMS + ' items — remove one first'); return; }
    pushUndo();
    const next = holdings.concat([{ slug }]);
    const np = { ...positions };
    np[slug] = { x: 34 + (next.length % 3) * 298, y: 36 + Math.floor((next.length - 1) / 3) * 162 + 80 };
    setHoldings(next); setPositions(np); setPresetId(''); setSelectedSlug(slug);
  }
  function removeHolding(slug) {
    if (holdings.length <= 1) return;
    pushUndo();
    setHoldings(holdings.filter((h) => h.slug !== slug));
    setLinks(links.filter((l) => l.from !== slug && l.to !== slug));
    setPresetId('');
    if (selectedSlug === slug) setSelectedSlug((holdings.find((h) => h.slug !== slug) || {}).slug || '');
  }
  function setPatientField(key, value) {
    setPatient((prev) => ({ ...prev, [key]: value }));
  }
  function addLink(from, to) {
    if (!from || !to || from === to) return;
    if (links.some((l) => (l.from === from && l.to === to) || (l.from === to && l.to === from))) { onToast && onToast('Link already exists'); return; }
    pushUndo();
    setLinks(links.concat([{ id: 'l' + Date.now().toString(36) + '-' + from + '-' + to, from, to }]));
    setPendingFrom('');
  }
  function removeLink(id) {
    pushUndo();
    setLinks(links.filter((l) => l.id !== id));
  }
  function exportSummary() {
    const lines = [
      'MEDIMARICK CASE SUMMARY (simulated — education only, not a medical record)',
      'Patient (simulated): ' + patient.ageYears + ' y/o ' + patient.sex + ', ' + patient.weightKg + ' kg, ' + patient.heightCm + ' cm, Scr ' + patient.scrMgDl + ' mg/dL, BP ' + patient.sbp + '/' + patient.dbp,
      'BMI ' + L.fmtNum(bmiVal, 1) + ' · BSA ' + L.fmtNum(bsaVal, 2) + ' m2 · CrCl ' + L.fmtNum(crclVal, 0) + ' ml/min · eGFR ' + L.fmtNum(egfrVal, 0) + ' · MAP ' + L.fmtNum(mapVal, 0),
      allergy ? 'Stated allergy (unverified): ' + allergy : 'Allergy: not entered',
      '',
      'Medications / conditions in case:'
    ];
    resolved.forEach((h) => { lines.push('- ' + h.inst.code + ' ' + h.inst.name + ' (' + h.inst.cat + ')'); });
    lines.push('', 'Interaction alerts (curated teaching pairs):');
    if (interactionHits.length) interactionHits.forEach((p) => lines.push('- [' + p.severity + '] ' + p.a + ' + ' + p.b + ': ' + p.note));
    else lines.push('- None from the curated Medimarick list (absence is NOT proof of safety).');
    if (allergyHit.length) lines.push('', 'Allergy text matches: ' + allergyHit.map((h) => h.inst.code).join(', ') + ' — verify urgently with formulary/pharmacist in real care.');
    if (renalCautionDrugs.length) lines.push('', 'Renal caution (<50 ml/min CrCl band): ' + renalCautionDrugs.join(', ') + ' — check drug-specific renal guidance.');
    lines.push('', 'Generated by Medimarick Case Studio (simulated). Verify everything in current formularies. Not medical advice.');
    download('medimarick-case-summary.txt', lines.join('\n'), 'text/plain;charset=utf-8');
  }
  function copyShare() {
    const payload = btoa(unescape(encodeURIComponent(JSON.stringify({ holdings: holdings.map((h) => h.slug), links, positions, patient }))));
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
    if (side === 'out') { setPendingFrom(slug); setSelectedSlug(slug); onToast && onToast('Now click a left pin to link'); }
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
  const systemCounts = {};
  drugSlugs.forEach((s) => { const sys = (bySlug.get(s) || {}).system || 'other'; systemCounts[sys] = (systemCounts[sys] || 0) + 1; });
  const donutItems = Object.keys(systemCounts).map((sys, i) => ({ label: sys, value: systemCounts[sys], color: colorFor(i) }));
  const preset = D.PRESETS.find((p) => p.id === presetId);
  const paracetamol = resolved.find((h) => h.slug === 'paracetamol');

  const slider = (label, key, min, max, step, fmt) => (
    <div className="ctl-row" key={key}>
      <label htmlFor={'pt-' + key}>{label}</label>
      <input id={'pt-' + key} type="range" min={min} max={max} step={step} value={patient[key]}
        onChange={(e) => setPatientField(key, +e.target.value)} aria-valuetext={fmt ? fmt(patient[key]) : String(patient[key])} />
      <output>{fmt ? fmt(patient[key]) : patient[key]}</output>
    </div>
  );

  return (
    <div className="view">
      <div className="sec-head" style={{ marginTop: 0 }}>
        <h1 style={{ margin: 0, fontSize: 30, letterSpacing: '-.02em' }}>Case Studio</h1>
        <span className="badge">Simulated patients only</span>
        <span className="small muted" aria-live="polite">{savedAt ? 'Saved locally ' + savedAt : ''}</span>
      </div>
      <p className="muted" style={{ maxWidth: 820, lineHeight: 1.6, marginTop: 0 }}>
        Build a simulated case: set patient values, add drugs/conditions, and review interaction, renal, and allergy
        alerts. Red wires are curated interaction pairs. Education only — never use for real prescribing.
      </p>
      <div className="disclaimer" style={{ marginBottom: 14 }}>
        <b>Safety:</b> simulated patients only. Doses/ranges are teaching approximations — verify in current formularies with qualified clinicians. In a real emergency call emergency services.
      </div>

      <div className="studio-topbar glass" role="toolbar" aria-label="Case studio controls">
        <label className="small muted" htmlFor="case-preset">Case preset</label>
        <select id="case-preset" className="sel" value={presetId} onChange={(e) => loadPreset(e.target.value)} aria-label="Load simulated case preset">
          <option value="">Custom case</option>
          {D.PRESETS.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
        <button type="button" className="btn btn-sm" onClick={doUndo} disabled={!canUndo} aria-label="Undo (Control Z)">↩ Undo</button>
        <button type="button" className="btn btn-sm" onClick={doRedo} disabled={!canRedo} aria-label="Redo (Control Shift Z)">↪ Redo</button>
        <button type="button" className="btn btn-sm" onClick={() => setCam({ x: 0, y: 0, k: 1 })} aria-label="Reset canvas view">⌖ Fit</button>
        <span style={{ flex: 1 }} />
        <button type="button" className="btn btn-sm" onClick={exportSummary}>Export case summary</button>
        <button type="button" className="btn btn-sm btn-primary" onClick={copyShare}>Copy share link</button>
      </div>
      {preset && <p className="muted small" style={{ margin: '10px 0 0' }}><b>{preset.title}</b> (simulated) — {preset.desc}</p>}
      {pendingFrom && <p className="small" style={{ margin: '10px 0 0', color: 'var(--accent)' }} aria-live="polite">Linking from {(bySlug.get(pendingFrom) || {}).code}… click a left pin on another item.</p>}

      <section className="panel glass" style={{ marginTop: 14 }} aria-label="Simulated patient">
        <h3 style={{ marginTop: 0 }}>Simulated patient</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: '0 24px' }}>
          <div>
            {slider('Age (years)', 'ageYears', 1, 100, 1, (v) => String(v))}
            {slider('Weight (kg)', 'weightKg', 3, 180, 1, (v) => v + ' kg')}
            {slider('Height (cm)', 'heightCm', 60, 220, 1, (v) => v + ' cm')}
          </div>
          <div>
            {slider('Creatinine Scr (mg/dL)', 'scrMgDl', 0.2, 8, 0.1, (v) => L.fmtNum(v, 1))}
            {slider('Systolic BP (mmHg)', 'sbp', 60, 220, 1, (v) => String(v))}
            {slider('Diastolic BP (mmHg)', 'dbp', 30, 140, 1, (v) => String(v))}
          </div>
          <div>
            <div className="ctl-row">
              <label htmlFor="pt-sex">Sex</label>
              <select id="pt-sex" className="sel" value={patient.sex} onChange={(e) => setPatientField('sex', e.target.value)} aria-label="Patient sex (simulated)">
                <option value="female">Female</option><option value="male">Male</option>
              </select>
              <output>{patient.sex}</output>
            </div>
            <div className="ctl-row">
              <label htmlFor="pt-allergy">Stated allergy (text)</label>
              <input id="pt-allergy" className="txt-in" type="text" value={allergy} placeholder="e.g. penicillin, aspirin" onChange={(e) => setAllergy(e.target.value)} aria-label="Stated allergy text to cross-check" style={{ width: '100%' }} />
              <output>{allergyHit.length ? allergyHit.length + ' match(es)' : '—'}</output>
            </div>
            <p className="small muted">Allergy matching is a simple text cross-check for teaching — real allergy assessment is a clinical history, never a string match.</p>
          </div>
        </div>
        <div className="metrics-grid" style={{ marginTop: 12 }} aria-live="polite">
          <div className="metric glass"><div className="k">BMI</div><div className="v">{bmiVal == null ? '—' : L.fmtNum(bmiVal, 1)}</div><div className="s">{L.bmiCategory(bmiVal) || ''}</div></div>
          <div className="metric glass"><div className="k">BSA</div><div className="v">{bsaVal == null ? '—' : L.fmtNum(bsaVal, 2) + ' m²'}</div></div>
          <div className="metric glass"><div className="k">CrCl</div><div className="v">{crclVal == null ? '—' : L.fmtNum(crclVal, 0) + ' ml/min'}</div><div className="s">{renalBand ? renalBand.label : ''}</div></div>
          <div className="metric glass"><div className="k">eGFR 2021</div><div className="v">{egfrVal == null ? '—' : L.fmtNum(egfrVal, 0)}</div><div className="s">ml/min/1.73m²</div></div>
          <div className="metric glass"><div className="k">MAP</div><div className="v">{mapVal == null ? '—' : L.fmtNum(mapVal, 0) + ' mmHg'}</div></div>
          <div className="metric glass"><div className="k">Polypharmacy</div><div className="v" style={{ fontSize: 16, paddingTop: 4 }}>{L.polypharmacyBand(drugSlugs.length)}</div></div>
        </div>
      </section>

      <div className="studio-layout" style={{ marginTop: 16 }}>
        <aside className="palette glass" aria-label="Drug and condition palette">
          <h3>Drugs &amp; Conditions <span className="muted small">({holdings.length}/{MAX_ITEMS})</span></h3>
          <label className="search-field" style={{ marginBottom: 9 }}>
            <span aria-hidden="true">⌕</span>
            <input type="search" value={palQuery} onChange={(e) => setPalQuery(e.target.value)} placeholder="Search drug/condition…" aria-label="Search drugs and conditions" />
          </label>
          <select className="sel" value={palCat} onChange={(e) => setPalCat(e.target.value)} aria-label="Filter by type" style={{ width: '100%' }}>
            <option value="Drugs">Drugs</option><option value="Conditions">Conditions</option><option value="">Both</option>
          </select>
          <div className="palette-list">
            {paletteList.slice(0, 70).map((c) => {
              const added = holdings.some((h) => h.slug === c.slug);
              return (
                <div className="pal-row" key={c.slug}>
                  <span className="ticker-badge">{c.code}</span>
                  <span className="info"><span className="nm">{c.name}</span><span className="sb">{c.cat} · {c.system || c.classKey || ''}</span></span>
                  <button type="button" className="btn btn-sm" disabled={added} onClick={() => addHolding(c.slug)} aria-label={added ? c.code + ' already added' : 'Add ' + c.code}>{added ? 'Added' : '+ Add'}</button>
                </div>
              );
            })}
            {!paletteList.length && <p className="muted small">No matches.</p>}
          </div>
        </aside>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
          <section className="panel glass canvas-wrap" aria-label="Case canvas">
            <svg ref={svgRef} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="canvas-svg" role="group"
              aria-label="Case canvas. Drag cards to arrange them. Red dashed wires are curated interaction pairs. Click pins to add your own links."
              onPointerMove={onSvgPointerMove} onPointerUp={onSvgPointerUp} onPointerLeave={onSvgPointerUp} onWheel={onWheel}>
              <defs>
                <pattern id="grid-dots" width="28" height="28" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="1.6" fill="var(--border-strong)" />
                </pattern>
              </defs>
              <rect className="canvas-bg-rect" x="0" y="0" width={VIEW_W} height={VIEW_H} rx="14" />
              <g transform={`translate(${cam.x},${cam.y}) scale(${cam.k})`}>
                <rect x="-2000" y="-2000" width="5000" height="4000" fill="url(#grid-dots)" onPointerDown={onBgPointerDown} />
                {interactionHits.map((p, i) => {
                  const geo = linkPath({ from: p.a, to: p.b });
                  return (
                    <g key={'ix' + i} pointerEvents="none">
                      <path d={geo.d} fill="none" stroke="#E6455A" strokeWidth="3" strokeDasharray="7 5" strokeLinecap="round" />
                      <text x={geo.mx} y={geo.my} textAnchor="middle" fontSize="13" fontWeight="800" fill="#E6455A" style={{ paintOrder: 'stroke', stroke: 'var(--surface-2)', strokeWidth: 5 }}>!</text>
                    </g>
                  );
                })}
                {links.map((l) => {
                  const geo = linkPath(l);
                  return (
                    <g key={l.id}>
                      <path d={geo.d} fill="none" stroke="transparent" strokeWidth="18" style={{ cursor: 'pointer' }} onPointerDown={(e) => { e.stopPropagation(); }} />
                      <path d={geo.d} fill="none" stroke="var(--accent)" strokeWidth="2.2" strokeLinecap="round" pointerEvents="none" onPointerDown={(e) => { e.stopPropagation(); removeLink(l.id); }} style={{ cursor: 'pointer' }} />
                    </g>
                  );
                })}
                {resolved.map((h, i) => {
                  const pos = positions[h.slug] || { x: 40, y: 40 };
                  const sel = selectedSlug === h.slug;
                  const isPending = pendingFrom === h.slug;
                  const col = colorFor(i);
                  const isAllergyHit = allergyHit.some((x) => x.slug === h.slug);
                  return (
                    <g key={h.slug} className="node-g" transform={`translate(${pos.x},${pos.y})`} tabIndex={0} role="button"
                      aria-label={`${h.inst.code}, ${h.inst.name}. Drag to move, arrow keys nudge.`}
                      onPointerDown={(e) => onNodePointerDown(e, h.slug)} onKeyDown={(e) => onNodeKey(e, h.slug)} onFocus={() => setSelectedSlug(h.slug)}>
                      <rect width={NODE_W} height={NODE_H} rx="16" fill={sel ? 'var(--surface-3)' : 'var(--surface)'} stroke={isAllergyHit ? '#E6455A' : isPending ? 'var(--accent)' : sel ? col : 'var(--border-strong)'} strokeWidth={sel || isPending || isAllergyHit ? 2.6 : 1.4} />
                      <rect width={NODE_W} height={8} rx="4" fill={col} opacity=".85" />
                      <text x="16" y="36" fontSize="18" fontWeight="800" fill="var(--text)" fontFamily="ui-monospace,monospace">{h.inst.code}</text>
                      {isAllergyHit && <text x={NODE_W - 14} y="36" textAnchor="end" fontSize="14" fontWeight="800" fill="#E6455A">ALLERGY?</text>}
                      <text x="16" y="58" fontSize="12.5" fill="var(--text-2)">{trunc(h.inst.name, 31)}</text>
                      <text x="16" y="76" fontSize="11.5" fill="var(--text-3)">{h.inst.cat} · {h.inst.system || h.inst.classKey || ''}</text>
                      <text x="16" y="94" fontSize="11.5" fill="var(--text-3)">{trunc(h.inst.doseNote || h.inst.summary || '', 34)}</text>
                      <g onPointerDown={(e) => onPinDown(e, h.slug, 'in')} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPinDown(e, h.slug, 'in'); } }} tabIndex={0} role="button" style={{ cursor: 'crosshair' }} aria-label={'Input link pin ' + h.inst.code}>
                        <circle cx="0" cy={NODE_H / 2} r="15" fill="transparent" />
                        <circle cx="0" cy={NODE_H / 2} r="7" fill={pendingFrom ? 'var(--accent)' : 'var(--surface-3)'} stroke="var(--accent)" strokeWidth="2" />
                      </g>
                      <g onPointerDown={(e) => onPinDown(e, h.slug, 'out')} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPinDown(e, h.slug, 'out'); } }} tabIndex={0} role="button" style={{ cursor: 'crosshair' }} aria-label={'Output link pin ' + h.inst.code}>
                        <circle cx={NODE_W} cy={NODE_H / 2} r="15" fill="transparent" />
                        <circle cx={NODE_W} cy={NODE_H / 2} r="7" fill={pendingFrom === h.slug ? 'var(--accent)' : 'var(--surface-3)'} stroke="var(--accent)" strokeWidth="2" />
                      </g>
                    </g>
                  );
                })}
                {!resolved.length && <text x={VIEW_W / 2} y={VIEW_H / 2} textAnchor="middle" fontSize="18" fill="var(--text-2)">Add a drug or condition from the palette to begin</text>}
              </g>
            </svg>
            <p className="small muted" style={{ margin: '8px 4px 2px' }}>Drag background to pan · scroll to zoom · red dashed wires = curated interaction pairs · click a manual wire to remove it.</p>
          </section>

          <section className="panel glass" aria-label="Safety alerts">
            <h3>Safety alerts (teaching checks)</h3>
            {!interactionHits.length && !allergyHit.length && !renalCautionDrugs.length && (
              <p className="muted small">No alerts from Medimarick&rsquo;s curated checks. Absence of an alert is <b>not</b> proof this simulated list is safe — interaction lists here are deliberately short.</p>
            )}
            {interactionHits.map((p, i) => (
              <div className="disclaimer" key={i} style={{ marginBottom: 8, borderColor: '#E6455A' }}>
                <b>[{p.severity}] {(bySlug.get(p.a) || {}).code} + {(bySlug.get(p.b) || {}).code}:</b> {p.note}
              </div>
            ))}
            {allergyHit.map((h) => (
              <div className="disclaimer" key={h.slug} style={{ marginBottom: 8, borderColor: '#E6455A' }}>
                <b>Allergy text match:</b> “{allergy}” matches {h.inst.code} ({h.inst.name}) in this simulated case — verify allergy history properly in real care.
              </div>
            ))}
            {renalCautionDrugs.length > 0 && (
              <div className="disclaimer" style={{ marginBottom: 8 }}>
                <b>Renal caution:</b> CrCl {crclVal == null ? '—' : Math.round(crclVal)} ml/min is in the {renalBand ? renalBand.band : ''} band. Drugs needing renal review here: {renalCautionDrugs.map((s) => (bySlug.get(s) || {}).code).join(', ')}. Check drug-specific renal guidance.
              </div>
            )}
            {paracetamol && (
              <div className="disclaimer" style={{ marginBottom: 8 }}>
                <b>Paracetamol teaching check:</b> at {patient.weightKg} kg, 15 mg/kg = {Math.round(L.doseMgPerKg(patient.weightKg, 15))} mg per dose (illustrative). Daily totals must respect the maximum (lower with liver risk/low weight) — confirm in formulary.
              </div>
            )}
          </section>
        </div>

        <aside className="panel glass" aria-label="Inspector">
          <h3>Inspector</h3>
          {selected ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="ticker-badge">{selected.inst.code}</span>
                <span className="badge">{selected.inst.cat}</span>
              </div>
              <h4 style={{ margin: '8px 0 2px', fontSize: 16 }}>{selected.inst.name}</h4>
              <p className="small muted" style={{ marginTop: 0 }}>{selected.inst.system || selected.inst.classKey || ''}</p>
              <p className="small" style={{ lineHeight: 1.6 }}>{selected.inst.summary}</p>
              {selected.inst.doseNote && (
                <div className="spec-mini"><dt>Dose note</dt><dd style={{ maxWidth: 170 }}>{selected.inst.doseNote}</dd></div>
              )}
              {selected.inst.redFlags && selected.inst.redFlags.length > 0 && (
                <div className="inspector-sec"><h4>Red flags</h4><ul style={{ margin: 0, paddingLeft: 18 }}>{selected.inst.redFlags.map((x, i) => <li key={i} className="small">{x}</li>)}</ul></div>
              )}
              {selected.inst.keyRisks && selected.inst.keyRisks.length > 0 && (
                <div className="inspector-sec"><h4>Cautions</h4><ul style={{ margin: 0, paddingLeft: 18 }}>{selected.inst.keyRisks.map((x, i) => <li key={i} className="small">{x}</li>)}</ul></div>
              )}
              <div style={{ display: 'flex', gap: 6, marginTop: 12, flexWrap: 'wrap' }}>
                <a className="btn btn-sm" href={'#/i/' + selected.slug}>Article</a>
                <button type="button" className="btn btn-sm" onClick={() => removeHolding(selected.slug)} disabled={resolved.length <= 1} aria-label={'Remove ' + selected.inst.code}>Remove</button>
              </div>
            </>
          ) : (
            <p className="muted small">Click a card to inspect it.</p>
          )}
          <div className="inspector-sec">
            <h4>Link by list (keyboard fallback)</h4>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <select className="sel" style={{ flex: 1, minWidth: 100 }} value={wireFrom} onChange={(e) => setWireFrom(e.target.value)} aria-label="Link from item">
                <option value="">From…</option>
                {resolved.map((h) => <option key={h.slug} value={h.slug}>{h.inst.code}</option>)}
              </select>
              <span aria-hidden="true" style={{ alignSelf: 'center' }}>→</span>
              <select className="sel" style={{ flex: 1, minWidth: 100 }} value={wireTo} onChange={(e) => setWireTo(e.target.value)} aria-label="Link to item">
                <option value="">To…</option>
                {resolved.map((h) => <option key={h.slug} value={h.slug}>{h.inst.code}</option>)}
              </select>
              <button type="button" className="btn btn-sm" onClick={() => addLink(wireFrom, wireTo)} disabled={!wireFrom || !wireTo}>Link</button>
            </div>
            <p className="small muted">Manual links ({links.length}):</p>
            {links.map((l) => (
              <div className="link-row" key={l.id}>
                <span style={{ flex: 1 }}>{(bySlug.get(l.from) || {}).code} → {(bySlug.get(l.to) || {}).code}</span>
                <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => removeLink(l.id)} aria-label="Remove link">×</button>
              </div>
            ))}
            {!links.length && <p className="small muted">No manual links yet.</p>}
          </div>
        </aside>
      </div>

      <div className="studio-grid-2">
        <section className="panel glass" aria-label="Drug systems breakdown">
          <h3>Drugs by system</h3>
          <Donut items={donutItems} totalLabel={drugSlugs.length + ' drugs'} />
          <div className="legend-list">
            {Object.keys(systemCounts).sort().map((sys) => (
              <div className="legend-row" key={sys}><span>{sys}</span><span className="pct">{systemCounts[sys]}</span></div>
            ))}
            {!drugSlugs.length && <p className="muted small">No drugs in this case yet.</p>}
          </div>
        </section>
        <section className="panel glass" aria-label="Case summary">
          <h3>Case summary (simulated)</h3>
          <table className="data-table"><thead><tr><th>Item</th><th>Detail</th></tr></thead>
            <tbody>
              <tr><td>Patient</td><td>{patient.ageYears}y {patient.sex} · {patient.weightKg} kg · {patient.heightCm} cm</td></tr>
              <tr><td>BP / MAP</td><td>{patient.sbp}/{patient.dbp} · MAP {L.fmtNum(mapVal, 0)}</td></tr>
              <tr><td>Scr</td><td>{patient.scrMgDl} mg/dL · CrCl {L.fmtNum(crclVal, 0)} ml/min</td></tr>
              <tr><td>Drugs</td><td>{drugSlugs.map((s) => (bySlug.get(s) || {}).code).join(', ') || '—'}</td></tr>
              <tr><td>Alerts</td><td>{interactionHits.length} interaction(s) · {allergyHit.length} allergy match(es){renalCautionDrugs.length ? ' · renal caution' : ''}</td></tr>
            </tbody>
          </table>
          <p className="small muted">Export the text summary from the toolbar. Simulated data only — never file in a medical record.</p>
        </section>
      </div>

      <div className="disclaimer" style={{ marginTop: 16 }}>
        <b>Education only:</b> this studio simulates reasoning checks. It does not diagnose, prescribe, or dose.
        Verify every drug, dose, and decision in current formularies/guidelines with qualified professionals.
      </div>
    </div>
  );
}
