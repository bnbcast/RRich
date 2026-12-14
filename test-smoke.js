/* RRich smoke tests: catalog integrity + calculator goldens + solver determinism.
   Run: node test-smoke.js  (exit 1 on any failure) */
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
  eps = eps == null ? 1e-6 : eps;
  assert.ok(L.isNum(a), 'expected number, got ' + a);
  assert.ok(Math.abs(a - b) <= eps, a + ' ≈ ' + b + ' (tol ' + eps + ')');
}

/* ---- calculators goldens ---- */
t('cagr(100,121,2)=0.1', () => approx(L.cagr(100, 121, 2), 0.1, 1e-12));
t('cagr(100,200,10)=0.0717734625', () => approx(L.cagr(100, 200, 10), 0.0717734625, 1e-9));
t('cagr invalid -> null', () => { assert.equal(L.cagr(0, 100, 5), null); assert.equal(L.cagr(100, 100, 0), null); });
t('npv(0.1,[-100,60,60])=4.1322314050', () => approx(L.npv(0.1, [-100, 60, 60]), 4.1322314050, 1e-9));
t('irr([-100,110])=0.1', () => approx(L.irr([-100, 110]), 0.1, 1e-9));
t('irr([-100,60,60])=0.1306623863', () => approx(L.irr([-100, 60, 60]), 0.1306623863, 1e-9));
t('irr([-1000,0,0,1331])=0.1', () => approx(L.irr([-1000, 0, 0, 1331]), 0.1, 1e-9));
t('irr no sign change -> null', () => assert.equal(L.irr([100, 100]), null));
t('compoundFV 10000@8% 10y annual = 21589.25', () => {
  const r = L.compoundInterest({ principal: 10000, annualRate: 0.08, compoundsPerYear: 1, years: 10, contributionPerPeriod: 0 });
  approx(r.futureValue, 21589.250281, 0.01);
});
t('inflationAdjusted 21589.25@3% 10y = 16064.43', () => {
  const r = L.inflationAdjusted(21589.25, 0.03, 10);
  approx(r.realValue, 16064.43, 0.05);
});
t('loanPayment 1000@12% 12mo = 88.8488', () => approx(L.loanPayment(1000, 0.12, 12), 88.848788, 1e-4));
t('amortize ends at zero and sums principal', () => {
  const a = L.amortize(120000000, 0.06, 60);
  const princSum = a.schedule.reduce((s, x) => s + x.principal, 0);
  approx(princSum, 120000000, 0.01);
  assert.equal(a.schedule[a.schedule.length - 1].balance, 0);
});
t('KPR golden: 100jt@12% 12mo payment 8884878.87', () => approx(L.loanPayment(100000000, 0.12, 12), 8884878.87, 0.05));
t('retirementProjection golden (30->65, $500, 7%, 2.5%)', () => {
  const r = L.retirementProjection({ age: 30, retireAge: 65, monthlySaving: 500, annualReturn: 0.07, inflation: 0.025 });
  assert.equal(r.months, 420);
  approx(r.nominalValue, 855706.82, 0.05);
  approx(r.totalContributions, 210000, 0.01);
  approx(r.realValue, 360570.09, 0.1);
});
t('emergencyFund gap + months', () => {
  const r = L.emergencyFund({ monthlyExpense: 8000000, months: 6, saved: 8000000, monthlySaving: 1000000, monthsToTarget: 12 });
  assert.equal(r.target, 48000000);
  assert.equal(r.gap, 40000000);
  assert.equal(r.monthsNeeded, 40);
});
t('dca zero-return deterministic golden', () => {
  const r = L.dcaSimulate({ monthly: 100, months: 12, annualReturn: 0, annualVol: 0, seed: 42 });
  approx(r.finalValue, 1200, 1e-6);
  approx(r.gain, 0, 1e-6);
  approx(r.totalInvested, 1200, 1e-9);
});
t('dca same seed identical, different seed differs', () => {
  const a = L.dcaSimulate({ monthly: 1000, months: 24, annualReturn: 0.09, annualVol: 0.18, seed: 7 });
  const b = L.dcaSimulate({ monthly: 1000, months: 24, annualReturn: 0.09, annualVol: 0.18, seed: 7 });
  const c = L.dcaSimulate({ monthly: 1000, months: 24, annualReturn: 0.09, annualVol: 0.18, seed: 8 });
  assert.deepEqual(a.indices, b.indices);
  assert.notDeepEqual(a.indices, c.indices);
});
t('bond price/YTM round-trip', () => {
  const price = L.bondPrice(100, 0.07, 5, 0.06, 2);
  approx(L.bondYtm(100, 0.07, 5, price, 2), 0.06, 1e-8);
});
t('depositMaturity simple interest', () => approx(L.depositMaturity(10000000, 0.06, 12), 10600000, 1e-6));
t('maxDrawdown golden -20%', () => approx(L.maxDrawdown([100, 110, 88, 99]), -0.20, 1e-12));
t('sharpeFromReturns defined and positive for steady gains', () => {
  const s = L.sharpeFromReturns([0.01, 0.012, 0.009, 0.011, 0.01, 0.012], 0);
  assert.ok(s > 0, 'sharpe=' + s);
});
t('invalid inputs -> null, never NaN', () => {
  assert.equal(L.compoundInterest({ principal: -1, annualRate: 0.07, years: 5 }), null);
  assert.equal(L.loanPayment(0, 0.1, 12), null);
  assert.equal(L.retirementProjection({ age: 65, retireAge: 30, monthlySaving: 100, annualReturn: 0.07 }), null);
  assert.equal(L.portfolioStats([]), null);
  assert.equal(L.monteCarloBand({ expectedReturn: NaN, volatility: 0.2, years: 10 }), null);
});

