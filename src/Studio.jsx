import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Donut, BandChart, Scatter, colorFor } from './charts.jsx';

const L = window.RRichLogic;
const D = window.RRichData;
const MAX_HOLDINGS = 8;
const LS_KEY = 'rrich:studio:v2';
const LS_V1 = 'rrich:portfolio:v1';
const NODE_W = 232, NODE_H = 108, VIEW_W = 940, VIEW_H = 540;

function normalize(list) {
  const sum = list.reduce((s, h) => s + (h.weight > 0 ? h.weight : 0), 0);
  if (sum <= 0) return list.map((h, i) => ({ ...h, weight: i === 0 ? 100 : 0 }));
  return list.map((h) => ({ ...h, weight: h.weight / sum * 100 }));
}
function gridPositions(holdings) {
  const pos = {};
  holdings.forEach((h, i) => {
    pos[h.slug] = { x: 34 + (i % 3) * 298, y: 36 + Math.floor(i / 3) * 162 };
  });
  return pos;
}
function chainLinks(holdings) {
  const links = [];
  for (let i = 0; i + 1 < holdings.length; i++) {
    links.push({ id: 'auto-' + holdings[i].slug + '-' + holdings[i + 1].slug, from: holdings[i].slug, to: holdings[i + 1].slug });
  }
  return links;
}
function rulesTextFor(holdings, bySlug) {
  return holdings.map((h) => {
    const inst = bySlug.get(h.slug);
    return '# ' + (inst ? inst.name : h.slug) + '\n' + (inst ? inst.ticker : h.slug.toUpperCase()) + ' target ' + Math.round(h.weight) + '%';
  }).join('\n') + '\nband 5pp';
}
function fromPreset(id, bySlug) {
  const p = D.PRESETS.find((x) => x.id === id) || D.PRESETS[2];
  const holdings = normalize(p.holdings.map((h) => ({ slug: h.slug, weight: h.weight })));
  return { holdings, links: chainLinks(holdings), positions: gridPositions(holdings), presetId: p.id };
}
function validHoldings(list, bySlug) {
  return Array.isArray(list) && list.length > 0 && list.every((h) => h && bySlug.get(h.slug) && isFinite(h.weight));
}
function sanitizePositions(posObj, holdings, fallback) {
  const out = { ...(fallback || gridPositions(holdings)) };
  if (!posObj || typeof posObj !== 'object') return out;
  holdings.forEach((h) => {
    const p = posObj[h.slug];
    if (p && isFinite(p.x) && isFinite(p.y)) {
      out[h.slug] = {
        x: Math.max(6, Math.min(VIEW_W - NODE_W - 6, +p.x)),
        y: Math.max(6, Math.min(VIEW_H - NODE_H - 6, +p.y))
      };
    }
  });
  return out;
}
function initialState(query, bySlug) {
  const q = query || {};
  if (q.p) {
    try {
      const parsed = JSON.parse(decodeURIComponent(escape(atob(q.p))));
      const hs = parsed.holdings || parsed;
      if (validHoldings(hs, bySlug)) {
        const holdings = normalize(hs.slice(0, MAX_HOLDINGS).map((h) => ({ slug: h.slug, weight: Math.max(0, +h.weight) })));
        const links = Array.isArray(parsed.links) ? parsed.links.filter((l) => bySlug.get(l.from) && bySlug.get(l.to)) : chainLinks(holdings);
        const positions = sanitizePositions(parsed.positions, holdings);
        return { holdings, links, positions, presetId: '' };
      }
    } catch (e) { /* fall through */ }
  }
  if (q.preset) return fromPreset(q.preset, bySlug);
  if (q.add && bySlug.get(q.add)) {
    const holdings = [{ slug: q.add, weight: 100 }];
    return { holdings, links: [], positions: { [q.add]: { x: 340, y: 200 } }, presetId: '' };
  }
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (validHoldings(s.holdings, bySlug)) {
        const holdings = normalize(s.holdings.slice(0, MAX_HOLDINGS));
        return {
          holdings,
          links: Array.isArray(s.links) ? s.links.filter((l) => l && bySlug.get(l.from) && bySlug.get(l.to)) : chainLinks(holdings),
          positions: sanitizePositions(s.positions, holdings),
          presetId: s.presetId || '',
          rulesText: typeof s.rulesText === 'string' && s.rulesText.length <= 20000 ? s.rulesText : null,
          bandPp: isFinite(s.bandPp) ? Math.max(0, Math.min(25, +s.bandPp)) : 5
        };
      }
    }
    const v1 = localStorage.getItem(LS_V1);
    if (v1) {
      const s1 = JSON.parse(v1);
      if (validHoldings(s1.holdings, bySlug)) {
        const holdings = normalize(s1.holdings.slice(0, MAX_HOLDINGS));
        return { holdings, links: chainLinks(holdings), positions: gridPositions(holdings), presetId: s1.presetId || '' };
      }
    }
  } catch (e) { /* ignore */ }
  return fromPreset('balanced-core', bySlug);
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
function nowTime() { try { return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }); } catch (e) { return ''; } }
function trunc(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
function loadWidth(key, def, lo, hi) {
  try {
    const v = parseInt(localStorage.getItem(key), 10);
    if (isFinite(v)) return Math.max(lo, Math.min(hi, v));
  } catch (e) { /* ignore */ }
  return def;
}
const RULE_TEMPLATES = [
  { id: 'balanced', label: 'Balanced starter', code: '# Balanced starter\n"IDX30 ETF" target 30%\nRDPT target 25%\nRDS-G target 15%\nRDPU target 15%\nRD-EMAS target 10%\nSR target 5%\nband 5pp' },
  { id: 'sleepwell', label: 'Sleep-well / emergency first', code: '# Cash first, growth second\nRDPU target 50%\nRDPT target 30%\nRDS target 20%\nband 5pp' },
  { id: 'lazyglobal', label: 'Lazy global', code: '# One global core\nVOO target 35%\nVXUS target 15%\nRDS target 30%\nRD-EMAS target 10%\nRDPU target 10%\nband 5pp' },
  { id: 'preservation', label: 'Preservation', code: '# Preservation\nRDPU target 35%\nTD target 35%\nFR target 20%\nRD-EMAS target 10%\nband 3pp' },
  { id: 'lockedcore', label: 'Locked core (lock/min/max)', code: '# Keep cash locked, floor equity exposure\nlock RDPU\nVOO target 30%\nmin VOO 20%\nmax QQQ 15%\n"IDX30 ETF" target 25%\nband 5pp' },
  { id: 'interpreter', label: 'Interpreter tour (preset/add/if)', code: '# Full semantics: load a preset, tweak it\nuse preset balanced-core\nadd RD-EMAS 5%\nif RDPU below 10% then min RDPU 15%\nlock RDPU\nband 5pp' },
  { id: 'surgery', label: 'Universe surgery (keep/remove/scale/echo)', code: '# Shrink the universe, then rebalance\nuse preset balanced-core\nremove SR\nscale RDS-G by 80%\necho "checkpoint: gold added"\nadd RD-EMAS 5%\nlock RDPU\nband 5pp' },
  { id: 'transfers', label: 'Transfers & rounding (move/round/swap)', code: '# Move points between sleeves, then tidy\nuse preset balanced-core\nmove RDS-G -> RD-EMAS 5%\nround RDPT to nearest 5%\nswap RDPU SR\necho "transfers done"\nband 5pp' }
];

export default function Studio({ catalog, bySlug, query, onToast, RiskDots }) {
  const init = useMemo(() => initialState(query || {}, bySlug), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [holdings, setHoldings] = useState(init.holdings);
  const [links, setLinks] = useState(init.links);
  const [positions, setPositions] = useState(init.positions);
  const [presetId, setPresetId] = useState(init.presetId || '');
  const [rulesText, setRulesText] = useState(() => init.rulesText || rulesTextFor(init.holdings, bySlug));
  const [bandPp, setBandPp] = useState(() => (init.bandPp != null ? init.bandPp : 5));
  const [rulesErrors, setRulesErrors] = useState([]);
  const [palTab, setPalTab] = useState('library');
  const [palQuery, setPalQuery] = useState('');
  const [palCat, setPalCat] = useState('');
  const [selectedSlug, setSelectedSlug] = useState(init.holdings[0] ? init.holdings[0].slug : '');
  const [selectedLinkId, setSelectedLinkId] = useState('');
  const [pendingFrom, setPendingFrom] = useState('');
  const [pendingTo, setPendingTo] = useState('');
  const [wireFrom, setWireFrom] = useState('');
  const [wireTo, setWireTo] = useState('');
  const [cam, setCam] = useState({ x: 0, y: 0, k: 1 });
  const [amount, setAmount] = useState(10000000);
  const [years, setYears] = useState(20);
  const [simYear, setSimYear] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(2);
  const [scenarioId, setScenarioId] = useState('');
  const [leftW, setLeftW] = useState(() => loadWidth('rrich:studio-left-w', 264, 210, 360));
  const [rightW, setRightW] = useState(() => loadWidth('rrich:studio-right-w', 310, 260, 460));
  const [sheetOpen, setSheetOpen] = useState('');
  const [ruleTemplateId, setRuleTemplateId] = useState('balanced');
  const rulesGutterRef = useRef(null);
  const [dockTab, setDockTab] = useState('plot');
  const [execSteps, setExecSteps] = useState([]);
  const [execIdx, setExecIdx] = useState(-1);
  const [execRunning, setExecRunning] = useState(false);
  const execStepsRef = useRef([]);
  const execIdxRef = useRef(-1);
  const [savedAt, setSavedAt] = useState('');
  const [logEntries, setLogEntries] = useState(() => [{ t: nowTime(), msg: 'Portfolio Studio ready — drag nodes, click a right pin then a left pin to link correlations.' }]);

  const svgRef = useRef(null);
  const fileRef = useRef(null);
  const dragRef = useRef(null);
  const panRef = useRef(null);
  const undoStack = useRef([]);
  const redoStack = useRef([]);
  const [undoVer, setUndoVer] = useState(0);

  const addLog = useCallback((msg) => {
    setLogEntries((prev) => [{ t: nowTime(), msg }].concat(prev).slice(0, 120));
  }, []);
  const toast = useCallback((m) => { if (onToast) onToast(m); }, [onToast]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({ version: 2, presetId, holdings, links, positions, rulesText, bandPp }));
      setSavedAt(nowTime());
    } catch (e) { /* private mode */ }
  }, [holdings, links, positions, presetId, rulesText, bandPp]);

  const snapshot = useCallback(() => JSON.parse(JSON.stringify({ holdings, links, positions, presetId })), [holdings, links, positions, presetId]);
  const pushUndo = useCallback(() => {
    undoStack.current.push(snapshot());
    if (undoStack.current.length > 40) undoStack.current.shift();
    redoStack.current = [];
    setUndoVer((v) => v + 1);
  }, [snapshot]);
  const applySnap = useCallback((s) => {
    setHoldings(s.holdings); setLinks(s.links); setPositions(s.positions); setPresetId(s.presetId);
    setSelectedSlug((prev) => (s.holdings.some((h) => h.slug === prev) ? prev : (s.holdings[0] || {}).slug || ''));
    setSimYear(0); setPlaying(false);
  }, []);
  const doUndo = useCallback(() => {
    const prev = undoStack.current.pop();
    if (!prev) return;
    redoStack.current.push(snapshot());
    applySnap(prev); setUndoVer((v) => v + 1); addLog('Undo');
  }, [snapshot, applySnap, addLog]);
  const doRedo = useCallback(() => {
    const nxt = redoStack.current.pop();
    if (!nxt) return;
    undoStack.current.push(snapshot());
    applySnap(nxt); setUndoVer((v) => v + 1); addLog('Redo');
  }, [snapshot, applySnap, addLog]);

  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape') { setPendingFrom(''); setPendingTo(''); return; }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); doUndo(); }
      else if ((e.metaKey || e.ctrlKey) && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) { e.preventDefault(); doRedo(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doUndo, doRedo]);

  const resolved = holdings.map((h) => ({ ...h, inst: bySlug.get(h.slug) })).filter((h) => h.inst);
  const stats = useMemo(() => L.portfolioStats(resolved.map((h) => ({
    slug: h.slug, weight: h.weight, expectedReturn: h.inst.expReturn, volatility: h.inst.vol, classKey: h.inst.classKey
  })), { riskFree: 0.04 }), [holdings]); // eslint-disable-line react-hooks/exhaustive-deps
  const riskContribs = useMemo(() => {
    const rc = L.riskContributions(resolved.map((h) => ({ slug: h.slug, weight: h.weight, volatility: h.inst.vol, classKey: h.inst.classKey })));
    const map = {};
    (rc || []).forEach((x) => { map[x.slug] = x.riskContribution; });
    return map;
  }, [holdings]); // eslint-disable-line react-hooks/exhaustive-deps

  const band = useMemo(() => {
    if (!stats) return null;
    return L.monteCarloBand({ expectedReturn: stats.expectedReturn, volatility: stats.volatility, years, paths: 200, seed: 42, initial: amount });
  }, [stats, amount, years]);
  // Full band is always shown; the playhead marker advances with simYear.
  const bandSliced = band;
  const parsedPreview = useMemo(() => L.parseAllocationRules(rulesText), [rulesText]);
  const previewMatched = useMemo(() => {
    if (!parsedPreview) return [];
    const tickers = new Set(resolved.map((h) => h.inst.ticker.toUpperCase()));
    return Object.keys(parsedPreview.weightsByTicker).filter((t) => tickers.has(t));
  }, [parsedPreview, holdings]); // eslint-disable-line react-hooks/exhaustive-deps
  const previewUnknown = useMemo(() => {
    if (!parsedPreview) return [];
    const tickers = new Set(resolved.map((h) => h.inst.ticker.toUpperCase()));
    return Object.keys(parsedPreview.weightsByTicker).filter((t) => !tickers.has(t));
  }, [parsedPreview, holdings]); // eslint-disable-line react-hooks/exhaustive-deps

  execStepsRef.current = execSteps;
  execIdxRef.current = execIdx;
  useEffect(() => {
    if (!execRunning) return undefined;
    const iv = setInterval(() => {
      const steps = execStepsRef.current;
      const next = execIdxRef.current + 1;
      if (next >= steps.length) { setExecRunning(false); return; }
      const step = steps[next];
      execIdxRef.current = next;
      setExecIdx(next);
      setHoldings(step.weights.map((w) => ({ slug: w.slug, weight: w.weight })));
      { const stepSet2 = new Set(step.weights.map((w) => w.slug)); setLinks((prev) => prev.filter((l) => stepSet2.has(l.from) && stepSet2.has(l.to))); }
      addLog('▶ ' + step.label);
      if (next >= steps.length - 1) { setExecRunning(false); addLog('✓ Stepped run complete'); toast('Stepped run complete'); }
    }, 800);
    return () => clearInterval(iv);
  }, [execRunning]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!playing) return;
    const iv = setInterval(() => {
      setSimYear((y) => {
        if (y >= years) { setPlaying(false); return y; }
        return y + 1;
      });
    }, 1000 / speed);
    return () => clearInterval(iv);
  }, [playing, speed, years]);
  useEffect(() => {
    if (playing && simYear >= years) { setPlaying(false); if (band) addLog('Simulation finished — median ' + L.fmtCompactIDR(band.median[years]) + ' at year ' + years + ' (p10 ' + L.fmtCompactIDR(band.p10[years]) + ')'); }
  }, [playing, simYear, years]); // eslint-disable-line react-hooks/exhaustive-deps

  const execLine = execIdx >= 0 && execSteps[execIdx] ? execSteps[execIdx].line : 0;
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

  const corrOf = useCallback((aSlug, bSlug) => {
    const a = bySlug.get(aSlug), b = bySlug.get(bSlug);
    if (!a || !b) return 0;
    return L.defaultCorrelation(a.classKey, b.classKey, aSlug, bSlug);
  }, [bySlug]);

  const selected = resolved.find((h) => h.slug === selectedSlug) || null;
  const selectedLink = links.find((l) => l.id === selectedLinkId) || null;

  const metricTile = (label, value, sub, cls) => (
    <div className="metric glass" key={label}><div className="k">{label}</div><div className={'v ' + (cls || '')}>{value}</div>{sub ? <div className="s">{sub}</div> : null}</div>
  );

  /* ---------- mutations (all push undo first) ---------- */
  function loadPreset(id, silent) {
    pushUndo();
    const loaded = fromPreset(id, bySlug);
    setHoldings(loaded.holdings); setLinks(loaded.links); setPositions(loaded.positions); setPresetId(loaded.presetId);
    setRulesText(rulesTextFor(loaded.holdings, bySlug)); setRulesErrors([]);
    setSelectedSlug(loaded.holdings[0].slug); setSelectedLinkId(''); setPendingFrom(''); setPendingTo('');
    setSimYear(0); setPlaying(false);
    const p = D.PRESETS.find((x) => x.id === id);
    if (!silent) { toast('Loaded preset: ' + (p ? p.title : id)); addLog('Preset loaded: ' + (p ? p.title : id)); }
  }
  function addHolding(slug) {
    if (holdings.some((h) => h.slug === slug)) { setSelectedSlug(slug); toast('Already in portfolio'); return; }
    if (holdings.length >= MAX_HOLDINGS) { toast('Maximum ' + MAX_HOLDINGS + ' holdings — remove one first'); return; }
    pushUndo();
    const share = 100 / (holdings.length + 1);
    const nextHoldings = holdings.map((h) => ({ slug: h.slug, weight: h.weight * (100 - share) / 100 }));
    nextHoldings.push({ slug, weight: share });
    const np = { ...positions };
    np[slug] = { x: 34 + (nextHoldings.length % 3) * 298, y: 36 + Math.floor((nextHoldings.length - 1) / 3) * 162 + 90 };
    setHoldings(normalize(nextHoldings)); setPositions(np); setPresetId('');
    setSelectedSlug(slug); setSimYear(0); setPlaying(false);
    const inst = bySlug.get(slug);
    toast('Added ' + (inst ? inst.ticker : slug)); addLog('Added ' + (inst ? inst.ticker : slug));
  }
  function removeHolding(slug) {
    if (holdings.length <= 1) return;
    pushUndo();
    const inst = bySlug.get(slug);
    setHoldings(normalize(holdings.filter((h) => h.slug !== slug)));
    setLinks(links.filter((l) => l.from !== slug && l.to !== slug));
    setPresetId(''); setSimYear(0); setPlaying(false);
    if (selectedSlug === slug) setSelectedSlug((holdings.find((h) => h.slug !== slug) || {}).slug || '');
    toast('Removed ' + (inst ? inst.ticker : slug)); addLog('Removed ' + (inst ? inst.ticker : slug));
  }
  const weightPushRef = useRef(0);
  function setWeight(idx, value, commit) {
    if (commit && Date.now() - weightPushRef.current > 800) { pushUndo(); weightPushRef.current = Date.now(); }
    const v = Math.max(0, Math.min(100, +value || 0));
    const next = holdings.map((h) => ({ ...h }));
    const others = next.reduce((s, h, i) => (i === idx ? s : s + h.weight), 0);
    const remaining = 100 - v;
    next.forEach((h, i) => { if (i !== idx) h.weight = others > 0 ? h.weight * remaining / others : remaining / Math.max(1, next.length - 1); });
    next[idx].weight = v;
    setHoldings(next); setPresetId(''); setSimYear(0); setPlaying(false);
  }
  function equalWeight() {
    if (!holdings.length) return;
    pushUndo();
    setHoldings(holdings.map((h) => ({ slug: h.slug, weight: 100 / holdings.length })));
    setPresetId(''); setSimYear(0); addLog('Equal-weighted all holdings');
  }
  function addLink(from, to) {
    if (!from || !to || from === to) return;
    if (links.some((l) => (l.from === from && l.to === to) || (l.from === to && l.to === from))) { toast('Link already exists'); return; }
    pushUndo();
    const link = { id: 'l' + Date.now().toString(36) + '-' + from + '-' + to, from, to };
    setLinks(links.concat([link])); setSelectedLinkId(link.id); setPendingFrom(''); setPendingTo('');
    const a = bySlug.get(from), b = bySlug.get(to);
    toast('Linked ' + (a ? a.ticker : from) + ' → ' + (b ? b.ticker : to));
    addLog('Link ' + (a ? a.ticker : from) + ' → ' + (b ? b.ticker : to) + ' (correlation ' + corrOf(from, to).toFixed(2) + ')');
  }
  function removeLink(id) {
    pushUndo();
    const l = links.find((x) => x.id === id);
    setLinks(links.filter((x) => x.id !== id));
    if (selectedLinkId === id) setSelectedLinkId('');
    addLog('Removed link ' + (l ? (bySlug.get(l.from) || {}).ticker + ' → ' + (bySlug.get(l.to) || {}).ticker : id));
  }
  function applyRules() {
    const parsed = L.parseAllocationRules(rulesText);
    setBandPp(parsed.bandPp);
    // Working universe: current holdings, or a preset's holdings if `use preset` is set.
    let work = holdings.map((h) => ({ slug: h.slug, ticker: (bySlug.get(h.slug) || {}).ticker || '', weight: h.weight }));
    let presetUsed = null;
    const presetErrors = [];
    if (parsed.presetRef) {
      const refSlug = String(parsed.presetRef).toLowerCase().replace(/\s+/g, '-');
      const preset = D.PRESETS.find((p) => p.id === refSlug || p.title.toLowerCase() === String(parsed.presetRef).toLowerCase());
      if (preset) {
        presetUsed = preset;
        work = preset.holdings.map((h) => ({ slug: h.slug, ticker: (bySlug.get(h.slug) || {}).ticker || '', weight: h.weight }));
      } else {
        presetErrors.push({ line: 0, text: parsed.presetRef, reason: 'preset not found', hint: 'Try: use preset balanced-core' });
      }
    }
    const workTickers = new Set(work.map((w) => w.ticker.toUpperCase()));
    const referenced = new Set([].concat(Object.keys(parsed.weightsByTicker), Object.keys(parsed.adds || {}), Object.keys(parsed.scales || {}), (parsed.conditionals || []).map((c) => c.targetTicker), (parsed.conditionals || []).map((c) => c.ticker), (parsed.removes || []).map((r) => r.ticker), parsed.only ? parsed.only.tickers : [], (parsed.moves || []).map((m) => m.from), (parsed.moves || []).map((m) => m.to), (parsed.rounds || []).map((r) => r.ticker), (parsed.swaps || []).map((s) => s.a), (parsed.swaps || []).map((s) => s.b)));
    const unknownTickers = Array.from(referenced).filter((t) => !workTickers.has(t));
    const allErrors = parsed.errors.concat(presetErrors, unknownTickers.map((t) => ({ line: 0, text: t, reason: t + ' is not in the working portfolio', hint: 'Add it from the Library first, fix the spelling, or use a preset that contains it' })));
    setRulesErrors(allErrors);
    const matched = work.filter((w) => parsed.weightsByTicker[w.ticker.toUpperCase()] != null);
    const hasAnyAction = matched.length > 0 || parsed.equalize || Object.keys(parsed.adds || {}).length > 0 || (parsed.conditionals || []).length > 0 || presetUsed;
    if (!hasAnyAction) { toast('No rules matched current holdings'); addLog('Rules: no holdings matched'); return; }
    pushUndo();
    const currentWeightsBySlug = {};
    holdings.forEach((h) => { currentWeightsBySlug[h.slug] = h.weight; });
    const exec = L.executeRules(parsed, work, { currentWeightsBySlug });
    if (!exec) { toast('Rules would empty the portfolio — keeping current holdings'); addLog('Rules: would empty portfolio, aborted'); return; }
    const lockSet = new Set((parsed.locks || []).map((t) => String(t).toUpperCase()));
    const fixed = exec.weights.map((w) => ({ slug: w.slug, weight: w.weight }));
    if (presetUsed) { setPositions(gridPositions(fixed)); setLinks(chainLinks(fixed)); }
    setHoldings(fixed);
    { const fixedSet = new Set(fixed.map((h) => h.slug)); setLinks((prev) => prev.filter((l) => fixedSet.has(l.from) && fixedSet.has(l.to))); setPositions((prev) => { const np = {}; fixed.forEach((h) => { np[h.slug] = prev[h.slug] || { x: 40, y: 40 }; }); return np; }); }
    setPresetId(presetUsed && !matched.length && !Object.keys(parsed.adds || {}).length && !parsed.equalize ? presetUsed.id : '');
    setSimYear(0); setPlaying(false);
    toast(presetUsed ? 'Preset loaded via rules: ' + presetUsed.title : 'Rules applied (' + matched.length + ' matched)');
    const extras = [];
    if (lockSet.size) extras.push('locked ' + Array.from(lockSet).join(', '));
    if (parsed.mins && Object.keys(parsed.mins).length) extras.push('mins ' + Object.keys(parsed.mins).map((k) => k + '≥' + parsed.mins[k] + '%').join(', '));
    if (parsed.maxs && Object.keys(parsed.maxs).length) extras.push('maxs ' + Object.keys(parsed.maxs).map((k) => k + '≤' + parsed.maxs[k] + '%').join(', '));
    if (presetUsed) extras.push('preset ' + presetUsed.title);
    if (parsed.equalize) extras.push('equalize baseline');
    if (parsed.adds && Object.keys(parsed.adds).length) extras.push('adds ' + Object.keys(parsed.adds).map((k) => k + '+' + parsed.adds[k] + 'pp').join(', '));
    if (parsed.conditionals && parsed.conditionals.length) extras.push(parsed.conditionals.length + ' conditional(s) evaluated');
    addLog('Rules applied: ' + matched.map((h) => (bySlug.get(h.slug) || {}).ticker + '→' + parsed.weightsByTicker[bySlug.get(h.slug).ticker.toUpperCase()] + '%').join(', ') + ' · band ' + parsed.bandPp + 'pp' + (extras.length ? ' · ' + extras.join(' · ') : '') + (parsed.errors.length ? ' · ' + parsed.errors.length + ' unparsed line(s)' : ''));
  }
  function resolveRulesUniverse(parsed) {
    let work = holdings.map((h) => ({ slug: h.slug, ticker: (bySlug.get(h.slug) || {}).ticker || '', weight: h.weight }));
    let presetUsed = null;
    const presetErrors = [];
    if (parsed.presetRef) {
      const refSlug = String(parsed.presetRef).toLowerCase().replace(/\s+/g, '-');
      const preset = D.PRESETS.find((p) => p.id === refSlug || p.title.toLowerCase() === String(parsed.presetRef).toLowerCase());
      if (preset) {
        presetUsed = preset;
        work = preset.holdings.map((h) => ({ slug: h.slug, ticker: (bySlug.get(h.slug) || {}).ticker || '', weight: h.weight }));
      } else {
        presetErrors.push({ line: 0, text: parsed.presetRef, reason: 'preset not found', hint: 'Try: use preset balanced-core' });
      }
    }
    return { work, presetUsed, presetErrors };
  }
  function prepareExec() {
    const parsed = L.parseAllocationRules(rulesText);
    setBandPp(parsed.bandPp);
    const resolvedUniverse = resolveRulesUniverse(parsed);
    const workTickers = new Set(resolvedUniverse.work.map((w) => w.ticker.toUpperCase()));
    const referenced = new Set([].concat(Object.keys(parsed.weightsByTicker), Object.keys(parsed.adds || {}), Object.keys(parsed.scales || {}), (parsed.conditionals || []).map((c) => c.targetTicker), (parsed.conditionals || []).map((c) => c.ticker), (parsed.removes || []).map((r) => r.ticker), parsed.only ? parsed.only.tickers : [], (parsed.moves || []).map((m) => m.from), (parsed.moves || []).map((m) => m.to), (parsed.rounds || []).map((r) => r.ticker), (parsed.swaps || []).map((s) => s.a), (parsed.swaps || []).map((s) => s.b)));
    const unknownTickers = Array.from(referenced).filter((t) => !workTickers.has(t));
    setRulesErrors(parsed.errors.concat(resolvedUniverse.presetErrors, unknownTickers.map((t) => ({ line: 0, text: t, reason: t + ' is not in the working portfolio', hint: 'Add it from the Library first, or fix the spelling' }))));
    const matched = resolvedUniverse.work.filter((w) => parsed.weightsByTicker[w.ticker.toUpperCase()] != null);
    const hasAction = matched.length > 0 || parsed.equalize || Object.keys(parsed.adds || {}).length > 0 || (parsed.conditionals || []).length > 0 || resolvedUniverse.presetUsed;
    if (!hasAction) { toast('No rules matched current holdings'); addLog('Rules: no holdings matched'); return null; }
    const currentWeightsBySlug = {};
    holdings.forEach((h) => { currentWeightsBySlug[h.slug] = h.weight; });
    const exec = L.executeRules(parsed, resolvedUniverse.work, { currentWeightsBySlug });
    if (!exec) { toast('Rules would empty the portfolio'); addLog('Rules: would empty portfolio, aborted'); return null; }
    return { exec, presetUsed: resolvedUniverse.presetUsed, matched };
  }
  function applyExecStep(i) {
    const steps = execStepsRef.current;
    const step = steps[i];
    if (!step) return;
    execIdxRef.current = i;
    setExecIdx(i);
    setHoldings(step.weights.map((w) => ({ slug: w.slug, weight: w.weight })));
    { const stepSet = new Set(step.weights.map((w) => w.slug)); setLinks((prev) => prev.filter((l) => stepSet.has(l.from) && stepSet.has(l.to))); }
    addLog('▶ Step ' + (i + 1) + '/' + steps.length + ': ' + step.label);
    if (i >= steps.length - 1) { setExecRunning(false); addLog('✓ Stepped run complete'); toast('Stepped run complete'); }
  }
  function startSteppedRun() {
    const prepared = prepareExec();
    if (!prepared || !prepared.exec) return;
    pushUndo();
    if (prepared.presetUsed) {
      setPositions(gridPositions(prepared.presetUsed.holdings));
      setLinks(chainLinks(prepared.presetUsed.holdings));
    }
    setExecSteps(prepared.exec.steps);
    execStepsRef.current = prepared.exec.steps;
    setSimYear(0); setPlaying(false);
    addLog('▶ Stepped run started (' + prepared.exec.steps.length + ' statements)');
    execIdxRef.current = 0;
    setExecIdx(0);
    const first = prepared.exec.steps[0];
    if (first) {
      setHoldings(first.weights.map((w) => ({ slug: w.slug, weight: w.weight })));
      addLog('▶ Step 1/' + prepared.exec.steps.length + ': ' + first.label);
    }
    setExecRunning(true);
  }
  function stepOnce() {
    if (!execSteps.length) { startSteppedRun(); return; }
    setExecRunning(false);
    applyExecStep(Math.min(execIdxRef.current + 1, execSteps.length - 1));
  }
  function stopSteppedRun() {
    setExecRunning(false);
    addLog('■ Stepped run stopped at step ' + (execIdx + 1) + '/' + execSteps.length);
  }
  function exportCsv() {
    const rows = [['slug', 'ticker', 'name', 'weight_pct', 'assumed_return_pct', 'assumed_volatility_pct', 'risk_1_5', 'currency', 'risk_contribution_pct']];
    resolved.slice().sort((a, b) => b.weight - a.weight).forEach((h) => {
      rows.push([h.slug, h.inst.ticker, h.inst.name, h.weight.toFixed(2), (h.inst.expReturn * 100).toFixed(2), (h.inst.vol * 100).toFixed(2), h.inst.risk, h.inst.currency, ((riskContribs[h.slug] || 0) * 100).toFixed(2)].map(csvCell).join(','));
    });
    rows.push(['#', 'RRich educational simulation — illustrative assumptions, not a recommendation', '', '', '', '', '', '', ''].map(csvCell).join(','));
    download('rrich-portfolio.csv', rows.join('\n'), 'text/csv;charset=utf-8');
  }
  function exportJson() {
    download('rrich-portfolio.json', JSON.stringify({ app: 'RRich Portfolio Studio', kind: 'portfolio', version: 1, presetId, disclaimer: 'Educational simulation — illustrative assumptions, not a recommendation.', holdings: resolved.map((h) => ({ slug: h.slug, ticker: h.inst.ticker, weight: +h.weight.toFixed(2) })), links, positions }, null, 2), 'application/json');
  }
  function importJsonFile(ev) {
    const file = ev.target.files && ev.target.files[0];
    if (!file) return;
    if (file.size > 256 * 1024) { toast('Import failed: file too large (max 256KB). Current portfolio unchanged.'); ev.target.value = ''; return; }
    file.text().then((text) => {
      try {
        const data = JSON.parse(text);
        const hs = data.holdings;
        if (!validHoldings(hs, bySlug)) throw new Error('holdings invalid');
        pushUndo();
        const normalized = normalize(hs.slice(0, MAX_HOLDINGS).map((h) => ({ slug: h.slug, weight: Math.max(0, +h.weight) })));
        setHoldings(normalized);
        setLinks(Array.isArray(data.links) ? data.links.filter((l) => l && bySlug.get(l.from) && bySlug.get(l.to) && l.from !== l.to).slice(0, 40) : chainLinks(normalized));
        setPositions(sanitizePositions(data.positions, normalized));
        setPresetId(''); setSelectedSlug(normalized[0].slug); setSimYear(0);
        toast('Portfolio imported'); addLog('Imported portfolio JSON (' + normalized.length + ' holdings)');
      } catch (e) {
        toast('Import failed: invalid RRich portfolio file');
      }
      ev.target.value = '';
    });
  }
  function copyShare() {
    const payloadObj = { holdings: holdings.map((h) => ({ slug: h.slug, weight: Math.round(h.weight * 10) / 10 })), links, positions };
    const payload = btoa(unescape(encodeURIComponent(JSON.stringify(payloadObj))));
    const base = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
    const url = location.origin + base + 'studio?p=' + encodeURIComponent(payload);
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => toast('Share link copied'));
    else toast(url);
  }
  function fitView() { setCam({ x: 0, y: 0, k: 1 }); toast('View reset'); }
  function persistWidth(side, v) {
    try { localStorage.setItem(side === 'left' ? 'rrich:studio-left-w' : 'rrich:studio-right-w', String(Math.round(v))); } catch (e) { /* ignore */ }
  }
  function startResize(side, e) {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    const startX = e.clientX;
    const startW = side === 'left' ? leftW : rightW;
    const isLeft = side === 'left';
    const onMove = (ev) => {
      const delta = ev.clientX - startX;
      const next = isLeft ? startW + delta : startW - delta;
      const clamped = isLeft ? Math.max(210, Math.min(360, next)) : Math.max(260, Math.min(460, next));
      if (isLeft) setLeftW(clamped); else setRightW(clamped);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      document.body.style.cursor = '';
      persistWidth(side, isLeft ? leftWRef.current : rightWRef.current);
    };
    document.body.style.cursor = 'col-resize';
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }
  const leftWRef = useRef(leftW); leftWRef.current = leftW;
  const rightWRef = useRef(rightW); rightWRef.current = rightW;
  function resizeKey(side, e) {
    const step = e.shiftKey ? 24 : 8;
    let d = 0;
    if (e.key === 'ArrowLeft') d = -step;
    else if (e.key === 'ArrowRight') d = step;
    else return;
    e.preventDefault();
    if (side === 'left') { const v = Math.max(210, Math.min(360, leftW + d)); setLeftW(v); persistWidth('left', v); }
    else { const v = Math.max(260, Math.min(460, rightW - d)); setRightW(v); persistWidth('right', v); }
  }

  /* ---------- canvas geometry ---------- */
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
    setSelectedSlug(slug); setSelectedLinkId('');
    const p = positions[slug] || { x: 40, y: 40 };
    dragRef.current = { slug, dx: 0, dy: 0, pushed: false };
    const sp = svgPoint(e);
    dragRef.current.dx = sp.x - cam.x - p.x * cam.k;
    dragRef.current.dy = sp.y - cam.y - p.y * cam.k;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
  }
  function onBgPointerDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    setSelectedSlug(''); setSelectedLinkId(''); setPendingFrom(''); setPendingTo('');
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
    if (side === 'out') {
      if (pendingTo && pendingTo !== slug) { addLink(slug, pendingTo); return; }
      setPendingFrom(slug); setPendingTo(''); setSelectedSlug(slug);
      toast('Now click a left pin to link');
    } else {
      if (pendingFrom && pendingFrom !== slug) { addLink(pendingFrom, slug); return; }
      setPendingTo(slug); setSelectedSlug(slug);
      toast('Now click a right pin to link');
    }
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

  const donutItems = resolved.map((h, i) => ({ label: h.inst.ticker, value: h.weight, color: colorFor(i) }));
  const scatterPts = resolved.map((h, i) => ({ x: h.inst.vol, y: h.inst.expReturn, weight: h.weight / 100, label: h.inst.ticker, color: colorFor(i) }));
  const simIdx = Math.min(simYear, years);
  const canUndo = undoStack.current.length > 0;
  const canRedo = redoStack.current.length > 0;
  void undoVer;

  const linkPath = (l) => {
    const a = positions[l.from] || { x: 0, y: 0 }, b = positions[l.to] || { x: 0, y: 0 };
    const x1 = a.x + NODE_W, y1 = a.y + NODE_H / 2, x2 = b.x, y2 = b.y + NODE_H / 2;
    const off = Math.max(50, Math.abs(x2 - x1) * 0.35);
    return { d: `M${x1} ${y1} C ${x1 + off} ${y1}, ${x2 - off} ${y2}, ${x2} ${y2}`, mx: (x1 + x2) / 2, my: (y1 + y2) / 2 - 10 };
  };

  return (
    <div className="view">
      <div className="sec-head" style={{ marginTop: 0 }}>
        <h1 style={{ margin: 0, fontSize: 30, letterSpacing: '-.02em' }}>Portfolio Studio</h1>
        <span className="badge">Illustrative simulation</span>
        <span className="small muted" aria-live="polite">{savedAt ? 'Saved locally ' + savedAt : ''}</span>
      </div>
      <p className="muted" style={{ maxWidth: 820, lineHeight: 1.6, marginTop: 0 }}>
        Drag holding cards on the canvas. Click a <b>right pin</b>, then a <b>left pin</b>, to link two holdings —
        the wire colour shows their assumed correlation (teal = diversifying, orange/red = moving together).
        Press <b>Run</b> to play the Monte Carlo simulation year by year in the Plot dock.
        Educational only — not financial advice.
      </p>

      <div className="studio-topbar glass" role="toolbar" aria-label="Studio controls">
        <label className="small muted" htmlFor="preset-sel">Preset</label>
        <select id="preset-sel" className="sel" value={presetId} onChange={(e) => loadPreset(e.target.value)} aria-label="Load model portfolio preset">
          <option value="">Custom portfolio</option>
          {D.PRESETS.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
        <button type="button" className="btn btn-sm btn-primary" onClick={() => { if (simYear >= years) setSimYear(0); setPlaying(!playing); addLog(playing ? 'Simulation paused at year ' + simYear : 'Simulation running…'); }} aria-label={playing ? 'Pause simulation' : 'Run simulation'}>{playing ? '❚❚ Pause' : '▶ Run'}</button>
        <button type="button" className="btn btn-sm" disabled={playing || simYear >= years} onClick={() => { setSimYear((y) => Math.min(years, y + 1)); addLog('Stepped to year ' + (simYear + 1)); }} aria-label="Step simulation one year">Step ⏭</button>
        <label className="small muted" htmlFor="speed-sel">Speed</label>
        <select id="speed-sel" className="sel" value={speed} onChange={(e) => setSpeed(+e.target.value)} aria-label="Simulation speed years per second">
          <option value={1}>1 yr/s</option><option value={2}>2 yr/s</option><option value={4}>4 yr/s</option><option value={8}>8 yr/s</option>
        </select>
        <button type="button" className="btn btn-sm" onClick={doUndo} disabled={!canUndo} aria-label="Undo (Control Z)">↩ Undo</button>
        <button type="button" className="btn btn-sm" onClick={doRedo} disabled={!canRedo} aria-label="Redo (Control Shift Z)">↪ Redo</button>
        <button type="button" className="btn btn-sm" onClick={fitView} aria-label="Reset canvas view">⌖ Fit</button>
        <button type="button" className="btn btn-sm mobile-only" onClick={() => setSheetOpen(sheetOpen === 'palette' ? '' : 'palette')} aria-label="Toggle instrument library sheet">Library</button>
        <button type="button" className="btn btn-sm mobile-only" onClick={() => setSheetOpen(sheetOpen === 'inspector' ? '' : 'inspector')} aria-label="Toggle inspector sheet">Inspector</button>
        <span style={{ flex: 1 }} />
        <input ref={fileRef} type="file" accept="application/json,.json" style={{ display: 'none' }} onChange={importJsonFile} aria-label="Import portfolio JSON file" />
        <button type="button" className="btn btn-sm" onClick={() => fileRef.current && fileRef.current.click()}>Import JSON</button>
        <button type="button" className="btn btn-sm" onClick={exportJson}>Export JSON</button>
        <button type="button" className="btn btn-sm" onClick={exportCsv}>Export CSV</button>
        <button type="button" className="btn btn-sm btn-primary" onClick={copyShare}>Copy share link</button>
      </div>
      {presetId && (() => { const p = D.PRESETS.find((x) => x.id === presetId); return p ? <p className="muted small" style={{ margin: '10px 0 0' }}><b>{p.title}</b> ({p.riskLabel}) — {p.desc}</p> : null; })()}
      {pendingFrom && <p className="small" style={{ margin: '10px 0 0', color: 'var(--accent)' }} aria-live="polite">Linking from {(bySlug.get(pendingFrom) || {}).ticker}… click a left pin on another holding (or press Esc via canvas click).</p>}

      <div className="studio3" style={{ '--left-w': leftW + 'px', '--right-w': rightW + 'px' }}>
        <aside className={'palette glass' + (sheetOpen === 'palette' ? ' sheet-open' : ' sheet-hidden')} aria-label="Instrument palette">
          <div className="mobile-only" style={{ justifyContent: 'flex-end', marginBottom: 8 }}>
            <button type="button" className="icon-btn" onClick={() => setSheetOpen('')} aria-label="Close library sheet">×</button>
          </div>
          <div className="tab-row" role="tablist" aria-label="Palette tabs">
            <button type="button" role="tab" aria-selected={palTab === 'library'} className={'tab-btn' + (palTab === 'library' ? ' on' : '')} onClick={() => setPalTab('library')}>Library</button>
            <button type="button" role="tab" aria-selected={palTab === 'holdings'} className={'tab-btn' + (palTab === 'holdings' ? ' on' : '')} onClick={() => setPalTab('holdings')}>Holdings ({resolved.length})</button>
          </div>
          {palTab === 'library' ? (
            <>
              <label className="search-field" style={{ marginBottom: 9 }}>
                <span aria-hidden="true">⌕</span>
                <input type="search" value={palQuery} onChange={(e) => setPalQuery(e.target.value)} placeholder="Search ticker or name…" aria-label="Search instruments" />
              </label>
              <select className="sel" value={palCat} onChange={(e) => setPalCat(e.target.value)} aria-label="Filter by category" style={{ width: '100%' }}>
                <option value="">All categories</option>
                {D.CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <p className="small muted" style={{ margin: '8px 0 0' }}>{holdings.length}/{MAX_HOLDINGS} in portfolio · click +Add to place on canvas</p>
              <div className="palette-list">
                {coreList.slice(0, 70).map((c) => {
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
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {resolved.map((h, i) => (
                <button key={h.slug} type="button" className={'pal-row' + (selectedSlug === h.slug ? ' active' : '')} style={{ textAlign: 'left', cursor: 'pointer' }} onClick={() => { setSelectedSlug(h.slug); toast(h.inst.ticker + ' selected'); }} aria-label={'Select ' + h.inst.ticker + ', ' + Math.round(h.weight) + ' percent'}>
                  <span className="swatch" style={{ background: colorFor(i) }} aria-hidden="true" />
                  <span className="info"><span className="nm">{h.inst.ticker} · {h.inst.name}</span><span className="sb">{Math.round(h.weight)}% · Risk {h.inst.risk}/5</span></span>
                </button>
              ))}
              {!resolved.length && <p className="muted small">No holdings yet — add from Library.</p>}
              <p className="small muted">Tip: arrow keys move the selected node (Shift = faster).</p>
            </div>
          )}
        </aside>

        <div className="dock-resizer" role="separator" aria-orientation="vertical" aria-label="Resize library panel" tabIndex={0}
          onPointerDown={(e) => startResize('left', e)} onKeyDown={(e) => resizeKey('left', e)} />
        <div className="center-col" style={{ minWidth: 0 }}>
          <section className="panel glass canvas-wrap" aria-label="Portfolio canvas">
            <svg ref={svgRef} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="canvas-svg" role="group"
              aria-label="Portfolio canvas. Drag holding cards to arrange them. Click a right pin then a left pin to link correlation. Arrow keys move the selected node."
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
                  const corr = corrOf(l.from, l.to);
                  const col = corr >= 0.8 ? '#FF6482' : corr >= 0.55 ? '#FFB020' : '#00C2A8';
                  const sel = selectedLinkId === l.id;
                  return (
                    <g key={l.id}>
                      <path d={geo.d} fill="none" stroke="transparent" strokeWidth="18" style={{ cursor: 'pointer' }}
                        onPointerDown={(e) => { e.stopPropagation(); setSelectedLinkId(l.id); setSelectedSlug(''); }} />
                      <path d={geo.d} fill="none" stroke={col} strokeWidth={sel ? 5 : 1.6 + Math.abs(corr) * 2.4}
                        strokeDasharray={corr >= 0.8 ? '7 5' : ''} strokeLinecap="round" pointerEvents="none" />
                      <text x={geo.mx} y={geo.my} textAnchor="middle" fontSize="13" fontFamily="ui-monospace,monospace" fontWeight="700"
                        fill={col} style={{ paintOrder: 'stroke', stroke: 'var(--surface-2)', strokeWidth: 5 }} pointerEvents="none">{corr.toFixed(2)}</text>
                    </g>
                  );
                })}
                {resolved.map((h, i) => {
                  const pos = positions[h.slug] || { x: 40, y: 40 };
                  const sel = selectedSlug === h.slug;
                  const isPending = pendingFrom === h.slug || pendingTo === h.slug;
                  const col = colorFor(i);
                  return (
                    <g key={h.slug} className="node-g" transform={`translate(${pos.x},${pos.y})`} tabIndex={0} role="button"
                      aria-label={`${h.inst.ticker}, ${h.inst.name}, ${Math.round(h.weight)} percent. Drag to move, arrow keys nudge.`}
                      onPointerDown={(e) => onNodePointerDown(e, h.slug)} onKeyDown={(e) => onNodeKey(e, h.slug)} onFocus={() => setSelectedSlug(h.slug)}>
                      <rect width={NODE_W} height={NODE_H} rx="16" fill={sel ? 'var(--surface-3)' : 'var(--surface)'}
                        stroke={isPending ? 'var(--accent)' : sel ? col : 'var(--border-strong)'} strokeWidth={sel || isPending ? 2.6 : 1.4} />
                      <rect width={NODE_W} height={8} rx="4" fill={col} opacity=".85" />
                      <text x="16" y="36" fontSize="19" fontWeight="800" fill="var(--text)" fontFamily="ui-monospace,monospace">{h.inst.ticker}</text>
                      <text x={NODE_W - 14} y="36" textAnchor="end" fontSize="17" fontWeight="800" fill={col} fontFamily="ui-monospace,monospace">{Math.round(h.weight)}%</text>
                      <text x="16" y="58" fontSize="12.5" fill="var(--text-2)">{trunc(h.inst.name, 31)}</text>
                      {[1, 2, 3, 4, 5].map((d) => (
                        <circle key={d} cx={18 + (d - 1) * 14} cy="74" r="4.4" fill={d <= h.inst.risk ? col : 'var(--surface-3)'} stroke="var(--border-strong)" strokeWidth=".7" />
                      ))}
                      <text x={NODE_W - 14} y="92" textAnchor="end" fontSize="11.5" fill="var(--text-3)" fontFamily="ui-monospace,monospace">
                        {L.fmtPctAbs(h.inst.expReturn, 0)} · vol {L.fmtPctAbs(h.inst.vol, 0)}
                      </text>
                      <text x="16" y="92" fontSize="11.5" fill="var(--text-3)">risk {h.inst.risk}/5</text>
                      <g onPointerDown={(e) => onPinDown(e, h.slug, 'in')} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPinDown(e, h.slug, 'in'); } }} tabIndex={0} role="button" style={{ cursor: 'crosshair' }} aria-label={'Input pin ' + h.inst.ticker + '. Activate, then activate an output pin to link.'}>
                        <circle cx="0" cy={NODE_H / 2} r="15" fill="transparent" />
                        <circle cx="0" cy={NODE_H / 2} r="7" fill={pendingFrom ? 'var(--accent)' : 'var(--surface-3)'} stroke="var(--accent)" strokeWidth="2" />
                      </g>
                      <g onPointerDown={(e) => onPinDown(e, h.slug, 'out')} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPinDown(e, h.slug, 'out'); } }} tabIndex={0} role="button" style={{ cursor: 'crosshair' }} aria-label={'Output pin ' + h.inst.ticker + '. Activate, then activate an input pin to link.'}>
                        <circle cx={NODE_W} cy={NODE_H / 2} r="15" fill="transparent" />
                        <circle cx={NODE_W} cy={NODE_H / 2} r="7" fill={pendingFrom === h.slug ? 'var(--accent)' : 'var(--surface-3)'} stroke="var(--accent)" strokeWidth="2" />
                      </g>
                    </g>
                  );
                })}
                {!resolved.length && <text x={VIEW_W / 2} y={VIEW_H / 2} textAnchor="middle" fontSize="18" fill="var(--text-2)">Add an instrument from the Library to begin</text>}
              </g>
            </svg>
            <p className="small muted" style={{ margin: '8px 4px 2px' }}>
              Canvas: drag empty space to pan · scroll to zoom · drag cards to arrange · pins = correlation links (label = ρ).
              {simYear > 0 ? ` Simulation at year ${simYear}/${years}.` : ''}
            </p>
          </section>

          <section className="panel glass dock" aria-label="Studio docks">
            <div className="dock-tabs" role="tablist" aria-label="Studio docks">
              {[['plot', 'Plot — Simulation'], ['log', 'Log'], ['rules', 'Rules (code)'], ['stress', 'Stress Tests']].map(([id, label]) => (
                <button key={id} type="button" role="tab" aria-selected={dockTab === id} className={'dock-tab' + (dockTab === id ? ' on' : '')} onClick={() => setDockTab(id)}>{label}</button>
              ))}
            </div>
            <div className="dock-body">
              {dockTab === 'plot' && (
                <div>
                  <div className="ctl-row">
                    <label htmlFor="st-amount">Starting amount (Rp)</label>
                    <input id="st-amount" type="range" min="1000000" max="200000000" step="1000000" value={amount} onChange={(e) => { setAmount(+e.target.value); setSimYear(0); setPlaying(false); }} />
                    <output>{L.fmtCompactIDR(amount)}</output>
                  </div>
                  <div className="ctl-row">
                    <label htmlFor="st-years">Horizon (years)</label>
                    <input id="st-years" type="range" min="1" max="40" step="1" value={years} onChange={(e) => { setYears(+e.target.value); setSimYear(0); setPlaying(false); }} />
                    <output>{years} yrs</output>
                  </div>
                  {band && bandSliced && (
                    <>
                      <div className="sim-readout" aria-live="polite" style={{ marginBottom: 10 }}>
                        Year {simIdx}/{years} · Median {L.fmtCompactIDR(bandSliced.median[simIdx])} · p10 {L.fmtCompactIDR(bandSliced.p10[simIdx])} · p90 {L.fmtCompactIDR(bandSliced.p90[simIdx])}
                        {playing ? ' · ▶ running' : ''}
                      </div>
                      <BandChart band={bandSliced} marker={simIdx} formatY={(v) => L.fmtCompactIDR(v)} title={'Simulated portfolio growth over ' + years + ' years, playhead at year ' + simIdx} />
                    </>
                  )}
                </div>
              )}
              {dockTab === 'log' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span className="small muted">Studio event log (serial-monitor analogue). {logEntries.length} entries.</span>
                    <button type="button" className="btn btn-sm" onClick={() => setLogEntries([])}>Clear log</button>
                  </div>
                  <div className="log-pane" aria-label="Studio log" tabIndex={0}>
                    {logEntries.length ? logEntries.map((e, i) => (
                      <div key={i}><span className="lt-time">[{e.t}]</span> {e.msg}</div>
                    )) : <div>Log cleared.</div>}
                  </div>
                </div>
              )}
              {dockTab === 'rules' && (
                <div>
                  <p className="small muted" style={{ marginTop: 0 }}>
                    Allocation-as-code (sketch analogue). One holding per line: <span className="mono">TICKER target 20%</span> · <span className="mono">band 5pp</span> for the drift band ·
                    lines starting with <span className="mono">#</span> are comments. Apply sets matched tickers to their targets; the remainder is shared by the rest proportionally.
                  </p>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10, alignItems: 'center' }}>
                    <label className="small muted" htmlFor="rule-tpl">Template</label>
                    <select id="rule-tpl" className="sel" value={ruleTemplateId} onChange={(e) => setRuleTemplateId(e.target.value)} aria-label="Rules template">
                      {RULE_TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                    </select>
                    <button type="button" className="btn btn-sm" onClick={() => { const t = RULE_TEMPLATES.find((x) => x.id === ruleTemplateId); if (t) { setRulesText(t.code); setRulesErrors([]); addLog('Rules template loaded: ' + t.label); } }}>Load template</button>
                    <span className="small muted">Educational illustrative allocations — not recommendations or auto-trading.</span>
                  </div>
                  <div className="rules-editor">
                    <div className="rules-gutter" ref={rulesGutterRef} aria-hidden="true">
                      {rulesText.split('\n').map((_, i) => {
                        const hasErr = parsedPreview && parsedPreview.errors.some((e) => e.line === i + 1);
                        const isExec = execLine === i + 1 && execLine > 0;
                        return <div key={i} className={hasErr ? 'gutter-err' : isExec ? 'gutter-exec' : ''}>{i + 1}</div>;
                      })}
                    </div>
                    <textarea className="rules-area" value={rulesText} spellCheck={false}
                      onChange={(e) => setRulesText(e.target.value)}
                      onScroll={(e) => { if (rulesGutterRef.current) rulesGutterRef.current.scrollTop = e.currentTarget.scrollTop; }}
                      aria-label="Allocation rules editor. One ticker target per line, for example BBCA target 20 percent." />
                  </div>
                  {parsedPreview && (
                    <div className="rules-preview" aria-live="polite">
                      <span className="muted">Preview: </span>
                      <b>{previewMatched.length}</b> holding{previewMatched.length === 1 ? '' : 's'} matched · targets total <b>{parsedPreview.totalPct.toFixed(1)}%</b> · band <b>±{parsedPreview.bandPp}pp</b>
                      {parsedPreview.locks && parsedPreview.locks.length > 0 && <> · locked <b>{parsedPreview.locks.join(', ')}</b></>}
                      {parsedPreview.mins && Object.keys(parsedPreview.mins).length > 0 && <> · min {Object.keys(parsedPreview.mins).map((k) => k + '≥' + parsedPreview.mins[k] + '%').join(', ')}</>}
                      {parsedPreview.maxs && Object.keys(parsedPreview.maxs).length > 0 && <> · max {Object.keys(parsedPreview.maxs).map((k) => k + '≤' + parsedPreview.maxs[k] + '%').join(', ')}</>}
                      {parsedPreview.presetRef ? <> · preset <b>{parsedPreview.presetRef}</b></> : null}
                      {parsedPreview.equalize ? <> · <b>equalize</b></> : null}
                      {parsedPreview.adds && Object.keys(parsedPreview.adds).length > 0 && <> · adds {Object.keys(parsedPreview.adds).map((k) => k + '+' + parsedPreview.adds[k] + 'pp').join(', ')}</>}
                      {parsedPreview.conditionals && parsedPreview.conditionals.length > 0 && <> · {parsedPreview.conditionals.length} conditional(s)</>}
                      {parsedPreview.only ? <> · keep only <b>{parsedPreview.only.tickers.join(', ')}</b></> : null}
                      {parsedPreview.removes && parsedPreview.removes.length > 0 && <> · remove <b>{parsedPreview.removes.map((r) => r.ticker).join(', ')}</b></>}
                      {parsedPreview.scales && Object.keys(parsedPreview.scales).length > 0 && <> · scale {Object.keys(parsedPreview.scales).map((k) => k + '×' + parsedPreview.scales[k]).join(', ')}</>}
                      {parsedPreview.echoes && parsedPreview.echoes.length > 0 && <> · {parsedPreview.echoes.length} echo(s)</>}
                      {parsedPreview.moves && parsedPreview.moves.length > 0 && <> · move {parsedPreview.moves.map((m) => m.from + '→' + m.to + ' ' + m.amount + '%').join(', ')}</>}
                      {parsedPreview.rounds && parsedPreview.rounds.length > 0 && <> · round {parsedPreview.rounds.map((r) => r.ticker + '→' + r.step + '%').join(', ')}</>}
                      {parsedPreview.swaps && parsedPreview.swaps.length > 0 && <> · swap {parsedPreview.swaps.map((s) => s.a + '↔' + s.b).join(', ')}</>}
                      {previewUnknown.length > 0 && <span className="neg"> · not in portfolio: {previewUnknown.join(', ')}</span>}
                      {parsedPreview.duplicates.length > 0 && <span className="neg"> · duplicate lines: {parsedPreview.duplicates.join(', ')}</span>}
                    </div>
                  )}
                  {(rulesErrors.length > 0 || (parsedPreview && parsedPreview.errors.length > 0)) && (
                    <div className="neg small" role="alert" style={{ marginTop: 8, lineHeight: 1.6 }}>
                      {(rulesErrors.length ? rulesErrors : parsedPreview.errors).map((e, i) => (
                        <div key={i}>{e.line ? 'Line ' + e.line + ': ' : ''}{e.text ? '"' + e.text + '" — ' : ''}{e.reason}{e.hint ? ' · ' + e.hint : ''}</div>
                      ))}
                    </div>
                  )}
                  <div className="insert-chips" aria-label="Insert holding into rules">
                    {resolved.map((h) => (
                      <button key={h.slug} type="button" onClick={() => setRulesText((prev) => prev.replace(/\s*$/, '') + '\n' + h.inst.ticker + ' target ' + Math.round(h.weight) + '%')}
                        aria-label={'Insert ' + h.inst.ticker + ' rule line'}>+ {h.inst.ticker}</button>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                    <button type="button" className="btn btn-sm btn-primary" onClick={applyRules}>▶ Apply rules</button>
                    <button type="button" className="btn btn-sm" onClick={startSteppedRun} disabled={execRunning} aria-label="Run rules step by step">▶▶ Run stepped</button>
                    <button type="button" className="btn btn-sm" onClick={stepOnce} disabled={execRunning} aria-label="Step rules interpreter one statement">Step ⏭</button>
                    {execRunning && <button type="button" className="btn btn-sm" onClick={stopSteppedRun} aria-label="Stop stepped run">■ Stop</button>}
                    {execSteps.length > 0 && <span className="small mono muted" aria-live="polite">Step {Math.max(0, execIdx + 1)}/{execSteps.length}{execSteps[execIdx] ? ': ' + execSteps[execIdx].label : ''}</span>}
                    <button type="button" className="btn btn-sm" onClick={() => { setRulesText(rulesTextFor(holdings, bySlug)); setRulesErrors([]); }}>Regenerate from holdings</button>
                    <span className="small muted" style={{ alignSelf: 'center' }}>Syntax: <span className="mono">TICKER target 20%</span> · <span className="mono">TICKER: 20%</span> · <span className="mono">"IDX30 ETF" 30%</span> · <span className="mono">band 5pp</span> · <span className="mono">lock TICKER</span> (keep weight) · <span className="mono">min/max TICKER N%</span> · <span className="mono">add TICKER N%</span> · <span className="mono">equalize</span> · <span className="mono">use preset balanced-core</span> · <span className="mono">if TICKER above N% then max TICKER M%</span> · <span className="mono">remove TICKER</span> · <span className="mono">keep only A, B</span> · <span className="mono">scale TICKER by 80%</span> · <span className="mono">echo "note"</span> · <span className="mono">move A -&gt; B 10%</span> · <span className="mono">round A to nearest 5%</span> · <span className="mono">swap A B</span> · <span className="mono"># comments</span> · comma decimals accepted (12,5%)</span>
                  </div>
                </div>
              )}
              {dockTab === 'stress' && (
                <div>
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
                  {!scenario && <p className="small muted" style={{ marginTop: 12 }}>Pick a scenario above to stress-test the current allocations.</p>}
                </div>
              )}
            </div>
          </section>
        </div>

        <div className="dock-resizer" role="separator" aria-orientation="vertical" aria-label="Resize inspector panel" tabIndex={0}
          onPointerDown={(e) => startResize('right', e)} onKeyDown={(e) => resizeKey('right', e)} />
        <aside className={'panel glass inspector-panel' + (sheetOpen === 'inspector' ? ' sheet-open' : ' sheet-hidden')} aria-label="Inspector">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0 }}>Inspector</h3>
            <button type="button" className="icon-btn mobile-only" onClick={() => setSheetOpen('')} aria-label="Close inspector sheet">×</button>
          </div>
          {selected ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="ticker-badge">{selected.inst.ticker}</span>
                <RiskDots level={selected.inst.risk} />
              </div>
              <h4 style={{ margin: '8px 0 2px', fontSize: 16 }}>{selected.inst.name}</h4>
              <p className="small muted" style={{ marginTop: 0 }}>{selected.inst.cat} · {selected.inst.sector}</p>
              <dl style={{ margin: 0 }}>
                <div className="spec-mini"><dt>Market</dt><dd>{selected.inst.market}</dd></div>
                <div className="spec-mini"><dt>Currency</dt><dd>{selected.inst.currency}</dd></div>
                <div className="spec-mini"><dt>Assumed return*</dt><dd>{L.fmtPctAbs(selected.inst.expReturn, 1)} / yr</dd></div>
                <div className="spec-mini"><dt>Assumed volatility*</dt><dd>{L.fmtPctAbs(selected.inst.vol, 1)} / yr</dd></div>
                <div className="spec-mini"><dt>Risk contribution</dt><dd>{((riskContribs[selected.slug] || 0) * 100).toFixed(1)}% of portfolio risk</dd></div>
              </dl>
              <div className="inspector-sec">
                <h4>Allocation</h4>
                <input type="range" min="0" max="100" step="1" value={Math.round(selected.weight)} disabled={resolved.length <= 1}
                  onChange={(e) => setWeight(holdings.findIndex((h) => h.slug === selected.slug), e.target.value, true)}
                  aria-label={selected.inst.ticker + ' allocation percent'} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <output className="mono" style={{ fontWeight: 800 }}>{Math.round(selected.weight)}%</output>
                  <span style={{ display: 'flex', gap: 6 }}>
                    <a className="btn btn-sm" href={'#/i/' + selected.slug}>Article</a>
                    <button type="button" className="btn btn-sm" onClick={() => removeHolding(selected.slug)} disabled={resolved.length <= 1} aria-label={'Remove ' + selected.inst.ticker}>Remove</button>
                  </span>
                </div>
              </div>
              <div className="inspector-sec">
                <h4>Links ({links.filter((l) => l.from === selected.slug || l.to === selected.slug).length})</h4>
                {links.filter((l) => l.from === selected.slug || l.to === selected.slug).map((l) => {
                  const other = l.from === selected.slug ? l.to : l.from;
                  const corr = corrOf(l.from, l.to);
                  return (
                    <div className="link-row" key={l.id}>
                      <button type="button" className="btn btn-sm" style={{ flex: 1 }} onClick={() => setSelectedLinkId(l.id)} aria-label={'Inspect link to ' + (bySlug.get(other) || {}).ticker}>
                        ↔ {(bySlug.get(other) || {}).ticker} <span className="mono muted">ρ {corr.toFixed(2)}</span>
                      </button>
                      <button type="button" className="icon-btn" style={{ width: 34, height: 34 }} onClick={() => removeLink(l.id)} aria-label={'Remove link to ' + (bySlug.get(other) || {}).ticker}>×</button>
                    </div>
                  );
                })}
                {!links.some((l) => l.from === selected.slug || l.to === selected.slug) && <p className="small muted">No links — click this card&rsquo;s right pin, then another card&rsquo;s left pin.</p>}
              </div>
            </>
          ) : (
            <p className="muted small">Click a holding card on the canvas (or in the Holdings tab) to inspect it. Click empty canvas to deselect.</p>
          )}

          {selectedLink && (() => {
            const a = bySlug.get(selectedLink.from), b = bySlug.get(selectedLink.to);
            if (!a || !b) return null;
            const corr = corrOf(selectedLink.from, selectedLink.to);
            const pair = L.portfolioStats([
              { slug: a.slug, weight: 50, expectedReturn: a.expReturn, volatility: a.vol, classKey: a.classKey },
              { slug: b.slug, weight: 50, expectedReturn: b.expReturn, volatility: b.vol, classKey: b.classKey }
            ]);
            return (
              <div className="inspector-sec" aria-live="polite">
                <h4>Link: {a.ticker} ↔ {b.ticker}</h4>
                <div className="spec-mini"><dt>Assumed correlation ρ</dt><dd className="mono">{corr.toFixed(2)}</dd></div>
                <div className="spec-mini"><dt>50/50 combined volatility</dt><dd>{pair ? L.fmtPctAbs(pair.volatility, 1) : '—'}</dd></div>
                <div className="spec-mini"><dt>Weighted-avg volatility</dt><dd>{pair ? L.fmtPctAbs(pair.weightedAvgVolatility, 1) : '—'}</dd></div>
                <p className="small muted">
                  {corr >= 0.8 ? 'Moving together strongly — limited diversification between these two. Dashed red wire.' :
                    corr >= 0.55 ? 'Highly correlated — treat as nearly one position.' :
                    corr >= 0.25 ? 'Moderately correlated — some diversification benefit.' :
                    'Weakly correlated — this pair genuinely diversifies.'}
                </p>
                <button type="button" className="btn btn-sm" onClick={() => removeLink(selectedLink.id)}>Remove link</button>
              </div>
            );
          })()}

          <div className="inspector-sec">
            <h4>Wire by list (keyboard fallback)</h4>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <select className="sel" style={{ flex: 1, minWidth: 100 }} value={wireFrom} onChange={(e) => setWireFrom(e.target.value)} aria-label="Link from holding">
                <option value="">From…</option>
                {resolved.map((h) => <option key={h.slug} value={h.slug}>{h.inst.ticker}</option>)}
              </select>
              <span aria-hidden="true" style={{ alignSelf: 'center' }}>→</span>
              <select className="sel" style={{ flex: 1, minWidth: 100 }} value={wireTo} onChange={(e) => setWireTo(e.target.value)} aria-label="Link to holding">
                <option value="">To…</option>
                {resolved.map((h) => <option key={h.slug} value={h.slug}>{h.inst.ticker}</option>)}
              </select>
              <button type="button" className="btn btn-sm" onClick={() => addLink(wireFrom, wireTo)} disabled={!wireFrom || !wireTo}>Link</button>
            </div>
            <p className="small muted">All links ({links.length}):</p>
            {links.map((l) => (
              <div className="link-row" key={l.id}>
                <span style={{ flex: 1 }}>{(bySlug.get(l.from) || {}).ticker} ↔ {(bySlug.get(l.to) || {}).ticker} <span className="mono muted">ρ {corrOf(l.from, l.to).toFixed(2)}</span></span>
                <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => removeLink(l.id)} aria-label="Remove link">×</button>
              </div>
            ))}
            {!links.length && <p className="small muted">No links yet.</p>}
          </div>

          <div className="inspector-sec">
            <h4>Portfolio totals</h4>
            {stats ? (
              <dl style={{ margin: 0 }}>
                <div className="spec-mini"><dt>Assumed return</dt><dd>{L.fmtPctAbs(stats.expectedReturn, 1)} / yr</dd></div>
                <div className="spec-mini"><dt>Volatility</dt><dd>{L.fmtPctAbs(stats.volatility, 1)} / yr</dd></div>
                <div className="spec-mini"><dt>Sharpe (vs 4%)</dt><dd>{stats.sharpe == null ? '—' : stats.sharpe.toFixed(2)}</dd></div>
                <div className="spec-mini"><dt>Rebalance band</dt><dd>±{bandPp}pp drift</dd></div>
              </dl>
            ) : <p className="muted small">Add holdings to compute totals.</p>}
            <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-sm" onClick={equalWeight} disabled={!resolved.length}>Equal weight</button>
              <a className="btn btn-sm" href="#/learn">Learn →</a>
            </div>
          </div>
        </aside>
      </div>

      {stats && (
        <section className="metrics-grid" aria-label="Portfolio metrics" style={{ marginTop: 16 }} aria-live="polite">
          {metricTile('Assumed return', L.fmtPctAbs(stats.expectedReturn, 1), 'per year, illustrative', stats.expectedReturn >= 0.04 ? 'pos' : '')}
          {metricTile('Volatility', L.fmtPctAbs(stats.volatility, 1), 'weighted avg ' + L.fmtPctAbs(stats.weightedAvgVolatility, 1))}
          {metricTile('Sharpe ratio', stats.sharpe == null ? '—' : stats.sharpe.toFixed(2), 'vs 4% assumed risk-free')}
          {metricTile('Diversification ratio', stats.diversificationRatio == null ? '—' : stats.diversificationRatio.toFixed(2), 'avg vol ÷ portfolio vol')}
          {metricTile('Effective holdings', stats.effectiveHoldings == null ? '—' : stats.effectiveHoldings.toFixed(1), 'concentration-adjusted count')}
          {metricTile('Links on canvas', String(links.length), links.length ? 'correlation wires' : 'link two pins to add')}
        </section>
      )}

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
            <table className="data-table"><thead><tr><th>Ticker</th><th>Share</th><th>Risk contrib.</th></tr></thead>
              <tbody>{resolved.map((h) => <tr key={h.slug}><td className="mono">{h.inst.ticker}</td><td>{h.weight.toFixed(1)}%</td><td>{((riskContribs[h.slug] || 0) * 100).toFixed(1)}%</td></tr>)}</tbody>
            </table>
          </details>
        </section>
        <section className="panel glass" aria-label="Risk return scatter">
          <h3>Risk vs Assumed Return</h3>
          <Scatter points={scatterPts} />
        </section>
      </div>

      <div className="disclaimer" style={{ marginTop: 16 }}>
        <b>Remember:</b> links show <i>assumed</i> correlations between asset classes, not live relationships.
        The simulation is illustrative — not a forecast, recommendation, or personalized advice.
        Correlations often rise in panics (equities, credit, commodities and crypto may fall together), while bonds/gold help mainly in deflationary flight-to-quality — diversification that works on average may fail when most needed.
      </div>
    </div>
  );
}
