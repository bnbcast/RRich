/* Deterministic per-ingredient SVG artwork, seeded by slug.
   Family scenes: drumstick/fish (proteins), leaf (produce), jar (pantry),
   bottle/egg (dairy), pouch (spices), flame (techniques), cloche (dishes),
   cup+straw (beverages). Decorative only — not photographs or market data. */
var CAT_COLORS = {
  'Proteins': '#E85D04', 'Produce': '#2FBF71', 'Pantry': '#FFB020', 'Dairy & Eggs': '#64B5F6',
  'Spices & Sauces': '#E6455A', 'Techniques': '#FF7A1A', 'Dishes & Menus': '#B388FF', 'Beverages': '#00C2A8'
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
function sceneFor(inst, W, H, color, rng) {
  var cx = W * 0.5, cy = H * 0.54, S = 'fill="none" stroke="' + color + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
  var slug = inst.slug || '';
  if (inst.cat === 'Proteins') {
    if (/salmon|tuna|shrimp/.test(slug)) {
      return '<path d="M' + (cx - 70) + ' ' + cy + ' Q ' + cx + ' ' + (cy - 34) + ' ' + (cx + 58) + ' ' + cy + ' Q ' + cx + ' ' + (cy + 34) + ' ' + (cx - 70) + ' ' + cy + ' Z" fill="' + color + '" opacity=".35" stroke="' + color + '" stroke-width="3"/>' +
        '<polygon points="' + (cx - 70) + ',' + cy + ' ' + (cx - 96) + ',' + (cy - 22) + ' ' + (cx - 96) + ',' + (cy + 22) + '" fill="' + color + '" opacity=".5"/>' +
        '<circle cx="' + (cx + 38) + '" cy="' + (cy - 6) + '" r="4" fill="' + color + '"/>';
    }
    return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="52" ry="34" fill="' + color + '" opacity=".4" transform="rotate(-24 ' + cx + ' ' + cy + ')"/>' +
      '<path d="M' + (cx + 34) + ' ' + (cy + 20) + ' L' + (cx + 62) + ' ' + (cy + 38) + '" ' + S + '/>' +
      '<circle cx="' + (cx + 68) + '" cy="' + (cy + 42) + '" r="9" fill="none" stroke="' + color + '" stroke-width="3"/>' +
      '<circle cx="' + (cx + 82) + '" cy="' + (cy + 34) + '" r="9" fill="none" stroke="' + color + '" stroke-width="3"/>';
  }
  if (inst.cat === 'Produce') {
    if (slug === 'carrot') return '<path d="M' + cx + ' ' + (cy - 34) + ' L' + (cx + 20) + ' ' + (cy + 30) + ' L' + (cx - 20) + ' ' + (cy + 30) + ' Z" fill="' + color + '" opacity=".45" stroke="' + color + '" stroke-width="3"/>' + '<path d="M' + cx + ' ' + (cy - 34) + ' C ' + (cx - 14) + ' ' + (cy - 52) + ', ' + (cx - 24) + ' ' + (cy - 58) + ', ' + (cx - 30) + ' ' + (cy - 62) + ' M' + cx + ' ' + (cy - 34) + ' C ' + (cx + 4) + ' ' + (cy - 56) + ', ' + (cx + 8) + ' ' + (cy - 64) + ', ' + (cx + 10) + ' ' + (cy - 68) + '" ' + S + '/>';
    return '<path d="M' + (cx - 58) + ' ' + (cy + 34) + ' C ' + (cx - 30) + ' ' + (cy - 42) + ', ' + (cx + 34) + ' ' + (cy - 46) + ', ' + (cx + 62) + ' ' + (cy - 30) + ' C ' + (cx + 40) + ' ' + (cy + 30) + ', ' + (cx - 20) + ' ' + (cy + 40) + ', ' + (cx - 58) + ' ' + (cy + 34) + ' Z" fill="' + color + '" opacity=".4" stroke="' + color + '" stroke-width="3"/>' +
      '<path d="M' + (cx - 48) + ' ' + (cy + 28) + ' C ' + (cx - 10) + ' ' + (cy - 6) + ', ' + (cx + 22) + ' ' + (cy - 18) + ', ' + (cx + 50) + ' ' + (cy - 24) + '" ' + S + '/>';
  }
  if (inst.cat === 'Pantry') {
    return '<rect x="' + (cx - 34) + '" y="' + (cy - 22) + '" width="68" height="62" rx="8" fill="' + color + '" opacity=".3" stroke="' + color + '" stroke-width="3"/>' +
      '<rect x="' + (cx - 28) + '" y="' + (cy - 34) + '" width="56" height="14" rx="4" fill="' + color + '" opacity=".7"/>' +
      '<rect x="' + (cx - 20) + '" y="' + (cy + 2) + '" width="40" height="24" rx="3" fill="none" stroke="' + color + '" stroke-width="2.4"/>';
  }
  if (inst.cat === 'Dairy & Eggs') {
    if (slug === 'egg') return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="34" ry="44" fill="' + color + '" opacity=".35" stroke="' + color + '" stroke-width="3"/>' + '<circle cx="' + cx + '" cy="' + (cy + 8) + '" r="13" fill="' + color + '" opacity=".55"/>';
    if (slug === 'cheddar-cheese') return '<polygon points="' + (cx - 52) + ',' + (cy + 30) + ' ' + (cx + 52) + ',' + (cy + 30) + ' ' + (cx + 52) + ',' + (cy - 6) + ' ' + (cx - 52) + ',' + (cy - 30) + '" fill="' + color + '" opacity=".4" stroke="' + color + '" stroke-width="3"/>' + '<circle cx="' + (cx - 8) + '" cy="' + (cy + 12) + '" r="7" fill="none" stroke="' + color + '" stroke-width="2.4"/><circle cx="' + (cx + 22) + '" cy="' + (cy - 2) + '" r="5" fill="none" stroke="' + color + '" stroke-width="2.4"/>';
    return '<path d="M' + (cx - 16) + ' ' + (cy - 40) + ' L' + (cx + 16) + ' ' + (cy - 40) + ' L' + (cx + 20) + ' ' + (cy - 14) + ' L' + (cx + 28) + ' ' + (cy + 40) + ' L' + (cx - 28) + ' ' + (cy + 40) + ' L' + (cx - 20) + ' ' + (cy - 14) + ' Z" fill="' + color + '" opacity=".35" stroke="' + color + '" stroke-width="3"/>';
  }
  if (inst.cat === 'Spices & Sauces') {
    var dots = '';
    for (var i = 0; i < 7; i++) dots += '<circle cx="' + (cx - 36 + i * 12) + '" cy="' + (cy + 22 + (i % 2) * 8) + '" r="3.2" fill="' + color + '" opacity=".8"/>';
    return '<path d="M' + (cx - 34) + ' ' + (cy - 6) + ' L' + (cx + 34) + ' ' + (cy - 6) + ' L' + (cx + 44) + ' ' + (cy + 42) + ' L' + (cx - 44) + ' ' + (cy + 42) + ' Z" fill="' + color + '" opacity=".32" stroke="' + color + '" stroke-width="3"/>' +
      '<path d="M' + (cx - 20) + ' ' + (cy - 6) + ' C ' + (cx - 20) + ' ' + (cy - 26) + ', ' + (cx + 20) + ' ' + (cy - 26) + ', ' + (cx + 20) + ' ' + (cy - 6) + '" ' + S + '/>' + dots;
  }
  if (inst.cat === 'Techniques') {
    return '<path d="M' + cx + ' ' + (cy - 44) + ' C ' + (cx + 26) + ' ' + (cy - 14) + ', ' + (cx + 34) + ' ' + (cy + 2) + ', ' + (cx + 34) + ' ' + (cy + 18) + ' A 34 28 0 1 1 ' + (cx - 34) + ' ' + (cy + 18) + ' C ' + (cx - 34) + ' ' + (cy - 2) + ', ' + (cx - 18) + ' ' + (cy - 20) + ', ' + cx + ' ' + (cy - 44) + ' Z" fill="' + color + '" opacity=".45" stroke="' + color + '" stroke-width="3"/>';
  }
  if (inst.cat === 'Dishes & Menus') {
    return '<path d="M' + (cx - 58) + ' ' + (cy + 16) + ' A 58 44 0 0 1 ' + (cx + 58) + ' ' + (cy + 16) + ' Z" fill="' + color + '" opacity=".4" stroke="' + color + '" stroke-width="3"/>' +
      '<circle cx="' + cx + '" cy="' + (cy - 34) + '" r="6" fill="' + color + '"/>' +
      '<line x1="' + (cx - 76) + '" x2="' + (cx + 76) + '" y1="' + (cy + 24) + '" y2="' + (cy + 24) + '" stroke="' + color + '" stroke-width="3.4" stroke-linecap="round"/>';
  }
  // Beverages + fallback: cup with straw.
  return '<path d="M' + (cx - 26) + ' ' + (cy - 18) + ' L' + (cx + 26) + ' ' + (cy - 18) + ' L' + (cx + 20) + ' ' + (cy + 40) + ' L' + (cx - 20) + ' ' + (cy + 40) + ' Z" fill="' + color + '" opacity=".35" stroke="' + color + '" stroke-width="3"/>' +
    '<path d="M' + (cx + 8) + ' ' + (cy - 16) + ' L' + (cx + 26) + ' ' + (cy - 44) + '" ' + S + '/>';
}

export function renderInstrumentSvg(inst, opts) {
  var o = opts || {};
  var W = o.width || 560, H = o.height || 200;
  var color = CAT_COLORS[inst.cat] || '#FF7A1A';
  var rng = mulberry32(hashSeed(inst.slug || inst.code || 'x'));
  var scene = sceneFor(inst, W, H, color, rng);
  var gid = 'fg' + String(inst.slug || 'x').replace(/[^a-z0-9]/gi, '') + '-' + (++artSeq);
  var dots = [1, 2, 3, 4, 5].map(function (i) {
    return '<circle cx="' + (W - 78 + i * 13) + '" cy="' + (H - 18) + '" r="4" fill="' + (i <= (inst.risk || 2) ? color : 'rgba(128,128,140,.35)') + '"/>';
  }).join('');
  var code = esc(String(inst.code || inst.ticker || '').slice(0, 12));
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" role="img" aria-label="' + code + ' family artwork (decorative)">' +
    '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + color + '" stop-opacity=".16"/><stop offset="1" stop-color="' + color + '" stop-opacity=".03"/></linearGradient></defs>' +
    '<rect width="' + W + '" height="' + H + '" fill="url(#' + gid + ')"/>' +
    scene +
    '<text x="18" y="46" font-family="ui-monospace,Menlo,Consolas,monospace" font-size="21" font-weight="800" fill="' + color + '" style="paint-order:stroke;stroke:rgba(0,0,0,.4);stroke-width:3">' + code + '</text>' +
    '<text x="18" y="' + (H - 26) + '" font-size="12" fill="' + color + '" opacity=".85" style="paint-order:stroke;stroke:rgba(0,0,0,.35);stroke-width:2.5">family artwork — decorative, not a photograph</text>' +
    dots +
    '</svg>';
}
export function artSeedCheck(inst) { return mulberry32(hashSeed(inst.slug || 'x'))(); }
