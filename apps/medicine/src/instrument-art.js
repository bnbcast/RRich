/* Deterministic per-entry SVG artwork, seeded by slug.
   Scenes: capsule (drugs), organ motifs by system (conditions),
   test tube (labs), clipboard person (practice cases).
   Decorative only — simplified symbols, not anatomical imagery. */
var SYSTEM_COLORS = {
  cardiovascular: '#E6455A', respiratory: '#64B5F6', endocrine: '#FFB020', infectious: '#9CCC65',
  nervous: '#B388FF', gi: '#FFB020', musculoskeletal: '#FF8A65', hematology: '#E53935',
  renal: '#4DD0E1', immune: '#85C88A', labs: '#FFB020', cases: '#B388FF', drugs: '#4F7CFF'
};
var artSeq = 0;
function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function hashSeed(str) {
  var h = 2166136261 >>> 0, s = String(str || '');
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function motif(system, cx, cy, color, rng) {
  var S = 'fill="none" stroke="' + color + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
  if (system === 'cardiovascular') {
    return '<path d="M' + cx + ' ' + (cy + 26) + ' C ' + (cx - 44) + ' ' + (cy - 4) + ', ' + (cx - 22) + ' ' + (cy - 34) + ', ' + cx + ' ' + (cy - 14) + ' C ' + (cx + 22) + ' ' + (cy - 34) + ', ' + (cx + 44) + ' ' + (cy - 4) + ', ' + cx + ' ' + (cy + 26) + ' Z" fill="' + color + '" opacity=".45" stroke="' + color + '" stroke-width="3"/>' +
      '<path d="M' + (cx - 52) + ' ' + (cy - 2) + ' H ' + (cx - 18) + ' L ' + (cx - 6) + ' ' + (cy - 16) + ' L ' + (cx + 8) + ' ' + (cy + 10) + ' L ' + (cx + 18) + ' ' + (cy - 2) + ' H ' + (cx + 52) + '" stroke="#FFFFFF" stroke-width="2.4" fill="none" opacity=".85"/>';
  }
  if (system === 'respiratory') {
    return '<path d="M' + cx + ' ' + (cy - 38) + ' L' + cx + ' ' + (cy - 8) + '" ' + S + '/>' +
      '<path d="M' + cx + ' ' + (cy - 10) + ' C ' + (cx - 34) + ' ' + (cy - 22) + ', ' + (cx - 52) + ' ' + (cy + 2) + ', ' + (cx - 40) + ' ' + (cy + 26) + ' C ' + (cx - 28) + ' ' + (cy + 40) + ', ' + (cx - 10) + ' ' + (cy + 34) + ', ' + cx + ' ' + (cy + 16) + '" fill="' + color + '" opacity=".35" stroke="' + color + '" stroke-width="3"/>' +
      '<path d="M' + cx + ' ' + (cy - 10) + ' C ' + (cx + 34) + ' ' + (cy - 22) + ', ' + (cx + 52) + ' ' + (cy + 2) + ', ' + (cx + 40) + ' ' + (cy + 26) + ' C ' + (cx + 28) + ' ' + (cy + 40) + ', ' + (cx + 10) + ' ' + (cy + 34) + ', ' + cx + ' ' + (cy + 16) + '" fill="' + color + '" opacity=".35" stroke="' + color + '" stroke-width="3"/>';
  }
  if (system === 'nervous') {
    var bumps = '';
    for (var i = 0; i < 5; i++) bumps += '<circle cx="' + (cx - 30 + i * 15) + '" cy="' + (cy - 12 + (i % 2) * 14) + '" r="' + (13 + rng() * 7).toFixed(1) + '" fill="' + color + '" opacity=".4"/>';
    return bumps + '<path d="M' + (cx - 34) + ' ' + (cy + 22) + ' C ' + (cx - 10) + ' ' + (cy + 26) + ', ' + (cx + 16) + ' ' + (cy + 26) + ', ' + (cx + 34) + ' ' + (cy + 18) + '" ' + S + '/>';
  }
  if (system === 'infectious') {
    var spikes = '', j;
    for (j = 0; j < 8; j++) {
      var a = j * Math.PI / 4;
      spikes += '<line x1="' + (cx + 26 * Math.cos(a)).toFixed(1) + '" y1="' + (cy + 26 * Math.sin(a)).toFixed(1) + '" x2="' + (cx + 38 * Math.cos(a)).toFixed(1) + '" y2="' + (cy + 38 * Math.sin(a)).toFixed(1) + '" stroke="' + color + '" stroke-width="3.4" stroke-linecap="round"/>';
    }
    return spikes + '<circle cx="' + cx + '" cy="' + cy + '" r="26" fill="' + color + '" opacity=".4" stroke="' + color + '" stroke-width="3"/>';
  }
  if (system === 'gi') {
    return '<path d="M' + (cx - 30) + ' ' + (cy - 18) + ' C ' + (cx - 44) + ' ' + (cy + 22) + ', ' + (cx + 6) + ' ' + (cy + 38) + ', ' + (cx + 34) + ' ' + (cy + 20) + ' C ' + (cx + 54) + ' ' + (cy + 6) + ', ' + (cx + 34) + ' ' + (cy - 24) + ', ' + (cx + 6) + ' ' + (cy - 18) + ' C ' + (cx - 10) + ' ' + (cy - 14) + ', ' + (cx - 22) + ' ' + (cy - 16) + ', ' + (cx - 30) + ' ' + (cy - 18) + ' Z" fill="' + color + '" opacity=".4" stroke="' + color + '" stroke-width="3"/>';
  }
  if (system === 'musculoskeletal') {
    return '<path d="M' + (cx - 14) + ' ' + (cy - 36) + ' L' + (cx + 8) + ' ' + (cy - 8) + ' L' + (cx - 6) + ' ' + (cy + 22) + '" ' + S + ' stroke-width="5"/>' +
      '<circle cx="' + (cx - 18) + '" cy="' + (cy - 40) + '" r="10" fill="' + color + '" opacity=".5"/><circle cx="' + (cx + 12) + '" cy="' + (cy - 12) + '" r="10" fill="' + color + '" opacity=".5"/><circle cx="' + (cx - 10) + '" cy="' + (cy + 26) + '" r="10" fill="' + color + '" opacity=".5"/>';
  }
  if (system === 'endocrine') {
    return '<path d="M' + cx + ' ' + (cy - 38) + ' C ' + (cx + 24) + ' ' + (cy - 8) + ', ' + (cx + 30) + ' ' + (cy + 18) + ', ' + cx + ' ' + (cy + 38) + ' C ' + (cx - 30) + ' ' + (cy + 18) + ', ' + (cx - 24) + ' ' + (cy - 8) + ', ' + cx + ' ' + (cy - 38) + ' Z" fill="' + color + '" opacity=".45" stroke="' + color + '" stroke-width="3"/>' +
      '<path d="M' + (cx - 40) + ' ' + (cy - 20) + ' C ' + (cx - 16) + ' ' + (cy - 30) + ', ' + (cx + 16) + ' ' + (cy - 30) + ', ' + (cx + 40) + ' ' + (cy - 20) + '" ' + S + '/>';
  }
  if (system === 'renal') {
    return '<path d="M' + (cx - 8) + ' ' + (cy - 36) + ' C ' + (cx - 40) + ' ' + (cy - 20) + ', ' + (cx - 42) + ' ' + (cy + 24) + ', ' + (cx - 6) + ' ' + (cy + 36) + ' C ' + (cx + 22) + ' ' + (cy + 26) + ', ' + (cx + 16) + ' ' + (cy + 2) + ', ' + (cx + 2) + ' ' + (cy - 6) + ' C ' + (cx + 18) + ' ' + (cy - 14) + ', ' + (cx + 16) + ' ' + (cy - 30) + ', ' + (cx - 8) + ' ' + (cy - 36) + ' Z" fill="' + color + '" opacity=".45" stroke="' + color + '" stroke-width="3"/>';
  }
  if (system === 'hematology') {
    return '<path d="M' + cx + ' ' + (cy - 40) + ' C ' + (cx + 26) + ' ' + (cy - 6) + ', ' + (cx + 32) + ' ' + (cy + 20) + ', ' + cx + ' ' + (cy + 38) + ' C ' + (cx - 32) + ' ' + (cy + 20) + ', ' + (cx - 26) + ' ' + (cy - 6) + ', ' + cx + ' ' + (cy - 40) + ' Z" fill="' + color + '" opacity=".7"/>';
  }
  // immune / fallback shield
  return '<path d="M' + cx + ' ' + (cy - 38) + ' L' + (cx + 36) + ' ' + (cy - 26) + ' L' + (cx + 36) + ' ' + (cy + 8) + ' C ' + (cx + 36) + ' ' + (cy + 28) + ', ' + (cx + 18) + ' ' + (cy + 38) + ', ' + cx + ' ' + (cy + 42) + ' C ' + (cx - 18) + ' ' + (cy + 38) + ', ' + (cx - 36) + ' ' + (cy + 28) + ', ' + (cx - 36) + ' ' + (cy + 8) + ' L' + (cx - 36) + ' ' + (cy - 26) + ' Z" fill="' + color + '" opacity=".4" stroke="' + color + '" stroke-width="3"/>';
}

export function renderInstrumentSvg(inst, opts) {
  var o = opts || {};
  var W = o.width || 560, H = o.height || 200;
  var color = SYSTEM_COLORS[inst.classKey] || SYSTEM_COLORS[inst.cat] || '#4F7CFF';
  if (inst.cat === 'Drugs') color = '#4F7CFF';
  if (inst.cat === 'Lab Tests') color = '#FFB020';
  if (inst.cat === 'Practice Cases') color = '#B388FF';
  var rng = mulberry32(hashSeed(inst.slug || inst.code || 'x'));
  var cx = W * 0.5, cy = H * 0.52;
  var scene = '';
  if (inst.cat === 'Drugs') {
    scene = '<g transform="rotate(-24 ' + cx + ' ' + cy + ')">' +
      '<rect x="' + (cx - 62) + '" y="' + (cy - 20) + '" width="124" height="40" rx="20" fill="' + SYSTEM_COLORS[inst.classKey] + '" opacity=".75"/>' +
      '<rect x="' + cx + '" y="' + (cy - 20) + '" width="62" height="40" rx="20" fill="#FFFFFF" opacity=".88"/>' +
      '<line x1="' + cx + '" x2="' + cx + '" y1="' + (cy - 20) + '" y2="' + (cy + 20) + '" stroke="' + color + '" stroke-width="3"/></g>';
  } else if (inst.cat === 'Lab Tests') {
    var bubbles = '';
    for (var i = 0; i < 6; i++) bubbles += '<circle cx="' + (cx - 12 + rng() * 24).toFixed(1) + '" cy="' + (cy + 26 - rng() * 30).toFixed(1) + '" r="' + (2 + rng() * 3).toFixed(1) + '" fill="#FFFFFF" opacity=".7"/>';
    scene = '<path d="M' + (cx - 22) + ' ' + (cy - 44) + ' L' + (cx - 22) + ' ' + (cy + 22) + ' A 22 18 0 0 0 ' + (cx + 22) + ' ' + (cy + 22) + ' L' + (cx + 22) + ' ' + (cy - 44) + '" fill="none" stroke="' + color + '" stroke-width="3.4"/>' +
      '<path d="M' + (cx - 22) + ' ' + (cy - 4) + ' L' + (cx + 22) + ' ' + (cy - 4) + ' L' + (cx + 22) + ' ' + (cy + 22) + ' A 22 18 0 0 1 ' + (cx - 22) + ' ' + (cy + 22) + ' Z" fill="' + color + '" opacity=".4"/>' + bubbles +
      '<line x1="' + (cx - 32) + '" x2="' + (cx + 32) + '" y1="' + (cy - 50) + '" y2="' + (cy - 50) + '" stroke="' + color + '" stroke-width="4" stroke-linecap="round"/>';
  } else if (inst.cat === 'Practice Cases') {
    scene = '<rect x="' + (cx - 30) + '" y="' + (cy - 42) + '" width="60" height="84" rx="7" fill="none" stroke="' + color + '" stroke-width="3.4"/>' +
      '<rect x="' + (cx - 13) + '" y="' + (cy - 52) + '" width="26" height="14" rx="4" fill="' + color + '" opacity=".75"/>' +
      '<circle cx="' + cx + '" cy="' + (cy - 16) + '" r="11" fill="none" stroke="' + color + '" stroke-width="3"/>' +
      '<path d="M' + (cx - 18) + ' ' + (cy + 24) + ' C ' + (cx - 8) + ' ' + (cy + 6) + ', ' + (cx + 8) + ' ' + (cy + 6) + ', ' + (cx + 18) + ' ' + (cy + 24) + '" fill="none" stroke="' + color + '" stroke-width="3"/>' +
      '<path d="M' + (cx - 18) + ' ' + (cy + 34) + ' L' + (cx + 18) + ' ' + (cy + 34) + '" stroke="' + color + '" stroke-width="2.4" opacity=".7"/>';
  } else {
    scene = motif(inst.classKey || inst.sector || 'immune', cx, cy, color, rng);
  }
  var gid = 'mg' + String(inst.slug || 'x').replace(/[^a-z0-9]/gi, '') + '-' + (++artSeq);
  var dots = [1, 2, 3, 4, 5].map(function (i) {
    return '<circle cx="' + (W - 78 + i * 13) + '" cy="' + (H - 18) + '" r="4" fill="' + (i <= (inst.risk || 3) ? color : 'rgba(128,128,140,.35)') + '"/>';
  }).join('');
  var code = esc(String(inst.code || inst.ticker || '').slice(0, 12));
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" role="img" aria-label="' + code + ' artwork (decorative)">' +
    '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + color + '" stop-opacity=".16"/><stop offset="1" stop-color="' + color + '" stop-opacity=".03"/></linearGradient></defs>' +
    '<rect width="' + W + '" height="' + H + '" fill="url(#' + gid + ')"/>' +
    scene +
    '<text x="18" y="46" font-family="ui-monospace,Menlo,Consolas,monospace" font-size="21" font-weight="800" fill="' + color + '" style="paint-order:stroke;stroke:rgba(0,0,0,.4);stroke-width:3">' + code + '</text>' +
    '<text x="18" y="' + (H - 26) + '" font-size="12" fill="' + color + '" opacity=".85" style="paint-order:stroke;stroke:rgba(0,0,0,.35);stroke-width:2.5">artwork — decorative, not anatomical</text>' +
    dots +
    '</svg>';
}
export function artSeedCheck(inst) { return mulberry32(hashSeed(inst.slug || 'x'))(); }
