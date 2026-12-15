/* Bespoke per-family SVG scenes, seeded by slug (Schemarick's hardware-art
   analogue): stocks = city towers, bonds = coupon ladder, sukuk = dome over a
   coupon line, funds = allocation donut, deposits = coin stacks / steps,
   gold = ingots, crypto = hexagon coin. Decorative only — NOT market data:
   shapes are seeded by slug, never by prices. */
var CAT_COLORS = {
  'Stocks': '#4F7CFF',
  'Bonds': '#00C2A8',
  'Sukuk': '#B388FF',
  'Mutual Funds & ETFs': '#FFB020',
  'Deposits & Money Market': '#7ED491',
  'Gold, Commodities & Crypto': '#FF9F0A'
};
var PALETTE = ['#4F7CFF', '#00C2A8', '#FFB020', '#FF6482', '#B388FF', '#64D2FF', '#7ED491', '#FF9F0A'];
var artSeq = 0;

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function rngFor(inst) {
  var L = window.RRichLogic;
  return L.mulberry32(L.hashSeed(inst.slug || inst.ticker || 'x'));
}
function polar(cx, cy, r, deg) {
  var a = (deg - 90) * Math.PI / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
}

function arcSeg(cx, cy, rO, rI, a0, a1, fill) {
  var p0 = polar(cx, cy, rO, a0), p1 = polar(cx, cy, rO, a1);
  var p2 = polar(cx, cy, rI, a1), p3 = polar(cx, cy, rI, a0);
  var large = (a1 - a0) > 180 ? 1 : 0;
  return '<path d="M' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) +
    ' A' + rO + ' ' + rO + ' 0 ' + large + ' 1 ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) +
    ' L' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1) +
    ' A' + rI + ' ' + rI + ' 0 ' + large + ' 0 ' + p3[0].toFixed(1) + ' ' + p3[1].toFixed(1) +
    ' Z" fill="' + fill + '"/>';
}