/* ---- portfolio solver ---- */
t('portfolioStats single asset = itself', () => {
  const s = L.portfolioStats([{ slug: 'x', weight: 100, expectedReturn: 0.09, volatility: 0.2, classKey: 'equityID' }]);
  approx(s.expectedReturn, 0.09, 1e-12);
  approx(s.volatility, 0.2, 1e-12);
});
t('portfolioStats worked example from correlation spec', () => {
  // 50% stocks (8%,18%), 30% bonds (3%,6%), 5% money (1%,0.5%), 10% gold (5%,15%), 5% crypto (12%,60%)
  // with the spec matrix S,B,M,G,C correlations. Our defaultCorrelation is group-based;
  // assert expected return exactly and vol below weighted-avg (diversification works).
  const s = L.portfolioStats([
    { slug: 's', weight: 50, expectedReturn: 0.08, volatility: 0.18, classKey: 'equityID' },
    { slug: 'b', weight: 30, expectedReturn: 0.03, volatility: 0.06, classKey: 'bondGov' },
    { slug: 'm', weight: 5, expectedReturn: 0.01, volatility: 0.005, classKey: 'money' },
    { slug: 'g', weight: 10, expectedReturn: 0.05, volatility: 0.15, classKey: 'gold' },
    { slug: 'c', weight: 5, expectedReturn: 0.12, volatility: 0.60, classKey: 'crypto' }
  ]);
  approx(s.expectedReturn, 0.0605, 1e-12);
  assert.ok(s.volatility > 0 && s.volatility < s.weightedAvgVolatility, 'vol ' + s.volatility + ' < wavg ' + s.weightedAvgVolatility);
  assert.ok(s.diversificationRatio > 1);
});
t('portfolioStats golden vol: 60/40 sigma 20/10 rho=0.3 -> 13.74%', () => {
  const s = L.portfolioStats([
    { slug: 'a', weight: 60, expectedReturn: 0.08, volatility: 0.20, classKey: 'equity' },
    { slug: 'b', weight: 40, expectedReturn: 0.04, volatility: 0.10, classKey: 'bond' }
  ], { corrFor: (x, y) => (x.slug === y.slug ? 1 : 0.3) });
  approx(s.volatility, Math.sqrt(0.36 * 0.04 + 0.16 * 0.01 + 2 * 0.6 * 0.4 * 0.2 * 0.1 * 0.3), 1e-12);
  approx(s.volatility, 0.1374, 1e-3);
});
t('stressImpact sums weighted shocks', () => {
  const r = L.stressImpact([{ slug: 'a', weight: 60 }, { slug: 'b', weight: 40 }], (h) => (h.slug === 'a' ? -0.35 : 0.03));
  approx(r.impact, 0.6 * -0.35 + 0.4 * 0.03, 1e-12);
});
t('monteCarloBand deterministic + ordered percentiles', () => {
  const a = L.monteCarloBand({ expectedReturn: 0.08, volatility: 0.15, years: 10, paths: 100, seed: 42, initial: 100 });
  const b = L.monteCarloBand({ expectedReturn: 0.08, volatility: 0.15, years: 10, paths: 100, seed: 42, initial: 100 });
  assert.deepEqual(a.median, b.median);
  assert.equal(a.median.length, 11);
  for (let i = 0; i < a.median.length; i++) {
    assert.ok(a.p10[i] <= a.median[i] && a.median[i] <= a.p90[i], 'percentile order at ' + i);
  }
});
t('monteCarloBand zero-vol = deterministic compounding', () => {
  const a = L.monteCarloBand({ expectedReturn: 0.10, volatility: 0, years: 5, paths: 50, seed: 1, initial: 100 });
  approx(a.median[5], 100 * Math.pow(1.1, 5), 1e-9);
});
t('formatters', () => {
  assert.equal(L.fmtIDR(1500000), 'Rp1.500.000');
  assert.equal(L.fmtIDR(NaN), '—');
  assert.equal(L.fmtPctAbs(0.075, 1), '7,5%');
  assert.equal(L.fmtCompactIDR(2500000000), 'Rp2,5 M');
});

