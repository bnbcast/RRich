/* FnBLogic — pure UMD core for Rasarick: recipe totals, baker's math, yields,
   temperatures, pairing scores. No DOM, no randomness. Invalid input -> null. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.FnBLogic = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  function isNum(x) { return typeof x === 'number' && isFinite(x); }
  function clamp(x, lo, hi) { return Math.min(hi, Math.max(lo, x)); }
  function groupThousands(n) {
    var s = String(Math.round(Math.abs(n))), out = '';
    while (s.length > 3) { out = '.' + s.slice(-3) + out; s = s.slice(0, -3); }
    return s + out;
  }
  function fmtIDR(amount, decimals) {
    if (!isNum(amount)) return '—';
    var neg = amount < 0, v = Math.abs(amount);
    var s = groupThousands(Math.floor(v));
    if (decimals) {
      var frac = Math.round((v - Math.floor(v)) * Math.pow(10, decimals));
      var fs = String(frac); while (fs.length < decimals) fs = '0' + fs;
      s += ',' + fs;
    }
    return (neg ? '-Rp' : 'Rp') + s;
  }
  function fmtCompactIDR(amount) {
    if (!isNum(amount)) return '—';
    var a = Math.abs(amount), neg = amount < 0 ? '-' : '';
    function t1(x) { var s = x.toFixed(1); return s.endsWith('.0') ? s.slice(0, -2) : s.replace('.', ','); }
    if (a >= 1e9) return neg + 'Rp' + t1(a / 1e9) + ' M';
    if (a >= 1e6) return neg + 'Rp' + t1(a / 1e6) + ' jt';
    if (a >= 1e3) return neg + 'Rp' + t1(a / 1e3) + ' rb';
    return neg + 'Rp' + Math.round(a);
  }
  function fmtNum(v, digits) {
    if (!isNum(v)) return '—';
    return v.toFixed(digits == null ? 1 : digits).replace('.', ',');
  }

  /* items: [{grams, kcal, protein, fat, carbs, sodiumMg, costPer100g}] nutrition per 100g.
     Returns recipe totals and per-serving values. */
  function recipeTotals(items, servings) {
    if (!Array.isArray(items) || !items.length) return null;
    var n = servings == null ? 1 : servings;
    if (!isNum(n) || n <= 0) return null;
    var t = { grams: 0, kcal: 0, protein: 0, fat: 0, carbs: 0, sodiumMg: 0, costIDR: 0 };
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it || !isNum(it.grams) || it.grams < 0) return null;
      var f = it.grams / 100;
      t.grams += it.grams;
      t.kcal += (it.kcal || 0) * f;
      t.protein += (it.protein || 0) * f;
      t.fat += (it.fat || 0) * f;
      t.carbs += (it.carbs || 0) * f;
      t.sodiumMg += (it.sodiumMg || 0) * f;
      t.costIDR += (it.costPer100g || 0) * f;
    }
    function per(key) { return t[key] / n; }
    return {
      totalGrams: t.grams, servings: n,
      kcal: t.kcal, protein: t.protein, fat: t.fat, carbs: t.carbs, sodiumMg: t.sodiumMg, costIDR: t.costIDR,
      perServing: { kcal: per('kcal'), protein: per('protein'), fat: per('fat'), carbs: per('carbs'), sodiumMg: per('sodiumMg'), costIDR: per('costIDR') },
      saltGrams: t.sodiumMg / 1000 * 2.5,
      salinityPct: t.grams ? (t.sodiumMg / 1000 * 2.5) / t.grams * 100 : null
    };
  }
  function bakerHydration(flourG, waterG, starterG) {
    starterG = starterG == null ? 0 : starterG;
    if (!isNum(flourG) || !isNum(waterG) || !isNum(starterG) || flourG <= 0 || waterG < 0 || starterG < 0) return null;
    var effFlour = flourG + starterG / 2;
    var effWater = waterG + starterG / 2;
    return {
      totalDoughG: flourG + waterG + starterG,
      effectiveFlourG: effFlour, effectiveWaterG: effWater,
      hydrationPct: effFlour ? effWater / effFlour * 100 : null,
      starterPct: flourG ? starterG / flourG * 100 : null
    };
  }
  function scaleRecipe(items, baseServings, targetServings) {
    if (!Array.isArray(items) || !isNum(baseServings) || !isNum(targetServings) || baseServings <= 0 || targetServings <= 0) return null;
    var f = targetServings / baseServings;
    return items.map(function (it) {
      if (!it || !isNum(it.amount)) return null;
      return { name: it.name || '', amount: it.amount * f };
    }).filter(Boolean);
  }
  function cookingYield(rawG, cookedG) {
    if (!isNum(rawG) || !isNum(cookedG) || rawG <= 0 || cookedG < 0) return null;
    return { yieldPct: cookedG / rawG * 100, lossPct: (1 - cookedG / rawG) * 100 };
  }
  function costPerServing(totalCostIDR, servings) {
    if (!isNum(totalCostIDR) || !isNum(servings) || servings <= 0) return null;
    return totalCostIDR / servings;
  }
  function salinityPercent(totalG, saltG) {
    if (!isNum(totalG) || !isNum(saltG) || totalG <= 0 || saltG < 0) return null;
    return saltG / totalG * 100;
  }
  function marinadePercent(meatG, marinadeG) {
    if (!isNum(meatG) || !isNum(marinadeG) || meatG <= 0 || marinadeG < 0) return null;
    return marinadeG / meatG * 100;
  }
  function tempCtoF(c) { return isNum(c) ? c * 9 / 5 + 32 : null; }
  function tempFtoC(f) { return isNum(f) ? (f - 32) * 5 / 9 : null; }
  /* Exponential approach of core temp toward cooking temp (Newton heating).
     Returns minute-by-minute median/p10/p90 bands for the plotter. */
  function cookingTempCurve(o) {
    o = o || {};
    var start = o.startTempC == null ? 4 : o.startTempC;
    var target = o.targetCoreC == null ? 75 : o.targetCoreC;
    var ambient = o.cookTempC == null ? 200 : o.cookTempC;
    var minutes = Math.round(o.minutes == null ? 60 : o.minutes);
    var rate = o.ratePerMin == null ? 0.045 : o.ratePerMin; // per minute toward ambient
    if (!isNum(start) || !isNum(target) || !isNum(ambient) || !isNum(rate) || minutes <= 0 || minutes > 600 || rate <= 0) return null;
    function curve(k) {
      var out = [], t = start, m;
      for (m = 0; m <= minutes; m++) { out.push(t); t = t + (ambient - t) * (1 - Math.exp(-k)); }
      return out;
    }
    var median = curve(rate);
    // Stop each curve once it passes target+8 (keep flat tail within domain via cap).
    function capped(arr) { return arr.map(function (v) { return Math.min(v, ambient); }); }
    return { minutes: minutes, median: median, p10: capped(curve(rate * 0.75)), p90: capped(curve(rate * 1.3)), targetCoreC: target, startTempC: start, cookTempC: ambient };
  }
  function pairingScore(tagsA, tagsB) {
    if (!Array.isArray(tagsA) || !Array.isArray(tagsB) || !tagsA.length || !tagsB.length) return 0;
    var a = {}, inter = 0, i;
    tagsA.forEach(function (t) { a[String(t).toLowerCase()] = true; });
    var uniqB = {};
    tagsB.forEach(function (t) { var k = String(t).toLowerCase(); if (!uniqB[k]) { uniqB[k] = true; if (a[k]) inter++; } });
    var union = Object.keys(a).length + Object.keys(uniqB).length - inter;
    return union ? inter / union : 0;
  }
  return {
    clamp: clamp, isNum: isNum,
    fmtIDR: fmtIDR, fmtCompactIDR: fmtCompactIDR, fmtNum: fmtNum,
    recipeTotals: recipeTotals, bakerHydration: bakerHydration, scaleRecipe: scaleRecipe,
    cookingYield: cookingYield, costPerServing: costPerServing,
    salinityPercent: salinityPercent, marinadePercent: marinadePercent,
    tempCtoF: tempCtoF, tempFtoC: tempFtoC,
    cookingTempCurve: cookingTempCurve, pairingScore: pairingScore
  };
});