function sceneStocks(W, H, color, rng, inst) {
  var base = H - 34, out = '', x = 16, towers = [];
  var n = 8;
  for (var i = 0; i < n; i++) {
    var bw = 26 + rng() * 34, bh = 34 + rng() * (H - 110);
    var by = base - bh;
    out += '<rect x="' + x.toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="3" fill="' + color + '" opacity="' + (0.35 + rng() * 0.45).toFixed(2) + '"/>';
    if (inst && inst.market && inst.market !== 'IDX' && rng() > 0.45) {
      var scx = x + bw / 2;
      out += '<polygon points="' + scx.toFixed(1) + ',' + (by - 13).toFixed(1) + ' ' + (x + 4).toFixed(1) + ',' + by.toFixed(1) + ' ' + (x + bw - 4).toFixed(1) + ',' + by.toFixed(1) + '" fill="' + color + '" opacity=".75"/>';
      out += '<line x1="' + scx.toFixed(1) + '" x2="' + scx.toFixed(1) + '" y1="' + (by - 13).toFixed(1) + '" y2="' + (by - 24).toFixed(1) + '" stroke="' + color + '" stroke-width="2"/>';
    }
    towers.push({ x: x, bw: bw, by: by, bh: bh });
    var rows = Math.floor(bh / 16), cols = Math.max(1, Math.floor(bw / 12));
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
      if (rng() > 0.45) out += '<rect x="' + (x + 5 + c * 12).toFixed(1) + '" y="' + (by + 7 + r * 16).toFixed(1) + '" width="6" height="8" rx="1" fill="#FFFFFF" opacity="' + (0.25 + rng() * 0.5).toFixed(2) + '"/>';
    }
    x += bw + 9;
    if (x > W - 30) break;
  }
  if (towers.length && inst && inst.sector) {
    var sector = inst.sector;
    var tallest = towers.reduce(function (a, b) { return b.bh > a.bh ? b : a; }, towers[0]);
    var shortest = towers.reduce(function (a, b) { return b.bh < a.bh ? b : a; }, towers[0]);
    if (/Bank|Financials/.test(sector)) {
      var tx = tallest.x, tw = tallest.bw, ty = tallest.by;
      out += '<polygon points="' + tx.toFixed(1) + ',' + ty.toFixed(1) + ' ' + (tx + tw / 2).toFixed(1) + ',' + (ty - 15).toFixed(1) + ' ' + (tx + tw).toFixed(1) + ',' + ty.toFixed(1) + '" fill="' + color + '" opacity=".9"/>';
      for (var ci2 = 1; ci2 <= 3; ci2++) {
        var colx = tx + tw * ci2 / 4;
        out += '<line x1="' + colx.toFixed(1) + '" x2="' + colx.toFixed(1) + '" y1="' + (ty + 3).toFixed(1) + '" y2="' + (ty + 17).toFixed(1) + '" stroke="#FFFFFF" stroke-width="2.4" opacity=".65"/>';
      }
    } else if (/Telecom/.test(sector)) {
      var ax = tallest.x + tallest.bw / 2, ay = tallest.by;
      out += '<line x1="' + ax + '" x2="' + ax + '" y1="' + ay + '" y2="' + (ay - 30) + '" stroke="' + color + '" stroke-width="3"/>';
      [10, 19, 28].forEach(function (rr, ri2) {
        out += '<circle cx="' + ax + '" cy="' + (ay - 30) + '" r="' + rr + '" fill="none" stroke="' + color + '" stroke-width="2" opacity="' + (0.75 - ri2 * 0.2).toFixed(2) + '" stroke-dasharray="42 30"/>';
      });
    } else if (/Energy|Materials|Mining/.test(sector)) {
      var ridge = 'M8 ' + base;
      towers.forEach(function (t2, ti2) { ridge += ' L' + (t2.x + t2.bw / 2).toFixed(1) + ' ' + (base - 14 - ((ti2 * 37) % 22)).toFixed(1) + ' L' + (t2.x + t2.bw).toFixed(1) + ' ' + base; });
      out += '<path d="' + ridge + ' L' + (W - 8) + ' ' + base + ' Z" fill="' + color + '" opacity=".5"/>';
      out += '<circle cx="' + (W - 46) + '" cy="34" r="13" fill="' + color + '" opacity=".55"/>';
    } else if (/Staples|Consumer/.test(sector)) {
      var sx = shortest.x - 3, sy = shortest.by - 8, sw = shortest.bw + 6;
      for (var si3 = 0; si3 < 6; si3++) {
        out += '<rect x="' + (sx + si3 * sw / 6).toFixed(1) + '" y="' + sy + '" width="' + (sw / 6).toFixed(1) + '" height="10" fill="' + (si3 % 2 ? '#FFFFFF' : color) + '" opacity=".85"/>';
      }
    }
  }
  out += '<line x1="10" x2="' + (W - 10) + '" y1="' + base + '" y2="' + base + '" stroke="' + color + '" stroke-width="2" opacity=".7"/>';
  return out;
}
function sceneCouponLine(W, H, color, rng, dome, rough, inst) {
  var y = H * 0.62, out = '';
  var x0 = 30, x1 = W - 44;
  if (dome) {
    var cx = (x0 + x1) / 2, rw = (x1 - x0) / 2;
    out += '<path d="M' + x0 + ' ' + y + ' A' + rw.toFixed(1) + ' ' + (rw * 0.52).toFixed(1) + ' 0 0 1 ' + x1 + ' ' + y + '" fill="none" stroke="' + color + '" stroke-width="2.4" opacity=".75"/>';
    out += '<circle cx="' + (cx + rw * 0.42).toFixed(1) + '" cy="' + (y - rw * 0.30).toFixed(1) + '" r="9" fill="none" stroke="' + color + '" stroke-width="2.4" opacity=".9"/>';
    out += '<circle cx="' + (cx + rw * 0.42 + 4).toFixed(1) + '" cy="' + (y - rw * 0.30).toFixed(1) + '" r="7.5" fill="' + color + '" opacity=".18"/>';
  }
  out += '<line x1="' + x0 + '" x2="' + x1 + '" y1="' + y + '" y2="' + y + '" stroke="' + color + '" stroke-width="2.4"/>';
  var n = (inst && inst.slug === 'retail-government-bond') ? 12 : 9, i;
  for (i = 0; i < n; i++) {
    var px = x0 + (x1 - x0) * i / (n - 1);
    var dr = rough ? (3.5 + rng() * 4.5).toFixed(1) : '5.5';
    out += '<circle cx="' + px.toFixed(1) + '" cy="' + y + '" r="' + dr + '" fill="' + color + '"/>';
    out += '<line x1="' + px.toFixed(1) + '" x2="' + px.toFixed(1) + '" y1="' + (y - 12) + '" y2="' + (y + 12) + '" stroke="' + color + '" stroke-width="1.6" opacity=".65"/>';
  }
  if (rough) {
    var crack = '', cj;
    for (cj = 0; cj <= 12; cj++) {
      var cpx = x0 + (x1 - x0) * cj / 12;
      var cpy = y + (cj % 2 ? -7 : 6) + (rng() - 0.5) * 5;
      crack += (cj ? 'L' : 'M') + cpx.toFixed(1) + ' ' + cpy.toFixed(1) + ' ';
    }
    out += '<path d="' + crack + '" fill="none" stroke="' + color + '" stroke-width="2" stroke-dasharray="5 4" opacity=".8"/>';
  }
  var fx = x1 + 16;
  out += '<path d="M' + fx + ' ' + y + ' L' + fx + ' ' + (y - 26) + ' L' + (fx + 18) + ' ' + (y - 21) + ' L' + fx + ' ' + (y - 16) + ' Z" fill="' + color + '"/>';
  out += '<text x="' + x0 + '" y="' + (y + 34) + '" font-size="12" fill="' + color + '" opacity=".85">coupon timeline</text>';
  return out;
}
function sceneDonut(W, H, color, rng) {
  var cx = W * 0.32, cy = H * 0.52, rO = Math.min(W, H) * 0.34, rI = rO * 0.62;
  var weights = [], sum = 0, i;
  for (i = 0; i < 5; i++) { var w = 0.4 + rng() * 1.6; weights.push(w); sum += w; }
  var acc = 0, out = '', gap = weights.length > 1 ? 2 : 0;
  for (i = 0; i < weights.length; i++) {
    var sweep = weights[i] / sum * 360;
    out += arcSeg(cx, cy, rO, rI, acc + gap / 2, acc + sweep - gap / 2, PALETTE[i % PALETTE.length]);
    acc += sweep;
  }
  out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (rI - 6).toFixed(1) + '" fill="none"/>';
  out += '<text x="' + cx + '" y="' + (cy + 5) + '" text-anchor="middle" font-size="13" font-weight="800" fill="' + color + '">100%</text>';
  var lx = W * 0.58;
  for (i = 0; i < weights.length; i++) {
    var ly = H * 0.30 + i * 20;
    out += '<rect x="' + lx + '" y="' + (ly - 10) + '" width="12" height="12" rx="3" fill="' + PALETTE[i % PALETTE.length] + '"/>';
    out += '<text x="' + (lx + 20) + '" y="' + ly + '" font-size="12" fill="' + color + '" opacity=".9">' + Math.round(weights[i] / sum * 100) + '%</text>';
  }
  return out;
}
function sceneStacks(W, H, color, rng) {
  var base = H - 36, out = '';
  var cols = 5, i;
  for (i = 0; i < cols; i++) {
    var cx = 50 + i * ((W - 100) / (cols - 1 || 1));
    var coins = 2 + Math.floor(rng() * 5) + i;
    for (var j = 0; j < coins; j++) {
      out += '<ellipse cx="' + cx.toFixed(1) + '" cy="' + (base - j * 13) + '" rx="17" ry="6.5" fill="' + color + '" opacity="' + (0.5 + j * 0.08).toFixed(2) + '"/>';
    }
  }
  out += '<line x1="16" x2="' + (W - 16) + '" y1="' + base + '" y2="' + base + '" stroke="' + color + '" stroke-width="2" opacity=".7"/>';
  out += '<text x="16" y="' + (H - 12) + '" font-size="12" fill="' + color + '" opacity=".85">parked &amp; preserved</text>';
  return out;
}
function sceneIngots(W, H, color, rng, crypto, ticker) {
  var out = '';
  if (crypto) {
    var cx = W * 0.5, cy = H * 0.5, r = Math.min(W, H) * 0.34, pts = '';
    for (var i = 0; i < 6; i++) {
      var a = (60 * i - 90) * Math.PI / 180;
      pts += (cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1) + ' ';
    }
    out += '<polygon points="' + pts + '" fill="' + color + '" opacity=".28" stroke="' + color + '" stroke-width="3"/>';
    out += '<text x="' + cx + '" y="' + (cy + 13) + '" text-anchor="middle" font-size="34" font-weight="800" fill="' + color + '">' + (ticker === 'ETH' ? 'Ξ' : '₿') + '</text>';
    return out;
  }
  var base = H - 52, sizes = [0.62, 0.46, 0.32], cx2 = W * 0.5;
  sizes.forEach(function (f, idx) {
    var w = W * 0.52 * f + 34, hgt = 22, y = base - idx * (hgt + 7), x = cx2 - w / 2;
    var inset = w * 0.16;
    out += '<polygon points="' + x + ',' + y + ' ' + (x + inset) + ',' + (y - hgt) + ' ' + (x + w - inset) + ',' + (y - hgt) + ' ' + (x + w) + ',' + y + '" fill="' + color + '" opacity="' + (0.55 + idx * 0.18).toFixed(2) + '"/>';
  });
  out += '<line x1="16" x2="' + (W - 16) + '" y1="' + (base + 14) + '" y2="' + (base + 14) + '" stroke="' + color + '" stroke-width="2" opacity=".6"/>';
  return out;
}

