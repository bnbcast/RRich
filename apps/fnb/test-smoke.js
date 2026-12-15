/* Rasarick smoke tests: catalog integrity + kitchen-math goldens. Run: node test-smoke.js */
'use strict';
const assert = require('node:assert/strict');
const L = require('./logic.js');
const D = require('./data.js');
let passed = 0, failed = 0;
function t(name, fn) {
  try { fn(); console.log('PASS', name); passed++; }
  catch (e) { console.log('FAIL', name, '-', e.message); failed++; }
}
function approx(a, b, eps) {
  eps = eps == null ? 1e-9 : eps;
  assert.ok(L.isNum(a), 'expected number got ' + a);
  assert.ok(Math.abs(a - b) <= eps, a + ' ≈ ' + b);
}

t('recipeTotals golden (200g chicken breast)', () => {
  const r = L.recipeTotals([{ grams: 200, kcal: 165, protein: 31, fat: 3.6, carbs: 0, sodiumMg: 74, costPer100g: 6500 }], 2);
  approx(r.kcal, 330, 1e-9);
  approx(r.protein, 62, 1e-9);
  approx(r.costIDR, 13000, 1e-9);
  approx(r.perServing.kcal, 165, 1e-9);
  approx(r.perServing.costIDR, 6500, 1e-9);
});
t('recipeTotals invalid -> null', () => {
  assert.equal(L.recipeTotals([], 1), null);
  assert.equal(L.recipeTotals([{ grams: -5 }], 1), null);
  assert.equal(L.recipeTotals([{ grams: 100 }], 0), null);
});
t('bakerHydration golden (500 flour, 325 water, 100 starter)', () => {
  const r = L.bakerHydration(500, 325, 100);
  approx(r.totalDoughG, 925, 1e-9);
  approx(r.effectiveFlourG, 550, 1e-9);
  approx(r.effectiveWaterG, 375, 1e-9);
  approx(r.hydrationPct, 375 / 550 * 100, 1e-9);
  approx(r.starterPct, 20, 1e-9);
});
t('scaleRecipe 2 -> 6 servings triples', () => {
  const s = L.scaleRecipe([{ name: 'Rice', amount: 300 }, { name: 'Egg', amount: 100 }], 2, 6);
  approx(s[0].amount, 900, 1e-9);
  approx(s[1].amount, 300, 1e-9);
});
t('cookingYield / salinity / marinade / temps', () => {
  const y = L.cookingYield(1000, 750);
  approx(y.yieldPct, 75, 1e-9);
  approx(y.lossPct, 25, 1e-9);
  approx(L.salinityPercent(1000, 15), 1.5, 1e-9);
  approx(L.marinadePercent(1000, 150), 15, 1e-9);
  approx(L.tempCtoF(100), 212, 1e-9);
  approx(L.tempFtoC(212), 100, 1e-9);
  approx(L.costPerServing(50000, 4), 12500, 1e-9);
});
t('cookingTempCurve monotonic toward target band', () => {
  const c = L.cookingTempCurve({ cookTempC: 200, minutes: 45, ratePerMin: 0.05, targetCoreC: 75 });
  assert.equal(c.median.length, 46);
  for (let i = 1; i < c.median.length; i++) assert.ok(c.median[i] >= c.median[i - 1] - 1e-9, 'monotonic at ' + i);
  assert.ok(c.median[c.median.length - 1] > 75, 'reaches serving zone: ' + c.median[c.median.length - 1]);
  assert.ok(c.p10[45] <= c.median[45] && c.median[45] <= c.p90[45]);
});
t('pairingScore jaccard', () => {
  approx(L.pairingScore(['hot', 'fresh'], ['hot', 'sweet']), 1 / 3, 1e-9);
  approx(L.pairingScore(['a'], ['b']), 0, 1e-12);
  approx(L.pairingScore([], ['a']), 0, 1e-12);
});
t('formatters', () => {
  assert.equal(L.fmtIDR(1500000), 'Rp1.500.000');
  assert.equal(L.fmtIDR(NaN), '—');
  assert.equal(L.fmtCompactIDR(2500000), 'Rp2,5 jt');
});

const CAT = D.catalog();
t('catalog size >= 40000 and count fn agrees', () => {
  assert.ok(CAT.length >= 40000, 'size=' + CAT.length);
  assert.equal(D.catalogCount(), CAT.length);
  assert.equal(Object.values(D.catalogCountsByCat()).reduce((a, b) => a + b, 0), CAT.length);
});
t('catalog slugs unique + well-formed', () => {
  const seen = new Set();
  CAT.forEach((c) => {
    assert.ok(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.slug), 'bad slug ' + c.slug);
    assert.ok(!seen.has(c.slug), 'dup ' + c.slug);
    seen.add(c.slug);
  });
});
t('catalog deterministic regeneration (slug order)', () => {
  assert.deepEqual(D.generateCatalog().map((c) => c.slug), CAT.map((c) => c.slug));
});
t('every entry has nutrition fields finite', () => {
  CAT.forEach((c) => {
    assert.ok(c.name && c.code && c.cat, c.slug);
    assert.ok(D.CATEGORIES.includes(c.cat), c.slug + ' cat');
    const n = c.nutrition || {};
    ['kcal', 'protein', 'fat', 'carbs', 'sodiumMg', 'costIDR'].forEach((k) => {
      assert.ok(L.isNum(n[k]) && n[k] >= 0, c.slug + ' nutrition.' + k + '=' + n[k]);
    });
  });
});
t('core count >= 60, dishes+ingredients present', () => {
  const cores = CAT.filter((c) => c.core);
  assert.ok(cores.length >= 60, 'cores=' + cores.length);
  ['chicken-breast', 'white-rice', 'egg', 'nasi-goreng', 'rendang'].forEach((s) => {
    assert.ok(CAT.some((c) => c.slug === s), 'missing ' + s);
  });
});
t('generated variants labelled model + family resolves', () => {
  const slugs = new Set(CAT.map((c) => c.slug));
  let gen = 0;
  CAT.forEach((c) => {
    if (!c.generated) return;
    gen++;
    assert.equal(c.isModelVariant, true, c.slug);
    assert.ok(slugs.has(c.familySlug), c.slug + ' family ' + c.familySlug);
  });
  assert.ok(gen >= 40000, 'gen=' + gen);
});
t('dish variants count large', () => {
  const dishes = CAT.filter((c) => c.cat === 'Dishes & Menus' && c.generated);
  assert.ok(dishes.length >= 10000, 'dish variants=' + dishes.length);
});
t('presets resolve to ingredient entries with grams', () => {
  const slugs = new Set(CAT.map((c) => c.slug));
  assert.ok(D.PRESETS.length >= 6);
  D.PRESETS.forEach((p) => {
    assert.ok(p.holdings.length >= 3 && p.holdings.length <= 10, p.id);
    p.holdings.forEach((h) => {
      assert.ok(slugs.has(h.slug), p.id + ' missing ' + h.slug);
      assert.ok(h.grams > 0, p.id + ' grams');
    });
  });
});
t('lessons + projects wired', () => {
  assert.ok(D.LESSONS.length >= 8);
  const presetIds = new Set(D.PRESETS.map((p) => p.id));
  D.PROJECTS.forEach((p) => assert.ok(presetIds.has(p.preset), p.id));
});

console.log('\n' + passed + ' passed, ' + failed + ' failed, catalog=' + CAT.length + ' entries, core=' + CAT.filter((c) => c.core).length);
if (failed) process.exit(1);
