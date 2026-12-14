/* RRichLogic — pure UMD core: calculators, portfolio solver, seeded Monte Carlo.
   No DOM, no Math.random, no Date. Rates are decimals (0.07 = 7%) unless named Pct.
   Invalid input returns null (never NaN), mirroring Schemarick conventions. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.RRichLogic = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function isNum(x) { return typeof x === 'number' && isFinite(x); }
  function clamp(x, lo, hi) { return Math.min(hi, Math.max(lo, x)); }
  function approx(a, b, eps) { return isNum(a) && isNum(b) && Math.abs(a - b) <= (eps == null ? 1e-9 : eps); }

  /* ---------- deterministic RNG (mulberry32) + Gaussian ---------- */
  function mulberry32(seed) {
    var a = (seed >>> 0) || 42;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashSeed(str) {
    var h = 2166136261 >>> 0, s = String(str == null ? '' : str);
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function gaussian(rng) {
    var u = 0;
    while (u < 1e-12) u = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
  }

  /* ---------- formatting (manual id-ID style, deterministic) ---------- */
  function groupThousands(n) {
    var s = String(Math.round(Math.abs(n))), out = '';
    while (s.length > 3) { out = '.' + s.slice(-3) + out; s = s.slice(0, -3); }
    return s + out;
  }
  function fmtIDR(amount, decimals) {
    if (!isNum(amount)) return '—';
    var d = decimals == null ? 0 : decimals;
    var neg = amount < 0;
    var v = Math.abs(amount), s = groupThousands(Math.floor(v));
    if (d > 0) {
      var frac = Math.round((v - Math.floor(v)) * Math.pow(10, d));
      if (frac >= Math.pow(10, d)) { s = groupThousands(Math.floor(v) + 1); frac = 0; }
      var fs = String(frac); while (fs.length < d) fs = '0' + fs;
      s += ',' + fs;
    }
    return (neg ? '-Rp' : 'Rp') + s;
  }
  function fmtCompactIDR(amount) {
    if (!isNum(amount)) return '—';
    var a = Math.abs(amount), neg = amount < 0 ? '-' : '';
    function trim1(x) { var s = x.toFixed(1); return s.endsWith('.0') ? s.slice(0, -2) : s.replace('.', ','); }
    if (a >= 1e12) return neg + 'Rp' + trim1(a / 1e12) + ' T';
    if (a >= 1e9) return neg + 'Rp' + trim1(a / 1e9) + ' M';
    if (a >= 1e6) return neg + 'Rp' + trim1(a / 1e6) + ' jt';
    if (a >= 1e3) return neg + 'Rp' + trim1(a / 1e3) + ' rb';
    return neg + 'Rp' + Math.round(a);
  }
  function fmtPct(rate, digits) {
    if (!isNum(rate)) return '—';
    var d = digits == null ? 1 : digits;
    var s = (rate * 100).toFixed(d).replace('.', ',');
    return (rate > 0 ? '+' : '') + s + '%';
  }
  function fmtPctAbs(rate, digits) {
    if (!isNum(rate)) return '—';
    var d = digits == null ? 1 : digits;
    return (rate * 100).toFixed(d).replace('.', ',') + '%';
  }

  /* ---------- compound interest & inflation ---------- */
  function compoundInterest(o) {
    o = o || {};
    var P = o.principal, r = o.annualRate, n = o.compoundsPerYear || 12, t = o.years, pmt = o.contributionPerPeriod || 0;
    if (!isNum(P) || !isNum(r) || !isNum(t) || P < 0 || t < 0 || !isNum(n) || n <= 0) return null;
    var periods = n * t, i = r / n, factor = Math.pow(1 + i, periods);
    var fv;
    if (Math.abs(i) < 1e-12) fv = P + pmt * periods;
    else fv = P * factor + pmt * ((factor - 1) / i);
    var contributions = P + pmt * periods;
    var schedule = [], prev = P;
    for (var y = 0; y <= Math.floor(t); y++) {
      var f = Math.pow(1 + i, n * y);
      var val = Math.abs(i) < 1e-12 ? P + pmt * n * y : P * f + pmt * ((f - 1) / i);
      schedule.push({ year: y, value: val, contributions: P + pmt * n * y, growth: val - (P + pmt * n * y) });
      prev = val;
    }
    return { futureValue: fv, totalContributions: contributions, interestEarned: fv - contributions, schedule: schedule };
  }
  function inflationAdjusted(nominalFutureValue, annualInflationRate, years) {
    if (!isNum(nominalFutureValue) || !isNum(annualInflationRate) || !isNum(years) || years < 0 || annualInflationRate <= -1) return null;
    var factor = Math.pow(1 + annualInflationRate, years);
    var real = nominalFutureValue / factor;
    return { realValue: real, inflationFactor: factor, purchasingPowerLoss: nominalFutureValue - real, lossPct: factor ? 1 - 1 / factor : null };
  }
  function futureCost(todayAmount, annualInflationRate, years) {
    if (!isNum(todayAmount) || !isNum(annualInflationRate) || !isNum(years)) return null;
    return todayAmount * Math.pow(1 + annualInflationRate, years);
  }
  function realRate(nominalRate, inflationRate) {
    if (!isNum(nominalRate) || !isNum(inflationRate) || inflationRate <= -1) return null;
    return (1 + nominalRate) / (1 + inflationRate) - 1;
  }

  /* ---------- loans / KPR ---------- */
  function loanPayment(principal, annualRate, months) {
    if (!isNum(principal) || !isNum(annualRate) || !isNum(months) || principal <= 0 || months <= 0 || annualRate < 0) return null;
    var r = annualRate / 12;
    if (r === 0) return principal / months;
    var f = Math.pow(1 + r, months);
    return principal * r * f / (f - 1);
  }
  function amortize(principal, annualRate, months) {
    var pay = loanPayment(principal, annualRate, months);
    if (pay == null) return null;
    var r = annualRate / 12, bal = principal, totalInterest = 0, schedule = [];
    for (var m = 1; m <= Math.round(months); m++) {
      var interest = bal * r, princ = pay - interest;
      if (m === Math.round(months)) { princ = bal; }
      bal = Math.max(0, bal - princ);
      totalInterest += interest;
      schedule.push({ month: m, payment: princ + interest, principal: princ, interest: interest, balance: bal });
      if (bal <= 1e-9) { bal = 0; break; }
    }
    return { payment: pay, totalInterest: totalInterest, totalPaid: principal + totalInterest, schedule: schedule, months: schedule.length };
  }

  /* ---------- CAGR / NPV / IRR / ROI ---------- */
  function cagr(start, end, years) {
    if (!isNum(start) || !isNum(end) || !isNum(years) || years <= 0 || start <= 0 || end < 0) return null;
    if (end === 0) return -1;
    return Math.pow(end / start, 1 / years) - 1;
  }
  function npv(rate, cashflows) {
    if (!isNum(rate) || rate <= -1 || !Array.isArray(cashflows)) return null;
    var s = 0;
    for (var t = 0; t < cashflows.length; t++) {
      if (!isNum(cashflows[t])) return null;
      s += cashflows[t] / Math.pow(1 + rate, t);
    }
    return s;
  }
  function irr(cashflows) {
    if (!Array.isArray(cashflows) || cashflows.length < 2) return null;
    var hasPos = false, hasNeg = false, i;
    for (i = 0; i < cashflows.length; i++) {
      if (!isNum(cashflows[i])) return null;
      if (cashflows[i] > 0) hasPos = true;
      if (cashflows[i] < 0) hasNeg = true;
    }
    if (!hasPos || !hasNeg) return null;
    var lo = -0.9999, hi = 1, flo = npv(lo, cashflows), fhi = npv(hi, cashflows), guard = 0;
    while (flo != null && fhi != null && flo * fhi > 0 && guard < 60) {
      hi *= 2; fhi = npv(hi, cashflows); guard++;
      if (!isNum(fhi)) return null;
    }
    if (flo == null || fhi == null || flo * fhi > 0) return null;
    for (i = 0; i < 200; i++) {
      var mid = (lo + hi) / 2, fm = npv(mid, cashflows);
      if (fm == null) return null;
      if (Math.abs(fm) < 1e-12 || (hi - lo) < 1e-12) return mid;
      if (flo * fm <= 0) { hi = mid; fhi = fm; } else { lo = mid; flo = fm; }
    }
    return (lo + hi) / 2;
  }
  function roi(start, end) {
    if (!isNum(start) || !isNum(end) || start === 0) return null;
    return end / start - 1;
  }

  /* ---------- retirement & goals ---------- */
  function retirementProjection(o) {
    o = o || {};
    var age = o.age, retireAge = o.retireAge, monthly = o.monthlySaving, rate = o.annualReturn, infl = o.inflation == null ? 0 : o.inflation;
    var opening = o.openingBalance || 0;
    if (!isNum(age) || !isNum(retireAge) || !isNum(monthly) || !isNum(rate) || !isNum(infl)) return null;
    if (retireAge <= age || monthly < 0 || rate <= -1 || infl <= -1) return null;
    var years = retireAge - age, n = 12 * years;
    var i = Math.pow(1 + rate, 1 / 12) - 1;
    var fvContrib = i === 0 ? monthly * n : monthly * ((Math.pow(1 + i, n) - 1) / i);
    var fvOpening = opening * Math.pow(1 + rate, years);
    var nominal = fvContrib + fvOpening;
    var contributions = monthly * n + opening;
    return {
      years: years, months: n, nominalValue: nominal,
      realValue: nominal / Math.pow(1 + infl, years),
      totalContributions: contributions, growth: nominal - contributions
    };
  }
  function requiredMonthlySaving(target, annualRate, months) {
    if (!isNum(target) || !isNum(annualRate) || !isNum(months) || months <= 0 || target < 0) return null;
    var i = Math.pow(1 + annualRate, 1 / 12) - 1;
    if (i === 0) return target / months;
    return target * i / (Math.pow(1 + i, months) - 1);
  }
  function emergencyFund(o) {
    o = o || {};
    var expense = o.monthlyExpense, months = o.months, saved = o.saved || 0, monthlySaving = o.monthlySaving || 0, rate = o.annualReturn || 0;
    if (!isNum(expense) || !isNum(months) || expense <= 0 || months <= 0) return null;
    var target = expense * months;
    var gap = Math.max(0, target - saved);
    var monthsNeeded = null;
    if (gap > 0 && monthlySaving > 0) {
      var i = Math.pow(1 + rate, 1 / 12) - 1;
      if (i === 0) monthsNeeded = Math.ceil(gap / monthlySaving);
      else monthsNeeded = Math.ceil(Math.log(1 + gap * i / monthlySaving) / Math.log(1 + i));
    }
    return {
      target: target, gap: gap, fundedPct: target ? clamp(saved / target, 0, 1) : 0,
      fullyFunded: gap === 0, monthsNeeded: monthsNeeded,
      requiredMonthly12: requiredMonthlySaving(gap, rate, 12),
      requiredMonthlyMonths: o.monthsToTarget ? requiredMonthlySaving(gap, rate, o.monthsToTarget) : null
    };
  }

  /* ---------- DCA (seeded, illustrative) ---------- */
  function dcaSimulate(o) {
    o = o || {};
    var monthly = o.monthly, months = o.months, annualReturn = o.annualReturn, annualVol = o.annualVol || 0;
    var initialIndex = o.initialIndex == null ? 100 : o.initialIndex;
    var seed = o.seed == null ? 42 : o.seed;
    if (!isNum(monthly) || !isNum(months) || !isNum(annualReturn) || monthly <= 0 || months <= 0 || initialIndex <= 0) return null;
    months = Math.round(months);
    var rng = mulberry32(seed);
    var sigmaM = annualVol / Math.sqrt(12);
    var muM = Math.log(1 + annualReturn) / 12 - 0.5 * sigmaM * sigmaM;
    var index = initialIndex, shares = 0, invested = 0;
    var indices = [index], values = [0], investedSeries = [0];
    for (var m = 1; m <= months; m++) {
      var ret = annualVol === 0 ? Math.pow(1 + annualReturn, 1 / 12) - 1 : Math.exp(muM + sigmaM * gaussian(rng)) - 1;
      index = index * (1 + ret);
      shares += monthly / index;
      invested += monthly;
      indices.push(index); values.push(shares * index); investedSeries.push(invested);
    }
    var finalValue = shares * index;
    return {
      indices: indices, values: values, investedSeries: investedSeries,
      finalValue: finalValue, totalInvested: invested, gain: finalValue - invested,
      gainPct: invested ? finalValue / invested - 1 : null, shares: shares,
      avgCost: shares ? invested / shares : null,
      cagr: cagr(investedSeries[1] || monthly, finalValue, months / 12)
    };
  }

  /* ---------- bonds ---------- */
  function bondPrice(face, couponRate, yearsToMaturity, ytm, freq) {
    freq = freq || 2;
    if (!isNum(face) || !isNum(couponRate) || !isNum(yearsToMaturity) || !isNum(ytm) || yearsToMaturity <= 0) return null;
    var periods = Math.round(yearsToMaturity * freq), cpn = face * couponRate / freq, y = ytm / freq, price = 0, t;
    for (t = 1; t <= periods; t++) price += cpn / Math.pow(1 + y, t);
    price += face / Math.pow(1 + y, periods);
    return price;
  }
  function bondYtm(face, couponRate, yearsToMaturity, price, freq) {
    freq = freq || 2;
    if (!isNum(price) || price <= 0) return null;
    var lo = -0.5, hi = 2, i;
    var plo = bondPrice(face, couponRate, yearsToMaturity, lo, freq);
    var phi = bondPrice(face, couponRate, yearsToMaturity, hi, freq);
    if (plo == null || phi == null) return null;
    for (i = 0; i < 200; i++) {
      var mid = (lo + hi) / 2, pm = bondPrice(face, couponRate, yearsToMaturity, mid, freq);
      if (pm == null) return null;
      if (Math.abs(pm - price) < 1e-10) return mid;
      if (pm > price) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }
  function depositMaturity(principal, annualRate, months) {
    if (!isNum(principal) || !isNum(annualRate) || !isNum(months)) return null;
    return principal * (1 + annualRate * months / 12);
  }

  /* ---------- return series stats ---------- */
  function maxDrawdown(series) {
    if (!Array.isArray(series) || series.length < 2) return null;
    var peak = -Infinity, mdd = 0;
    for (var i = 0; i < series.length; i++) {
      if (!isNum(series[i])) return null;
      if (series[i] > peak) peak = series[i];
      if (peak > 0) mdd = Math.min(mdd, series[i] / peak - 1);
    }
    return mdd;
  }
  function sharpeFromReturns(returns, riskFreeAnnual) {
    if (!Array.isArray(returns) || returns.length < 2) return null;
    var rf = riskFreeAnnual == null ? 0 : riskFreeAnnual;
    var rfP = Math.pow(1 + rf, 1 / 12) - 1;
    var mean = 0, i;
    for (i = 0; i < returns.length; i++) { if (!isNum(returns[i])) return null; mean += returns[i] - rfP; }
    mean /= returns.length;
    var variance = 0;
    for (i = 0; i < returns.length; i++) variance += Math.pow(returns[i] - rfP - mean, 2);
    var sd = Math.sqrt(variance / returns.length);
    return sd === 0 ? null : mean / sd * Math.sqrt(12);
  }

  /* ---------- portfolio solver ---------- */
  function groupOf(classKey) {
    if (!classKey) return 'other';
    if (classKey.indexOf('equity') === 0) return 'equity';
    if (classKey === 'reit') return 'equity';
    if (classKey.indexOf('bond') === 0) return 'bond';
    if (classKey === 'sukuk') return 'sukuk';
    if (classKey === 'money' || classKey === 'deposit') return 'money';
    if (classKey === 'gold') return 'gold';
    if (classKey === 'commodity') return 'commodity';
    if (classKey === 'crypto') return 'crypto';
    if (classKey === 'balanced') return 'balanced';
    return 'other';
  }
  var GROUP_CORR = {
    equity:  { equity: 0.85, bond: 0.15, sukuk: 0.20, money: 0.00, gold: 0.10, commodity: 0.25, crypto: 0.45, other: 0.30, balanced: 0.65 },
    bond:    { equity: 0.15, bond: 0.90, sukuk: 0.82, money: 0.15, gold: -0.10, commodity: 0.10, crypto: 0.10, other: 0.30, balanced: 0.35 },
    sukuk:   { equity: 0.20, bond: 0.82, sukuk: 0.90, money: 0.15, gold: -0.05, commodity: 0.10, crypto: 0.10, other: 0.30, balanced: 0.35 },
    money:   { equity: 0.00, bond: 0.15, sukuk: 0.15, money: 0.80, gold: 0.05, commodity: 0.00, crypto: 0.00, other: 0.10, balanced: 0.10 },
    gold:    { equity: 0.10, bond: -0.10, sukuk: -0.05, money: 0.05, gold: 0.95, commodity: 0.45, crypto: 0.20, other: 0.10 },
    commodity:{ equity: 0.25, bond: 0.10, sukuk: 0.10, money: 0.00, gold: 0.45, commodity: 0.95, crypto: 0.30, other: 0.20 },
    crypto:  { equity: 0.45, bond: 0.10, sukuk: 0.10, money: 0.00, gold: 0.20, commodity: 0.30, crypto: 0.95, other: 0.30, balanced: 0.40 },
    balanced:{ equity: 0.65, bond: 0.35, sukuk: 0.35, money: 0.10, gold: 0.10, commodity: 0.20, crypto: 0.40, other: 0.30, balanced: 0.90 },
    other:   { equity: 0.30, bond: 0.30, sukuk: 0.30, money: 0.10, gold: 0.10, commodity: 0.20, crypto: 0.30, other: 0.80, balanced: 0.30 }
  };
  function defaultCorrelation(classA, classB, slugA, slugB) {
    if (slugA && slugB && slugA === slugB) return 1;
    var ga = groupOf(classA), gb = groupOf(classB);
    if (classA && classA === classB) {
      var diag = GROUP_CORR[ga];
      return diag && isNum(diag[ga]) ? diag[ga] : 0.80;
    }
    // Cross-market / cross-subclass pairs are less correlated than the group diagonal:
    // IDX-vs-US equity ~0.6 (not 0.85), sovereign-vs-corporate bonds ~0.72 (not 0.90).
    if (ga === 'equity' && gb === 'equity') return 0.60;
    if (ga === 'bond' && gb === 'bond') return 0.72;
    if (ga === 'money' && gb === 'money') return 0.25;
    var row = GROUP_CORR[ga];
    return row && isNum(row[gb]) ? row[gb] : 0.25;
  }
  /* holdings: [{weight (any scale, normalized), expectedReturn, volatility, classKey, slug}] */
  function portfolioStats(holdings, opts) {
    opts = opts || {};
    if (!Array.isArray(holdings) || !holdings.length) return null;
    var active = [], i;
    for (i = 0; i < holdings.length; i++) {
      var h = holdings[i];
      if (isNum(h.weight) && h.weight > 0 && isNum(h.expectedReturn) && isNum(h.volatility) && h.volatility >= 0) active.push(h);
    }
    if (!active.length) return null;
    var sumW = 0;
    active.forEach(function (h) { sumW += h.weight; });
    var w = active.map(function (h) { return h.weight / sumW; });
    var expRet = 0, wAvgVol = 0;
    active.forEach(function (h, idx) { expRet += w[idx] * h.expectedReturn; wAvgVol += w[idx] * h.volatility; });
    var variance = 0;
    for (i = 0; i < active.length; i++) {
      for (var j = 0; j < active.length; j++) {
        var rho = (opts.corrFor ? opts.corrFor(active[i], active[j]) : defaultCorrelation(active[i].classKey, active[j].classKey, active[i].slug, active[j].slug));
        variance += w[i] * w[j] * active[i].volatility * active[j].volatility * clamp(rho, -1, 1);
      }
    }
    var vol = Math.sqrt(Math.max(0, variance));
    var rf = opts.riskFree == null ? 0.04 : opts.riskFree;
    var hhi = 0; w.forEach(function (x) { hhi += x * x; });
    var weightedAvgCorr = 0, pairs = 0;
    for (i = 0; i < active.length; i++) for (var j = i + 1; j < active.length; j++) {
      weightedAvgCorr += w[i] * w[j] * defaultCorrelation(active[i].classKey, active[j].classKey, active[i].slug, active[j].slug);
      pairs += w[i] * w[j];
    }
    return {
      expectedReturn: expRet,
      volatility: vol,
      weightedAvgVolatility: wAvgVol,
      diversificationRatio: vol > 0 ? wAvgVol / vol : null,
      sharpe: vol > 0 ? (expRet - rf) / vol : null,
      effectiveHoldings: hhi > 0 ? 1 / hhi : null,
      avgCorrelation: pairs ? weightedAvgCorr / pairs : null,
      normalized: active.map(function (h, idx) { return { slug: h.slug, weight: w[idx] }; })
    };
  }
  function stressImpact(holdings, shockFor) {
    if (!Array.isArray(holdings) || !holdings.length || typeof shockFor !== 'function') return null;
    var sumW = 0;
    holdings.forEach(function (h) { if (isNum(h.weight) && h.weight > 0) sumW += h.weight; });
    if (sumW <= 0) return null;
    var impact = 0, contributions = [];
    holdings.forEach(function (h) {
      if (!isNum(h.weight) || h.weight <= 0) return;
      var w = h.weight / sumW, shock = shockFor(h) || 0;
      impact += w * shock;
      contributions.push({ slug: h.slug, weight: w, shock: shock, contribution: w * shock });
    });
    contributions.sort(function (a, b) { return a.contribution - b.contribution; });
    return { impact: impact, contributions: contributions };
  }

  /* ---------- seeded Monte Carlo band ---------- */
  function quantile(sorted, p) {
    if (!sorted.length) return null;
    var idx = p * (sorted.length - 1), lo = Math.floor(idx), hi = Math.ceil(idx), frac = idx - lo;
    return sorted[lo] + (sorted[hi] - sorted[lo]) * frac;
  }
  function monteCarloBand(o) {
    o = o || {};
    var mu = o.expectedReturn, sigma = o.volatility, years = o.years, paths = o.paths || 200, seed = o.seed == null ? 42 : o.seed;
    var initial = o.initial == null ? 100 : o.initial;
    if (!isNum(mu) || !isNum(sigma) || !isNum(years) || years <= 0 || sigma < 0 || initial <= 0) return null;
    years = Math.round(years); paths = Math.max(10, Math.min(2000, Math.round(paths)));
    var rng = mulberry32(seed);
    var drift = Math.log(1 + mu) - 0.5 * sigma * sigma;
    var store = new Float64Array(paths * (years + 1));
    var p, y;
    for (p = 0; p < paths; p++) {
      var v = initial;
      store[p * (years + 1)] = v;
      for (y = 1; y <= years; y++) {
        v = sigma === 0 ? v * (1 + mu) : v * Math.exp(drift + sigma * gaussian(rng));
        store[p * (years + 1) + y] = v;
      }
    }
    var xs = [], p10 = [], p25 = [], p50 = [], p75 = [], p90 = [];
    for (y = 0; y <= years; y++) {
      var col = [];
      for (p = 0; p < paths; p++) col.push(store[p * (years + 1) + y]);
      col.sort(function (a, b) { return a - b; });
      xs.push(y);
      p10.push(quantile(col, 0.10)); p25.push(quantile(col, 0.25)); p50.push(quantile(col, 0.50));
      p75.push(quantile(col, 0.75)); p90.push(quantile(col, 0.90));
    }
    return { years: xs, p10: p10, p25: p25, median: p50, p75: p75, p90: p90, paths: paths };
  }
  function growthOf100(expectedReturn, volatility, years, seed) {
    var band = monteCarloBand({ expectedReturn: expectedReturn, volatility: volatility, years: years || 20, paths: 120, seed: seed == null ? 42 : seed, initial: 100 });
    return band ? band.median : null;
  }

  /* ---------- risk contributions, drift, rebalancing, rules ---------- */
  function _normalizedActive(holdings) {
    if (!Array.isArray(holdings)) return null;
    var active = [], i;
    for (i = 0; i < holdings.length; i++) {
      var h = holdings[i];
      if (isNum(h.weight) && h.weight > 0 && isNum(h.volatility) && h.volatility >= 0) active.push(h);
    }
    if (!active.length) return null;
    var sum = 0;
    active.forEach(function (h) { sum += h.weight; });
    return active.map(function (h) { return { h: h, w: h.weight / sum }; });
  }
  function riskContributions(holdings, opts) {
    opts = opts || {};
    var norm = _normalizedActive(holdings);
    if (!norm) return null;
    var n = norm.length, cov = [], i, j;
    for (i = 0; i < n; i++) {
      cov.push([]);
      for (j = 0; j < n; j++) {
        var a = norm[i].h, b = norm[j].h;
        var rho = opts.corrFor ? opts.corrFor(a, b) : defaultCorrelation(a.classKey, b.classKey, a.slug, b.slug);
        cov[i].push(clamp(rho, -1, 1) * a.volatility * b.volatility);
      }
    }
    var variance = 0, marginal = [];
    for (i = 0; i < n; i++) {
      var s = 0;
      for (j = 0; j < n; j++) s += cov[i][j] * norm[j].w;
      marginal.push(s);
      variance += norm[i].w * s;
    }
    if (!(variance > 0)) return norm.map(function (x) { return { slug: x.h.slug, weight: x.w, riskContribution: 0 }; });
    return norm.map(function (x, idx) {
      return { slug: x.h.slug, weight: x.w, riskContribution: x.w * marginal[idx] / variance };
    });
  }
  function driftAfterGrowth(rows, totalAmount) {
    if (!Array.isArray(rows) || !rows.length || !isNum(totalAmount) || totalAmount <= 0) return null;
    var sumW = 0;
    rows.forEach(function (r) { if (isNum(r.weight) && r.weight > 0 && isNum(r.growthRate)) sumW += r.weight; });
    if (!(sumW > 0)) return null;
    var grown = rows.map(function (r) {
      var startVal = totalAmount * r.weight / sumW;
      return { slug: r.slug, target: r.weight / sumW * 100, startValue: startVal, value: startVal * (1 + r.growthRate) };
    });
    var total = grown.reduce(function (s, x) { return s + x.value; }, 0);
    grown.forEach(function (x) {
      x.actual = total ? x.value / total * 100 : 0;
      x.driftPp = x.actual - x.target;
    });
    return { total: total, rows: grown };
  }
  function rebalanceBandOf(driftPp) {
    var a = Math.abs(driftPp);
    if (a > 10) return 'action';
    if (a > 5) return 'watch';
    return 'in-band';
  }
  function rebalanceTrades(rows, totalAmount) {
    if (!Array.isArray(rows) || !rows.length || !isNum(totalAmount) || totalAmount <= 0) return null;
    var trades = [], turnover = 0;
    rows.forEach(function (r) {
      if (!isNum(r.weight) || !isNum(r.target)) return;
      var curVal = totalAmount * r.weight / 100, tgtVal = totalAmount * r.target / 100, delta = tgtVal - curVal;
      turnover += Math.abs(delta);
      trades.push({
        slug: r.slug, currentPct: r.weight, targetPct: r.target, deltaPct: r.target - r.weight,
        deltaAmount: delta, action: delta > 0.5 ? 'buy' : (delta < -0.5 ? 'sell' : 'hold')
      });
    });
    if (!trades.length) return null;
    return { trades: trades, turnover: turnover / 2 };
  }
  function parseAllocationRules(text) {
    if (typeof text !== 'string') return null;
    var weights = {}, bandPp = 5, errors = [], duplicates = [], locks = [], mins = {}, maxs = {}, adds = {}, conditionals = [], equalize = false, presetRef = '', weightLines = {}, addLines = {}, removes = [], only = null, scales = {}, scaleLines = {}, echoes = [], moves = [], rounds = [], swaps = [], lines = text.split(/\r?\n/);
    function num(s) { return parseFloat(String(s).replace(',', '.')); }
    function stripComment(line) {
      var inQ = false, i;
      for (i = 0; i < line.length - 1; i++) {
        if (line[i] === '"') inQ = !inQ;
        if (!inQ && line[i] === ' ' && line[i + 1] === '#') return line.slice(0, i);
      }
      return line;
    }
    lines.forEach(function (raw, idx) {
      var lineNo = idx + 1;
      var line = stripComment(raw.trim()).trim();
      if (!line || line[0] === '#') return;
      var mLock = line.match(/^lock\s+([A-Za-z0-9.\-]{1,12}|"[^"]{1,40}")$/i);
      if (mLock) {
        var lockTk = mLock[1].replace(/^"|"$/g, '').toUpperCase();
        if (locks.indexOf(lockTk) === -1) locks.push(lockTk);
        return;
      }
      var mMM = line.match(/^(min|max)\s+([A-Za-z0-9.\-]{1,12}|"[^"]{1,40}")\s*:?\s+(\d+(?:[.,]\d+)?)\s*%?$/i);
      if (mMM) {
        var mmTk = mMM[2].replace(/^"|"$/g, '').toUpperCase(), mmVal = num(mMM[3]);
        if (!(mmVal >= 0) || mmVal > 100) errors.push({ line: lineNo, text: raw.trim(), reason: mMM[1].toLowerCase() + ' must be between 0 and 100', hint: 'Try: ' + mMM[1].toLowerCase() + ' ' + mmTk + ' 10%' });
        else if (mMM[1].toLowerCase() === 'min') mins[mmTk] = mmVal;
        else maxs[mmTk] = mmVal;
        return;
      }
      var mEcho = line.match(/^echo\s+"([^"]*)"$/i);
      if (mEcho) { echoes.push({ text: mEcho[1], line: lineNo }); return; }
      var mRemove = line.match(/^remove\s+(.+)$/i);
      if (mRemove) {
        mRemove[1].split(',').forEach(function (part) {
          var tk2 = part.trim().replace(/^"|"$/g, '').toUpperCase();
          if (/^[A-Z0-9.\-]{1,12}$/.test(tk2) || /^[^"]{1,40}$/.test(tk2)) removes.push({ ticker: tk2, line: lineNo });
          else errors.push({ line: lineNo, text: raw.trim(), reason: 'could not parse ticker in remove', hint: 'Try: remove SR' });
        });
        return;
      }
      var mOnly = line.match(/^(?:keep\s+only|only)\s+(.+)$/i);
      if (mOnly) {
        var onlyTickers = mOnly[1].split(',').map(function (p) { return p.trim().replace(/^"|"$/g, '').toUpperCase(); }).filter(Boolean);
        if (onlyTickers.length) only = { tickers: onlyTickers, line: lineNo };
        else errors.push({ line: lineNo, text: raw.trim(), reason: 'keep only needs at least one ticker', hint: 'Try: keep only VOO, RDPU' });
        return;
      }
      var mScaleTk = line.match(/^scale\s+([A-Za-z0-9.\-]{1,12}|"[^"]{1,40}")\s+by\s+(\d+(?:[.,]\d+)?)\s*%?$/i);
      if (mScaleTk) {
        var scTk = mScaleTk[1].replace(/^"|"$/g, '').toUpperCase(), scVal = num(mScaleTk[2]);
        if (!(scVal >= 0) || scVal > 500) errors.push({ line: lineNo, text: raw.trim(), reason: 'scale factor must be between 0 and 500%', hint: 'Try: scale VOO by 80%' });
        else { scales[scTk] = scVal / 100; scaleLines[scTk] = lineNo; }
        return;
      }
      var mMove = line.match(/^move\s+([A-Za-z0-9.\-]{1,12}|"[^"]{1,40}")\s*->\s*([A-Za-z0-9.\-]{1,12}|"[^"]{1,40}")\s*:?\s+(\d+(?:[.,]\d+)?)\s*%?$/i);
      if (mMove) {
        var mvAmt = num(mMove[3]);
        if (!(mvAmt >= 0) || mvAmt > 100) errors.push({ line: lineNo, text: raw.trim(), reason: 'move amount must be between 0 and 100', hint: 'Try: move BBB -> AAA 10%' });
        else moves.push({ from: mMove[1].replace(/^"|"$/g, '').toUpperCase(), to: mMove[2].replace(/^"|"$/g, '').toUpperCase(), amount: mvAmt, line: lineNo });
        return;
      }
      var mRound = line.match(/^round\s+([A-Za-z0-9.\-]{1,12}|"[^"]{1,40}")\s+to\s+nearest\s+(\d+(?:[.,]\d+)?)\s*%?$/i);
      if (mRound) {
        var rdStep = num(mRound[2]);
        if (!(rdStep > 0) || rdStep > 100) errors.push({ line: lineNo, text: raw.trim(), reason: 'rounding step must be above 0', hint: 'Try: round AAA to nearest 5%' });
        else rounds.push({ ticker: mRound[1].replace(/^"|"$/g, '').toUpperCase(), step: rdStep, line: lineNo });
        return;
      }
      var mSwap = line.match(/^swap\s+([A-Za-z0-9.\-]{1,12}|"[^"]{1,40}")\s+([A-Za-z0-9.\-]{1,12}|"[^"]{1,40})$/i);
      if (mSwap) {
        swaps.push({ a: mSwap[1].replace(/^"|"$/g, '').toUpperCase(), b: mSwap[2].replace(/^"|"$/g, '').toUpperCase(), line: lineNo });
        return;
      }
      var mPreset = line.match(/^(?:use\s+preset|preset)\s+(.+)$/i);
      if (mPreset) { presetRef = mPreset[1].trim().replace(/^"|"$/g, ''); return; }
      if (/^(equalize|set\s+all\s+equal)$/i.test(line)) { equalize = true; return; }
      var mCond = line.match(/^if\s+([A-Za-z0-9.\-]{1,12}|"[^"]{1,40}")\s+(above|below)\s+(\d+(?:[.,]\d+)?)\s*%?\s+then\s+(max|min|target)\s+([A-Za-z0-9.\-]{1,12}|"[^"]{1,40}")\s*:?\s+(\d+(?:[.,]\d+)?)\s*%?$/i);
      if (mCond) {
        conditionals.push({
          ticker: mCond[1].replace(/^"|"$/g, '').toUpperCase(), op: mCond[2].toLowerCase(), threshold: num(mCond[3]),
          action: mCond[4].toLowerCase(), targetTicker: mCond[5].replace(/^"|"$/g, '').toUpperCase(), value: num(mCond[6]), line: lineNo
        });
        return;
      }
      var mAdd = line.match(/^(?:add|increase)\s+([A-Za-z0-9.\-]{1,12}|"[^"]{1,40}")\s*:?\s*(?:by\s+)?(\d+(?:[.,]\d+)?)\s*(?:pp|%)?$/i);
      if (mAdd) {
        var addTk = mAdd[1].replace(/^"|"$/g, '').toUpperCase(), addVal = num(mAdd[2]);
        if (!(addVal >= 0) || addVal > 100) errors.push({ line: lineNo, text: raw.trim(), reason: 'add amount must be between 0 and 100', hint: 'Try: add ' + addTk + ' 5%' });
        else { adds[addTk] = (adds[addTk] || 0) + addVal; addLines[addTk] = lineNo; }
        return;
      }
      var mBand = line.match(/^band\s*:?\s+(\d+(?:[.,]\d+)?)\s*(?:pp|%)?$/i);
      if (mBand) {
        var bv = num(mBand[1]);
        if (bv < 0 || bv > 100) errors.push({ line: lineNo, text: raw.trim(), reason: 'band must be between 0 and 100', hint: 'Try: band 5pp' });
        else bandPp = bv;
        return;
      }
      var m = line.match(/^(?:([A-Za-z0-9.\-]{1,12})|"([^"]{1,40})")\s*:?\s*(?:target\s*:?\s*)?(\d+(?:[.,]\d+)?)\s*%?$/i);
      if (m) {
        var ticker = (m[1] || m[2]).toUpperCase(), val = num(m[3]);
        if (!(val > 0) || val > 100) {
          errors.push({ line: lineNo, text: raw.trim(), reason: 'percentage must be above 0 and at most 100', hint: 'Try: ' + ticker + ' target 20%' });
          return;
        }
        if (weights[ticker] != null) {
          duplicates.push(ticker);
          errors.push({ line: lineNo, text: raw.trim(), reason: ticker + ' appears twice — keeping the last value', hint: 'Remove one of the ' + ticker + ' lines' });
        }
        weights[ticker] = val;
        weightLines[ticker] = lineNo;
        return;
      }
      errors.push({ line: lineNo, text: raw.trim(), reason: 'could not parse this line', hint: 'Use: TICKER target 20%  (or TICKER: 20%, or "IDX30 ETF" 30%)' });
    });
    var total = 0;
    Object.keys(weights).forEach(function (k) { total += weights[k]; });
    if (total > 100.0001) errors.push({ line: 0, text: '', reason: 'targets total ' + total.toFixed(1) + '% (>100%)', hint: 'Reduce somewhere by ' + (total - 100).toFixed(1) + 'pp' });
    return { weightsByTicker: weights, bandPp: bandPp, errors: errors, duplicates: duplicates, totalPct: total, locks: locks, mins: mins, maxs: maxs, adds: adds, equalize: equalize, presetRef: presetRef, conditionals: conditionals, weightLines: weightLines, addLines: addLines, removes: removes, only: only, scales: scales, scaleLines: scaleLines, echoes: echoes, moves: moves, rounds: rounds, swaps: swaps };
  }
  /* Full Rules interpreter: executes a parsed script over a universe of
     {slug,ticker,weight} and returns a per-statement trace. Pure and
     deterministic — the Studio's stepped runner consumes steps[] one by one,
     the instant Apply button jumps to the final step. Unknown tickers are
     ignored here (the Studio surfaces them as errors). Locked tickers keep
     their current weight (opts.currentWeightsBySlug) or universe weight. */
  function executeRules(parsed, universe, opts) {
    if (!parsed || !Array.isArray(universe) || !universe.length) return null;
    opts = opts || {};
    var currentBySlug = opts.currentWeightsBySlug || {};
    var lockSet = {};
    (parsed.locks || []).forEach(function (t) { lockSet[String(t).toUpperCase()] = true; });
    var work = universe.map(function (u) {
      return { slug: u.slug, ticker: String(u.ticker || '').toUpperCase(), weight: u.weight };
    });
    var desired = {}, steps = [];
    function snapshot(label, line) {
      steps.push({
        label: label, line: line || 0,
        weights: work.map(function (w) { return { slug: w.slug, ticker: w.ticker, weight: desired[w.slug] }; })
      });
    }
    function isLocked(tk) { return !!lockSet[tk]; }
    // Universe surgery first: keep-only filter, then explicit removals.
    if (parsed.only && parsed.only.tickers && parsed.only.tickers.length) {
      var beforeOnly = work.length;
      work = work.filter(function (w) { return parsed.only.tickers.indexOf(w.ticker) > -1; });
      if (!work.length) return null;
      work.forEach(function (w) { desired[w.slug] = w.weight; });
      if (work.length < beforeOnly) snapshot('keep only ' + parsed.only.tickers.join(', '), parsed.only.line || 0);
    }
    if (parsed.removes && parsed.removes.length) {
      var removedLabels = [];
      parsed.removes.forEach(function (rm) {
        for (var ri = 0; ri < work.length; ri++) {
          if (work[ri].ticker === rm.ticker) { work.splice(ri, 1); removedLabels.push(rm.ticker); break; }
        }
      });
      if (!work.length) return null;
      if (removedLabels.length) snapshot('remove ' + removedLabels.join(', '), parsed.removes[0].line || 0);
    }
    // Baseline: locks keep current, equalize shares evenly, else universe weight.
    work.forEach(function (w) {
      if (isLocked(w.ticker)) desired[w.slug] = isNum(currentBySlug[w.slug]) ? currentBySlug[w.slug] : w.weight;
      else if (parsed.equalize) desired[w.slug] = 100 / work.length;
      else desired[w.slug] = w.weight;
    });
    if (parsed.equalize) snapshot('Equalize baseline (' + work.length + ' holdings)', 0);
    (parsed.echoes || []).forEach(function (e) { snapshot('echo: ' + e.text, e.line || 0); });
    // Target statements, in script line order.
    var targetOrder = work.filter(function (w) { return parsed.weightsByTicker && parsed.weightsByTicker[w.ticker] != null; });
    targetOrder.sort(function (a, b) { return ((parsed.weightLines || {})[a.ticker] || 0) - ((parsed.weightLines || {})[b.ticker] || 0); });
    targetOrder.forEach(function (w) {
      if (isLocked(w.ticker)) { snapshot(w.ticker + ' target skipped (locked)', (parsed.weightLines || {})[w.ticker] || 0); return; }
      desired[w.slug] = parsed.weightsByTicker[w.ticker];
      snapshot(w.ticker + ' target ' + parsed.weightsByTicker[w.ticker] + '%', (parsed.weightLines || {})[w.ticker] || 0);
    });
    // Add statements (+pp).
    work.forEach(function (w) {
      if (!parsed.adds || parsed.adds[w.ticker] == null) return;
      if (isLocked(w.ticker)) { snapshot('add ' + w.ticker + ' skipped (locked)', (parsed.addLines || {})[w.ticker] || 0); return; }
      desired[w.slug] = Math.max(0, desired[w.slug] + parsed.adds[w.ticker]);
      snapshot('add ' + w.ticker + ' +' + parsed.adds[w.ticker] + 'pp -> ' + desired[w.slug].toFixed(1) + '%', (parsed.addLines || {})[w.ticker] || 0);
    });
    // Scale statements: multiply desired weight by a factor (unlocked only).
    work.forEach(function (w) {
      if (!parsed.scales || parsed.scales[w.ticker] == null) return;
      if (isLocked(w.ticker)) { snapshot('scale ' + w.ticker + ' skipped (locked)', (parsed.scaleLines || {})[w.ticker] || 0); return; }
      desired[w.slug] = Math.max(0, desired[w.slug] * parsed.scales[w.ticker]);
      snapshot('scale ' + w.ticker + ' by ' + Math.round(parsed.scales[w.ticker] * 100) + '% -> ' + desired[w.slug].toFixed(1) + '%', (parsed.scaleLines || {})[w.ticker] || 0);
    });
    // Conditionals against desired weights, script order.
    (parsed.conditionals || []).forEach(function (cond) {
      var srcW = null, tgtW = null, i;
      for (i = 0; i < work.length; i++) {
        if (work[i].ticker === cond.ticker) srcW = work[i];
        if (work[i].ticker === cond.targetTicker) tgtW = work[i];
      }
      if (!srcW || !tgtW) { snapshot('if ' + cond.ticker + '… skipped (ticker not in portfolio)', cond.line || 0); return; }
      var srcVal = desired[srcW.slug];
      var fires = cond.op === 'above' ? srcVal > cond.threshold : srcVal < cond.threshold;
      var label = 'if ' + cond.ticker + ' ' + cond.op + ' ' + cond.threshold + '% (' + srcVal.toFixed(1) + '%) -> ' + (fires ? 'fires: ' + cond.action + ' ' + cond.targetTicker + ' ' + cond.value + '%' : 'does not fire');
      if (fires && !isLocked(cond.targetTicker)) {
        if (cond.action === 'max') desired[tgtW.slug] = Math.min(desired[tgtW.slug], cond.value);
        else if (cond.action === 'min') desired[tgtW.slug] = Math.max(desired[tgtW.slug], cond.value);
        else desired[tgtW.slug] = cond.value;
      } else if (fires && isLocked(cond.targetTicker)) label += ' (locked, skipped)';
      snapshot(label, cond.line || 0);
    });
    // Moves: transfer percentage points between holdings (unlocked only).
    (parsed.moves || []).forEach(function (mv) {
      var fromW = null, toW = null, mi;
      for (mi = 0; mi < work.length; mi++) {
        if (work[mi].ticker === mv.from) fromW = work[mi];
        if (work[mi].ticker === mv.to) toW = work[mi];
      }
      if (!fromW || !toW) { snapshot('move ' + mv.from + '->' + mv.to + ' skipped (ticker not in portfolio)', mv.line || 0); return; }
      if (isLocked(mv.from) || isLocked(mv.to)) { snapshot('move ' + mv.from + '->' + mv.to + ' skipped (locked)', mv.line || 0); return; }
      var actual = Math.min(mv.amount, desired[fromW.slug]);
      desired[fromW.slug] -= actual;
      desired[toW.slug] += actual;
      snapshot('move ' + mv.from + '->' + mv.to + ' ' + actual.toFixed(1) + 'pp', mv.line || 0);
    });
    // Rounds: snap desired weight to nearest step.
    (parsed.rounds || []).forEach(function (rd) {
      var rw = null, ri;
      for (ri = 0; ri < work.length; ri++) if (work[ri].ticker === rd.ticker) rw = work[ri];
      if (!rw) { snapshot('round ' + rd.ticker + ' skipped (not in portfolio)', rd.line || 0); return; }
      if (isLocked(rd.ticker)) { snapshot('round ' + rd.ticker + ' skipped (locked)', rd.line || 0); return; }
      desired[rw.slug] = Math.max(0, Math.round(desired[rw.slug] / rd.step) * rd.step);
      snapshot('round ' + rd.ticker + ' to nearest ' + rd.step + '% -> ' + desired[rw.slug].toFixed(1) + '%', rd.line || 0);
    });
    // Swaps: exchange desired weights of two holdings.
    (parsed.swaps || []).forEach(function (sw) {
      var aw = null, bw = null, si;
      for (si = 0; si < work.length; si++) {
        if (work[si].ticker === sw.a) aw = work[si];
        if (work[si].ticker === sw.b) bw = work[si];
      }
      if (!aw || !bw) { snapshot('swap ' + sw.a + ' ' + sw.b + ' skipped (ticker not in portfolio)', sw.line || 0); return; }
      if (isLocked(sw.a) || isLocked(sw.b)) { snapshot('swap ' + sw.a + ' ' + sw.b + ' skipped (locked)', sw.line || 0); return; }
      var tmp = desired[aw.slug];
      desired[aw.slug] = desired[bw.slug];
      desired[bw.slug] = tmp;
      snapshot('swap ' + sw.a + ' <-> ' + sw.b, sw.line || 0);
    });
    // Locks / bounds / normalize pool.
    var lockedSum = 0;
    work.forEach(function (w) { if (isLocked(w.ticker)) lockedSum += desired[w.slug]; });
    var pool = Math.max(0, 100 - lockedSum);
    var unlocked = work.filter(function (w) { return !isLocked(w.ticker); });
    function scalePool() {
      var s = 0;
      unlocked.forEach(function (w) { s += desired[w.slug]; });
      if (s > 0) unlocked.forEach(function (w) { desired[w.slug] *= pool / s; });
      else if (unlocked.length) unlocked.forEach(function (w) { desired[w.slug] = pool / unlocked.length; });
    }
    var bounded = false;
    unlocked.forEach(function (w) {
      if (parsed.mins && parsed.mins[w.ticker] != null && desired[w.slug] < parsed.mins[w.ticker]) { desired[w.slug] = parsed.mins[w.ticker]; bounded = true; }
      if (parsed.maxs && parsed.maxs[w.ticker] != null && desired[w.slug] > parsed.maxs[w.ticker]) { desired[w.slug] = parsed.maxs[w.ticker]; bounded = true; }
    });
    scalePool();
    snapshot((parsed.locks && parsed.locks.length ? 'Locks held (' + parsed.locks.join(', ') + '), ' : '') + (bounded ? 'min/max bounds applied, ' : '') + 'normalize unlocked to ' + pool.toFixed(1) + '% pool', 0);
    return {
      weights: work.map(function (w) { return { slug: w.slug, ticker: w.ticker, weight: desired[w.slug] }; }),
      steps: steps, lockedSum: lockedSum, pool: pool
    };
  }
  function feeAdjustedReturn(grossReturn, annualFee) {
    if (!isNum(grossReturn) || !isNum(annualFee)) return null;
    // Multiplicative fee drag: (1+g)(1-f) - 1 (not g - f).
    return (1 + grossReturn) * (1 - annualFee) - 1;
  }

  return {
    clamp: clamp, isNum: isNum, approx: approx,
    mulberry32: mulberry32, hashSeed: hashSeed, gaussian: gaussian,
    fmtIDR: fmtIDR, fmtCompactIDR: fmtCompactIDR, fmtPct: fmtPct, fmtPctAbs: fmtPctAbs,
    compoundInterest: compoundInterest, inflationAdjusted: inflationAdjusted,
    futureCost: futureCost, realRate: realRate,
    loanPayment: loanPayment, amortize: amortize,
    cagr: cagr, npv: npv, irr: irr, roi: roi,
    retirementProjection: retirementProjection, requiredMonthlySaving: requiredMonthlySaving,
    emergencyFund: emergencyFund, dcaSimulate: dcaSimulate,
    bondPrice: bondPrice, bondYtm: bondYtm, depositMaturity: depositMaturity,
    maxDrawdown: maxDrawdown, sharpeFromReturns: sharpeFromReturns,
    groupOf: groupOf, defaultCorrelation: defaultCorrelation,
    portfolioStats: portfolioStats, stressImpact: stressImpact,
    monteCarloBand: monteCarloBand, growthOf100: growthOf100, quantile: quantile,
    riskContributions: riskContributions, driftAfterGrowth: driftAfterGrowth,
    rebalanceBandOf: rebalanceBandOf, rebalanceTrades: rebalanceTrades,
    parseAllocationRules: parseAllocationRules, executeRules: executeRules, feeAdjustedReturn: feeAdjustedReturn
  };
});