function sceneBars(W, H, color, rng) {
  var weights = [], sum = 0, i;
  for (i = 0; i < 5; i++) { var w = 0.4 + rng() * 1.8; weights.push(w); sum += w; }
  var out = '', maxW = W * 0.52, lx = 60;
  weights.forEach(function (wt, idx) {
    var ly = 44 + idx * 26, bw = wt / sum * maxW * 2.2;
    if (bw > maxW) bw = maxW;
    out += '<rect x="' + lx + '" y="' + ly + '" width="' + bw.toFixed(1) + '" height="15" rx="4" fill="' + PALETTE[idx % PALETTE.length] + '" opacity=".85"/>';
    out += '<text x="' + (lx + bw + 10).toFixed(1) + '" y="' + (ly + 13) + '" font-size="12" fill="' + color + '" opacity=".9">' + Math.round(wt / sum * 100) + '%</text>';
  });
  out += '<text x="60" y="' + (H - 18) + '" font-size="12" fill="' + color + '" opacity=".8">listed-fund allocation bars</text>';
  return out;
}
function sceneWaves(W, H, color, rng) {
  var out = '', wave;
  for (wave = 0; wave < 3; wave++) {
    var baseY = H * (0.38 + wave * 0.16), phase = rng() * 6.28, pts = '', px;
    for (px = 14; px <= W - 14; px += 18) {
      pts += (pts ? 'L' : 'M') + px + ' ' + (baseY + Math.sin(px / 46 + phase) * (8 + wave * 3)).toFixed(1) + ' ';
    }
    out += '<path d="' + pts + '" fill="none" stroke="' + color + '" stroke-width="2.4" opacity="' + (0.85 - wave * 0.22).toFixed(2) + '"/>';
  }
  out += '<text x="18" y="' + (H - 14) + '" font-size="12" fill="' + color + '" opacity=".85">liquidity waves</text>';
  return out;
}
function sceneBarrel(W, H, color, rng) {
  var cx = W * 0.5, bw = Math.min(W, H) * 0.52, bh = Math.min(W, H) * 0.62;
  var x = cx - bw / 2, y = H * 0.5 - bh / 2, out = '';
  out += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="16" fill="' + color + '" opacity=".5"/>';
  [0.28, 0.5, 0.72].forEach(function (f) {
    var ly = y + bh * f;
    out += '<line x1="' + x.toFixed(1) + '" x2="' + (x + bw).toFixed(1) + '" y1="' + ly.toFixed(1) + '" y2="' + ly.toFixed(1) + '" stroke="' + color + '" stroke-width="5" opacity=".65"/>';
  });
  out += '<ellipse cx="' + cx + '" cy="' + y.toFixed(1) + '" rx="' + (bw / 2).toFixed(1) + '" ry="10" fill="' + color + '" opacity=".8"/>';
  return out;
}