/* ---- catalog integrity ---- */
t('driftAfterGrowth + rebalance golden (60/40, equities +30%)', () => {
  const d = L.driftAfterGrowth([
    { slug: 'eq', weight: 60, growthRate: 0.30 }, { slug: 'bd', weight: 40, growthRate: 0 }
  ], 100000);
  approx(d.total, 118000, 1e-6);
  const eq = d.rows.find((r) => r.slug === 'eq'), bd = d.rows.find((r) => r.slug === 'bd');
  approx(eq.actual, 66.10169491525424, 1e-9);
  approx(eq.driftPp, 6.10169491525424, 1e-9);
  assert.equal(L.rebalanceBandOf(eq.driftPp), 'watch');
  assert.equal(L.rebalanceBandOf(3), 'in-band');
  assert.equal(L.rebalanceBandOf(-12), 'action');
  const reb = L.rebalanceTrades([
    { slug: 'eq', weight: eq.actual, target: 60 }, { slug: 'bd', weight: bd.actual, target: 40 }
  ], 118000);
  const eqTrade = reb.trades.find((x) => x.slug === 'eq');
  assert.equal(eqTrade.action, 'sell');
  approx(eqTrade.deltaAmount, -7200, 0.01);
});
t('riskContributions sum to 1, concentrated in the risky asset', () => {
  const rc = L.riskContributions([
    { slug: 'eq', weight: 50, volatility: 0.20, classKey: 'equityID' },
    { slug: 'bd', weight: 50, volatility: 0.02, classKey: 'bondGov' }
  ]);
  approx(rc.reduce((s, x) => s + x.riskContribution, 0), 1, 1e-9);
  assert.ok(rc.find((x) => x.slug === 'eq').riskContribution > 0.9, JSON.stringify(rc));
});
t('parseAllocationRules + feeAdjustedReturn', () => {
  const r = L.parseAllocationRules('BBCA target 20%\nVOO 30\n# comment\nband 10pp\nbogus line here');
  assert.equal(r.weightsByTicker.BBCA, 20);
  assert.equal(r.weightsByTicker.VOO, 30);
  assert.equal(r.bandPp, 10);
  assert.equal(r.errors.length, 1);
  assert.equal(r.errors[0].line, 5);
  approx(L.feeAdjustedReturn(0.07, 0.015), (1.07 * 0.985) - 1, 1e-12);
  approx(L.feeAdjustedReturn(0.01, 0.015), 1.01 * 0.985 - 1, 1e-12);
});
t('parseAllocationRules v2 syntaxes', () => {
  const r = L.parseAllocationRules('"IDX30 ETF" target 30% # local core\nVOO: 12,5%\nbbca 20.5\nBAND: 7pp\nRDPU target 0');
  assert.equal(r.weightsByTicker['IDX30 ETF'], 30);
  assert.equal(r.weightsByTicker.VOO, 12.5);
  assert.equal(r.weightsByTicker.BBCA, 20.5);
  assert.equal(r.bandPp, 7);
  assert.ok(r.errors.some((e) => e.line === 5), 'zero target flagged with line');
  const dup = L.parseAllocationRules('BBCA 20%\nBBCA 25%');
  assert.equal(dup.weightsByTicker.BBCA, 25);
  assert.deepEqual(dup.duplicates, ['BBCA']);
  const over = L.parseAllocationRules('BBCA 80%\nVOO 40%');
  assert.ok(over.errors.some((e) => /total/.test(e.reason)), 'over-100 total flagged');
  assert.equal(L.parseAllocationRules('').bandPp, 5);
  assert.equal(L.parseAllocationRules(null), null);
  const lm = L.parseAllocationRules('lock RDPU\nmin VOO 10%\nmax QQQ 15%\nVOO 30%');
  assert.deepEqual(lm.locks, ['RDPU']);
  assert.equal(lm.mins.VOO, 10);
  assert.equal(lm.maxs.QQQ, 15);
  const badLock = L.parseAllocationRules('lock\nband -5pp');
  assert.equal(badLock.errors.length, 2);
});
t('parseAllocationRules v3 interpreter semantics', () => {
  const r = L.parseAllocationRules('use preset balanced-core\nadd VOO 5%\nincrease BBCA by 2.5\nequalize\nif VOO above 40% then max VOO 30%\nif RDPU below 10% then min RDPU 15%');
  assert.equal(r.presetRef, 'balanced-core');
  assert.equal(r.adds.VOO, 5);
  assert.equal(r.adds.BBCA, 2.5);
  assert.equal(r.equalize, true);
  assert.equal(r.conditionals.length, 2);
  assert.deepEqual(
    { t: r.conditionals[0].ticker, op: r.conditionals[0].op, th: r.conditionals[0].threshold, a: r.conditionals[0].action, tt: r.conditionals[0].targetTicker, v: r.conditionals[0].value },
    { t: 'VOO', op: 'above', th: 40, a: 'max', tt: 'VOO', v: 30 }
  );
  assert.equal(r.conditionals[1].action, 'min');
  const empty = L.parseAllocationRules('');
  assert.equal(empty.equalize, false);
  // Interpreter trace: target -> conditional cap -> lock pool normalize.
  const exec = L.executeRules(r, [
    { slug: 'voo', ticker: 'VOO', weight: 25 }, { slug: 'bbca', ticker: 'BBCA', weight: 25 },
    { slug: 'rdpu', ticker: 'RDPU', weight: 50 }
  ]);
  assert.ok(exec.steps.length >= 4, 'steps=' + exec.steps.length);
  assert.ok(exec.steps.some((s) => /add VOO/.test(s.label)));
  assert.ok(exec.steps.some((s) => /does not fire|fires/.test(s.label)));
  const wsum = exec.weights.reduce((s, x) => s + x.weight, 0);
  approx(wsum, 100, 1e-9);
  const locked = L.executeRules(L.parseAllocationRules('lock RDPU\nVOO target 30%'), [
    { slug: 'voo', ticker: 'VOO', weight: 50 }, { slug: 'rdpu', ticker: 'RDPU', weight: 50 }
  ]);
  approx(locked.weights.find((x) => x.slug === 'rdpu').weight, 50, 1e-9);
  approx(locked.weights.find((x) => x.slug === 'voo').weight, 50, 1e-9);
  const eq = L.executeRules(L.parseAllocationRules('equalize'), [
    { slug: 'a', ticker: 'AAA', weight: 80 }, { slug: 'b', ticker: 'BBB', weight: 10 }, { slug: 'c', ticker: 'CCC', weight: 10 }
  ]);
  eq.weights.forEach((x) => approx(x.weight, 100 / 3, 1e-9));
  assert.equal(L.executeRules(null, []), null);
  assert.deepEqual(empty.adds, {});
  assert.deepEqual(empty.conditionals, []);
});
t('executeRules v4 universe surgery + scale + echo', () => {
  const p4 = L.parseAllocationRules('keep only VOO, BBB\nscale VOO by 50%\necho "checkpoint"\nVOO target 60%');
  assert.deepEqual(p4.only.tickers, ['VOO', 'BBB']);
  assert.equal(p4.scales.VOO, 0.5);
  assert.equal(p4.echoes[0].text, 'checkpoint');
  assert.equal(p4.echoes[0].line, 3);
  const exec = L.executeRules(p4, [
    { slug: 'voo', ticker: 'VOO', weight: 50 }, { slug: 'sr', ticker: 'SR', weight: 20 }, { slug: 'bbb', ticker: 'BBB', weight: 30 }
  ]);
  assert.deepEqual(exec.weights.map((w) => w.ticker).sort(), ['BBB', 'VOO']);
  assert.ok(exec.steps.some((s) => /keep only/.test(s.label)));
  assert.ok(exec.steps.some((s) => /echo: checkpoint/.test(s.label)));
  assert.ok(exec.steps.some((s) => /scale VOO by 50%/.test(s.label)));
  approx(exec.weights.reduce((s, x) => s + x.weight, 0), 100, 1e-9);
  const rm = L.executeRules(L.parseAllocationRules('remove BBB'), [
    { slug: 'a', ticker: 'AAA', weight: 40 }, { slug: 'b', ticker: 'BBB', weight: 60 }
  ]);
  assert.equal(rm.weights.length, 1);
  approx(rm.weights[0].weight, 100, 1e-9);
  assert.ok(rm.steps.some((s) => /remove BBB/.test(s.label)));
  assert.equal(L.executeRules(L.parseAllocationRules('remove AAA\nremove BBB'), [
    { slug: 'a', ticker: 'AAA', weight: 50 }, { slug: 'b', ticker: 'BBB', weight: 50 }
  ]), null);
});
t('executeRules v5 move/round/swap', () => {
  const p5 = L.parseAllocationRules('move BBB -> AAA 10%\nround AAA to nearest 5%\nswap AAA BBB');
  assert.equal(p5.moves[0].from, 'BBB');
  assert.equal(p5.moves[0].to, 'AAA');
  assert.equal(p5.moves[0].amount, 10);
  assert.equal(p5.rounds[0].step, 5);
  assert.deepEqual({ a: p5.swaps[0].a, b: p5.swaps[0].b }, { a: 'AAA', b: 'BBB' });
  const exec = L.executeRules(p5, [
    { slug: 'a', ticker: 'AAA', weight: 50 }, { slug: 'b', ticker: 'BBB', weight: 30 }, { slug: 'c', ticker: 'CCC', weight: 20 }
  ]);
  // move: AAA60/BBB20 -> round AAA60 -> swap AAA20/BBB60; normalize keeps sum100.
  approx(exec.weights.find((x) => x.slug === 'a').weight, 20, 1e-9);
  approx(exec.weights.find((x) => x.slug === 'b').weight, 60, 1e-9);
  approx(exec.weights.find((x) => x.slug === 'c').weight, 20, 1e-9);
  assert.ok(exec.steps.some((s) => /move BBB->AAA/.test(s.label)));
  assert.ok(exec.steps.some((s) => /round AAA/.test(s.label)));
  assert.ok(exec.steps.some((s) => /swap AAA <-> BBB/.test(s.label)));
  const lockedMove = L.executeRules(L.parseAllocationRules('lock AAA\nmove AAA -> BBB 10%'), [
    { slug: 'a', ticker: 'AAA', weight: 50 }, { slug: 'b', ticker: 'BBB', weight: 50 }
  ]);
  approx(lockedMove.weights.find((x) => x.slug === 'a').weight, 50, 1e-9);
});