var MOTIFS = {
  goto: 'scooter', untr: 'excavator', asii: 'car', icbp: 'bowl', klbf: 'cross', pgas: 'flame',
  antm: 'mountain', nvda: 'chip', tsm: 'chip', asml: 'chip', bull: 'ship', wins: 'ship', pico: 'ship',
  adhi: 'crane', ptpp: 'crane', wika: 'crane', wege: 'crane', sgro: 'leaf', simp: 'leaf', smar: 'leaf',
  tkim: 'paper', inkp: 'paper', hexa: 'excavator', auto: 'car', gjtl: 'gear', dow: 'gear',
  aapl: 'phone', msft: 'window', googl: 'globe', meta: 'infinity', amzn: 'bag', tsla: 'bolt',
  sbux: 'coffee', mcd: 'burger', fast: 'burger', ual: 'plane', luv: 'plane', ba: 'plane',
  fdx: 'truck', ups: 'truck', xom: 'derrick', cvx: 'derrick', medc: 'derrick', elsa: 'derrick',
  ko: 'bottle', pep: 'bottle', unvr: 'droplet', roti: 'bread', ultj: 'carton',
  amrt: 'storefront', midi: 'storefront', hero: 'storefront', pltr: 'rocket',
  axp: 'shield', aig: 'shield', all: 'shield', trv: 'shield', pfe: 'cross', abt: 'cross', unh: 'cross',
  scma: 'screen', mncn: 'screen', emtk: 'screen', bmtr: 'screen', msin: 'screen', netv: 'screen',
  pwon: 'building', bsde: 'building', smra: 'building', mtla: 'building', jrpt: 'building', dmas: 'building',
  heal: 'cross', inaf: 'cross', kaef: 'cross', mrk: 'cross', amgn: 'cross', isrg: 'cross',
  mlbi: 'bottle', lppf: 'storefront', rals: 'storefront', mapa: 'storefront', hero: 'storefront',
  intp: 'mountain', smgr: 'mountain', tins: 'mountain', ptba: 'mountain', byan: 'mountain', itmg: 'mountain'
};
function drawMotif(kind, W, H, color) {
  var S = 'fill="none" stroke="' + color + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
  var body = '';
  if (kind === 'scooter') {
    body = '<circle cx="28" cy="64" r="10" ' + S + '/><circle cx="108" cy="64" r="10" ' + S + '/>' +
      '<path d="M28 64 L52 34 L84 34 L108 64 M52 34 L44 64 M84 34 L96 18 L112 22" ' + S + '/>' +
      '<circle cx="74" cy="14" r="6" ' + S + '/><path d="M74 20 L66 34" ' + S + '/>';
  } else if (kind === 'excavator') {
    body = '<rect x="14" y="62" width="72" height="15" rx="4" ' + S + '/><rect x="24" y="42" width="28" height="20" rx="3" ' + S + '/>' +
      '<path d="M78 58 L112 24 L132 38 M132 38 L124 56" ' + S + '/>' +
      '<path d="M118 56 A12 12 0 0 0 138 50" ' + S + '/>';
  } else if (kind === 'car') {
    body = '<path d="M8 60 L20 38 L42 29 L88 29 L110 42 L128 52 L128 62 L8 62 Z" ' + S + '/>' +
      '<circle cx="36" cy="64" r="9" ' + S + '/><circle cx="100" cy="64" r="9" ' + S + '/>' +
      '<path d="M48 38 L48 55 M72 38 L72 55" ' + S + '/>';
  } else if (kind === 'bowl') {
    body = '<path d="M18 36 L122 36 A52 36 0 0 1 18 36 Z" ' + S + '/>' +
      '<path d="M48 24 C42 16 54 12 48 4 M70 24 C64 16 76 12 70 4 M92 24 C86 16 98 12 92 4" ' + S + '/>' +
      '<path d="M34 58 L106 58" ' + S + '/>';
  } else if (kind === 'cross') {
    body = '<circle cx="70" cy="40" r="30" ' + S + '/><path d="M70 22 L70 58 M52 40 L88 40" stroke-width="7" ' + S + '/>';
  } else if (kind === 'flame') {
    body = '<path d="M70 6 C92 30 104 46 104 62 A34 27 0 1 1 36 62 C36 44 52 26 70 6 Z" fill="' + color + '" opacity=".35" stroke="' + color + '" stroke-width="3"/>' +
      '<path d="M70 38 C80 50 84 58 84 66 A14 12 0 1 1 56 66 C56 56 62 46 70 38 Z" fill="#FFFFFF" opacity=".5"/>';
  } else if (kind === 'mountain') {
    body = '<path d="M8 68 L42 22 L62 48 L84 14 L132 68 Z" ' + S + '/>' +
      '<path d="M84 14 L74 30 L88 26 L96 34" ' + S + '/>';
  } else if (kind === 'chip') {
    body = '<rect x="38" y="20" width="64" height="52" rx="6" ' + S + '/><rect x="54" y="34" width="32" height="24" rx="3" ' + S + '/>' +
      '<path d="M48 20 L48 10 M70 20 L70 10 M92 20 L92 10 M48 82 L48 72 M70 82 L70 72 M92 82 L92 72 M38 32 L28 32 M38 46 L28 46 M102 32 L112 32 M102 46 L112 46" ' + S + '/>';
  } else if (kind === 'ship') {
    body = '<path d="M14 58 L126 58 L112 76 L28 76 Z" ' + S + '/>' +
      '<rect x="34" y="38" width="24" height="18" ' + S + '/><rect x="62" y="38" width="24" height="18" ' + S + '/><rect x="48" y="20" width="24" height="16" ' + S + '/>' +
      '<path d="M8 84 C20 78 32 90 44 84 C56 78 68 90 80 84 C92 78 104 90 116 84" ' + S + '/>';
  } else if (kind === 'crane') {
    body = '<path d="M30 78 L30 14 L118 14 M30 14 L62 44 M30 44 L62 44 M18 78 L42 78 M18 42 L42 42" ' + S + '/>' +
      '<path d="M104 14 L104 34 M94 34 L114 34 L110 48 L98 48 Z" ' + S + '/>';
  } else if (kind === 'leaf') {
    body = '<path d="M24 72 C24 34 58 12 118 10 C114 52 84 76 40 76" ' + S + '/>' +
      '<path d="M28 70 C52 46 84 28 112 16" ' + S + '/>';
  } else if (kind === 'paper') {
    body = '<rect x="36" y="14" width="52" height="64" rx="3" ' + S + '/>' +
      '<path d="M46 30 L78 30 M46 42 L78 42 M46 54 L68 54" ' + S + '/>' +
      '<path d="M70 14 L88 32 L70 32 Z" ' + S + '/>';
  } else if (kind === 'gear') {
    body = '<circle cx="70" cy="42" r="17" ' + S + '/><circle cx="70" cy="42" r="6" ' + S + '/>' +
      '<path d="M70 12 L70 24 M70 60 L70 72 M40 42 L52 42 M88 42 L100 42 M49 21 L57 29 M83 55 L91 63 M91 21 L83 29 M57 55 L49 63" ' + S + '/>';
  } else if (kind === 'phone') {
    body = '<rect x="44" y="6" width="52" height="78" rx="9" ' + S + '/><rect x="52" y="16" width="36" height="52" rx="3" ' + S + '/><circle cx="70" cy="76" r="3.5" fill="' + color + '"/>';
  } else if (kind === 'globe') {
    body = '<circle cx="70" cy="42" r="30" ' + S + '/><ellipse cx="70" cy="42" rx="13" ry="30" ' + S + '/><path d="M40 42 L100 42 M44 26 L96 26 M44 58 L96 58" ' + S + '/>';
  } else if (kind === 'bag') {
    body = '<path d="M34 30 L106 30 L112 78 L28 78 Z" ' + S + '/><path d="M54 30 C54 12 86 12 86 30" ' + S + '/>';
  } else if (kind === 'coffee') {
    body = '<path d="M40 28 L100 28 L94 76 L46 76 Z" ' + S + '/><rect x="36" y="20" width="68" height="9" rx="3" ' + S + '/><path d="M58 12 C54 6 62 4 58 -2 M74 12 C70 6 78 4 74 -2" ' + S + '/>';
  } else if (kind === 'burger') {
    body = '<path d="M30 38 A40 24 0 0 1 110 38 Z" ' + S + '/><path d="M28 46 C40 52 52 42 64 48 C76 54 88 44 112 48" ' + S + '/><rect x="28" y="54" width="84" height="10" rx="5" ' + S + '/><path d="M32 70 L108 70" ' + S + '/>';
  } else if (kind === 'plane') {
    body = '<path d="M14 44 L96 30 L126 22 L118 38 L126 58 L100 52 L38 58 L14 52 Z" ' + S + '/><path d="M40 46 L22 66 L38 66 L52 50" ' + S + '/>';
  } else if (kind === 'truck') {
    body = '<rect x="14" y="26" width="66" height="40" rx="3" ' + S + '/><path d="M80 38 L104 38 L122 54 L122 66 L80 66 Z" ' + S + '/><circle cx="36" cy="70" r="9" ' + S + '/><circle cx="98" cy="70" r="9" ' + S + '/>';
  } else if (kind === 'derrick') {
    body = '<path d="M48 78 L66 14 L84 78 M54 58 L78 58 M59 36 L73 36 M52 70 L80 70" ' + S + '/><path d="M66 14 L66 6 M58 6 L74 6" ' + S + '/>';
  } else if (kind === 'bolt') {
    body = '<polygon points="76,6 44,46 64,46 56,80 98,36 76,36" fill="' + color + '" opacity=".75" stroke="' + color + '" stroke-width="3" stroke-linejoin="round"/>';
  } else if (kind === 'bottle') {
    body = '<path d="M60 8 L80 8 L80 30 C92 38 96 48 96 62 L96 76 L44 76 L44 62 C44 48 48 38 60 30 Z" ' + S + '/><rect x="52" y="48" width="36" height="16" ' + S + '/>';
  } else if (kind === 'droplet') {
    body = '<path d="M70 8 C84 28 96 42 96 58 A26 22 0 1 1 44 58 C44 42 56 28 70 8 Z" ' + S + '/><path d="M58 56 A8 10 0 0 0 66 68" ' + S + '/>';
  } else if (kind === 'bread') {
    body = '<path d="M24 42 C24 24 48 16 70 16 C92 16 116 24 116 42 C116 56 104 62 92 62 L48 62 C36 62 24 56 24 42 Z" ' + S + '/><path d="M48 28 L56 40 M66 24 L74 36 M84 28 L92 40" ' + S + '/>';
  } else if (kind === 'carton') {
    body = '<path d="M44 30 L96 30 L104 78 L36 78 Z" ' + S + '/><path d="M44 30 L58 12 L82 12 L96 30 M58 12 L58 30" ' + S + '/>';
  } else if (kind === 'storefront') {
    body = '<rect x="24" y="34" width="92" height="44" ' + S + '/><path d="M18 34 L122 34 L112 20 L28 20 Z" ' + S + '/><rect x="58" y="52" width="24" height="26" ' + S + '/><rect x="32" y="46" width="18" height="16" ' + S + '/>';
  } else if (kind === 'window') {
    body = '<rect x="32" y="16" width="76" height="56" ' + S + '/><path d="M70 16 L70 72 M32 44 L108 44" ' + S + '/>';
  } else if (kind === 'infinity') {
    body = '<path d="M70 42 C46 14 16 26 28 42 C16 58 46 70 70 42 C94 14 124 26 112 42 C124 58 94 70 70 42 Z" ' + S + '/>';
  } else if (kind === 'shield') {
    body = '<path d="M70 8 L108 20 L108 46 C108 66 92 78 70 86 C48 78 32 66 32 46 L32 20 Z" ' + S + '/><path d="M54 42 L66 54 L88 30" ' + S + '/>';
  } else if (kind === 'rocket') {
    body = '<path d="M70 6 C86 22 90 44 84 62 L56 62 C50 44 54 22 70 6 Z" ' + S + '/><circle cx="70" cy="34" r="8" ' + S + '/><path d="M56 56 L40 74 L54 72 M84 56 L100 74 L86 72 M64 66 L70 82 L76 66" ' + S + '/>';
  } else if (kind === 'screen') {
    body = '<rect x="24" y="24" width="92" height="52" rx="5" ' + S + '/><path d="M62 40 L88 52 L62 64 Z" fill="' + color + '" opacity=".7"/>' +
      '<path d="M54 76 L86 76 M70 76 L70 84" ' + S + '/><path d="M46 16 L30 6 M94 16 L110 6" ' + S + '/>';
  } else if (kind === 'building') {
    body = '<rect x="46" y="14" width="48" height="68" ' + S + '/>' +
      '<path d="M54 26 L62 26 M66 26 L74 26 M54 38 L62 38 M66 38 L74 38 M54 50 L62 50 M66 50 L74 50 M54 62 L62 62 M66 62 L74 62" ' + S + '/>' +
      '<path d="M70 14 L70 4" ' + S + '/>';
  }
  return '<g transform="translate(' + (W - 176) + ',28)" opacity=".95" pointer-events="none">' + body + '</g>';
}

export function renderInstrumentSvg(inst, opts) {
  var o = opts || {};
  var W = o.width || 560, H = o.height || 200;
  var color = inst.slug === 'physical-silver' ? '#9AA7B8' : (CAT_COLORS[inst.cat] || '#4F7CFF');
  var rng = rngFor(inst);
  var gid = 'g' + (inst.slug || 'x').replace(/[^a-z0-9]/gi, '') + '-' + (++artSeq);
  var scene = '';
  var isListed = /ETF/.test(inst.ticker || '') || (inst.specs || []).some(function (s) { return /Listed/.test(s[1] || ''); });
  if (inst.classKey === 'money') scene = sceneWaves(W, H, color, rng);
  else if (inst.cat === 'Stocks') scene = sceneStocks(W, H, color, rng, inst);
  else if (inst.cat === 'Bonds') scene = sceneCouponLine(W, H, color, rng, false, inst.classKey === 'bondCorp', inst);
  else if (inst.cat === 'Sukuk') scene = sceneCouponLine(W, H, color, rng, true, false, inst);
  else if (inst.cat === 'Mutual Funds & ETFs') {
    scene = isListed ? sceneBars(W, H, color, rng) : sceneDonut(W, H, color, rng);
    if (inst.slug === 'target-retirement-fund') {
      scene += '<path d="M' + (W * 0.16) + ' ' + (H * 0.78) + ' Q ' + (W * 0.42) + ' ' + (H * 0.16) + ' ' + (W * 0.68) + ' ' + (H * 0.30) + '" fill="none" stroke="' + color + '" stroke-width="3" stroke-dasharray="1 7" stroke-linecap="round"/>';
      scene += '<polygon points="' + (W * 0.68) + ',' + (H * 0.30) + ' ' + (W * 0.68 - 14) + ',' + (H * 0.30 - 2) + ' ' + (W * 0.68 - 3) + ',' + (H * 0.30 + 12) + '" fill="' + color + '"/>';
      scene += '<text x="' + (W * 0.70) + '" y="' + (H * 0.30 + 30) + '" font-size="12" fill="' + color + '" opacity=".9">glidepath</text>';
    }
  }
  else if (inst.cat === 'Deposits & Money Market') scene = inst.classKey === 'money' ? sceneWaves(W, H, color, rng) : sceneStacks(W, H, color, rng);
  else if (inst.cat === 'Gold, Commodities & Crypto') scene = inst.slug === 'energy-commodity-proxy' ? sceneBarrel(W, H, color, rng) : sceneIngots(W, H, color, rng, inst.classKey === 'crypto', inst.ticker);
  else scene = sceneStacks(W, H, color, rng);
  var motif = MOTIFS[inst.slug];
  if (motif) scene += drawMotif(motif, W, H, color);
  var dots = [1, 2, 3, 4, 5].map(function (i) {
    return '<circle cx="' + (W - 78 + i * 13) + '" cy="' + (H - 18) + '" r="4" fill="' + (i <= (inst.risk || 3) ? color : 'rgba(128,128,140,.35)') + '"/>';
  }).join('');
  var ticker = esc(String(inst.ticker || '').slice(0, 12));
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" role="img" aria-label="' + ticker + ' family artwork (decorative, not market data)">' +
    '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="' + color + '" stop-opacity=".16"/><stop offset="1" stop-color="' + color + '" stop-opacity=".03"/></linearGradient></defs>' +
    '<rect width="' + W + '" height="' + H + '" fill="url(#' + gid + ')"/>' +
    scene +
    '<text x="18" y="46" font-family="ui-monospace,Menlo,Consolas,monospace" font-size="21" font-weight="800" fill="' + color + '" style="paint-order:stroke;stroke:rgba(0,0,0,.4);stroke-width:3">' + ticker + '</text>' +
    '<text x="18" y="' + (H - 26) + '" font-size="12" fill="' + color + '" opacity=".85" style="paint-order:stroke;stroke:rgba(0,0,0,.35);stroke-width:2.5">family artwork — decorative, not data</text>' +
    dots +
    '</svg>';
}

export function artSeedCheck(inst) {
  var rng = rngFor(inst);
  return rng();
}