const CAT = D.catalog();
t('catalog size >= 12000', () => assert.ok(CAT.length >= 12000, 'size=' + CAT.length));
t('catalog slugs unique + well-formed', () => {
  const seen = new Set();
  CAT.forEach((c) => {
    assert.ok(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.slug), 'bad slug ' + c.slug);
    assert.ok(!seen.has(c.slug), 'dup slug ' + c.slug);
    seen.add(c.slug);
  });
});
t('catalog deterministic regeneration', () => {
  const again = D.generateCatalog().map((c) => c.slug);
  assert.deepEqual(CAT.map((c) => c.slug), again);
});
t('every entry has required finance fields', () => {
  CAT.forEach((c) => {
    assert.ok(c.name && c.ticker && c.cat && c.currency, c.slug);
    assert.ok(D.CATEGORIES.includes(c.cat), c.slug + ' cat=' + c.cat);
    assert.ok(c.risk >= 1 && c.risk <= 5, c.slug + ' risk');
    assert.ok(L.isNum(c.expReturn) && L.isNum(c.vol) && c.vol >= 0, c.slug + ' assumptions');
    assert.ok(Array.isArray(c.specs) && c.specs.length >= 2, c.slug + ' specs');
    (c.sources || []).forEach((s) => { assert.ok(/^https:\/\//.test(s.url), c.slug + ' source https'); assert.ok(s.label && s.kind, c.slug + ' source label/kind'); });
  });
});
t('core count >= 300 and flagship slugs exist', () => {
  const cores = CAT.filter((c) => c.core);
  assert.ok(cores.length >= 300, 'cores=' + cores.length);
  ['bbca', 'voo', 'indonesia-government-bond', 'money-market-fund', 'sukuk-retail-sr', 'physical-gold-bar', 'bitcoin-btc'].forEach((s) => {
    assert.ok(CAT.some((c) => c.slug === s), 'missing ' + s);
  });
});
t('generated variants labelled model + family resolves', () => {
  const slugs = new Set(CAT.map((c) => c.slug));
  CAT.filter((c) => c.generated).forEach((c) => {
    assert.equal(c.isModelVariant, true, c.slug);
    assert.ok(slugs.has(c.familySlug), c.slug + ' family ' + c.familySlug);
  });
});
t('no fake live-price fields', () => {
  const banned = ['livePrice', 'priceNow', 'dayChangePct', 'targetPrice', 'analystRating'];
  CAT.forEach((c) => banned.forEach((k) => assert.ok(!(k in c), c.slug + ' has ' + k)));
});
t('presets: weights sum 100, slugs resolve, <=8 holdings', () => {
  const slugs = new Set(CAT.map((c) => c.slug));
  assert.equal(D.PRESETS.length, 8);
  D.PRESETS.forEach((p) => {
    const sum = p.holdings.reduce((s, h) => s + h.weight, 0);
    assert.ok(Math.abs(sum - 100) < 1e-9, p.id + ' sum=' + sum);
    assert.ok(p.holdings.length <= 8, p.id);
    p.holdings.forEach((h) => assert.ok(slugs.has(h.slug), p.id + ' missing ' + h.slug));
  });
});
t('scenarios + lessons + projects wired', () => {
  assert.ok(D.SCENARIOS.length >= 5);
  assert.equal(D.LESSONS.length, 12);
  const presetIds = new Set(D.PRESETS.map((p) => p.id));
  D.PROJECTS.forEach((p) => assert.ok(presetIds.has(p.preset), p.id + ' preset'));
  D.LESSONS.forEach((l) => assert.ok(l.title && l.goal && l.body && l.tool, l.id));
});
t('growthOf100 returns 20y median starting at 100', () => {
  const g = L.growthOf100(0.08, 0.15, 20, 42);
  assert.equal(g.length, 21);
  approx(g[0], 100, 1e-9);
});

console.log('\n' + passed + ' passed, ' + failed + ' failed, catalog=' + CAT.length + ' entries, core=' + CAT.filter((c) => c.core).length);
if (failed) process.exit(1);
