/* Medimarick smoke tests: catalog integrity + clinical-math goldens. Run: node test-smoke.js
   EDUCATION ONLY assertions — these test arithmetic and catalog structure, not clinical safety. */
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

t('BMI golden 70kg/1.75m', () => approx(L.bmi(70, 1.75), 70 / (1.75 * 1.75), 1e-9));
t('BSA Mosteller golden 70kg/170cm', () => approx(L.bsaMosteller(70, 170), Math.sqrt(70 * 170 / 3600), 1e-9));
t('CrCl golden male 60y 70kg Scr1.0 = 77.78', () => approx(L.crCl(60, 'male', 70, 1.0), 80 * 70 / 72, 1e-9));
t('CrCl female factor 0.85', () => approx(L.crCl(60, 'female', 70, 1.0), 80 * 70 / 72 * 0.85, 1e-9));
t('eGFR2021 male 60y Scr0.9 approx 97.7', () => approx(L.eGFR2021(60, 'male', 0.9), 142 * Math.pow(0.9938, 60), 0.6));
t('MAP golden 120/80 = 93.33', () => approx(L.mapCalc(120, 80), 93.3333333, 1e-6));
t('anion gap golden', () => approx(L.anionGap(140, 100, 24), 16, 1e-12));
t('dose mg/kg + cap check', () => {
  approx(L.doseMgPerKg(20, 15), 300, 1e-12);
  const c = L.doseCapCheck(300, 14, 4000);
  assert.equal(c.withinCap, false);
  approx(c.excessMg, 200, 1e-12);
  const ok = L.doseCapCheck(300, 4, 4000);
  assert.equal(ok.withinCap, true);
});
t('renal bands', () => {
  assert.equal(L.renalDoseBand(80).factor, 1);
  assert.equal(L.renalDoseBand(40).factor, 0.75);
  assert.equal(L.renalDoseBand(20).factor, 0.5);
  assert.equal(L.renalDoseBand(5).factor, 0.25);
});
t('drip rates', () => {
  approx(L.dripRateMlPerHour(1000, 8), 125, 1e-12);
  approx(L.dripRateMicrodropsPerMin(1000, 8, 60), 125, 1e-9);
});
t('invalid inputs -> null', () => {
  assert.equal(L.bmi(0, 1.7), null);
  assert.equal(L.crCl(60, 'male', 70, 0), null);
  assert.equal(L.eGFR2021(-1, 'male', 1), null);
  assert.equal(L.doseMgPerKg(-1, 10), null);
});
t('checkInteractions finds curated pairs only among selected', () => {
  const hits = L.checkInteractions(['warfarin', 'aspirin', 'paracetamol'], D.INTERACTIONS);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].severity, 'major');
  assert.deepEqual(L.checkInteractions(['paracetamol', 'cetirizine'], D.INTERACTIONS), []);
  assert.equal(L.checkInteractions(null, D.INTERACTIONS), null);
});
t('polypharmacy bands', () => {
  assert.ok(L.polypharmacyBand(3).startsWith('Low'));
  assert.ok(L.polypharmacyBand(6).startsWith('Polypharmacy'));
  assert.ok(L.polypharmacyBand(12).startsWith('High'));
});

const CAT = D.catalog();
t('catalog size >= 10000 and count fn agrees', () => {
  assert.ok(CAT.length >= 10000, 'size=' + CAT.length);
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
t('core drugs/conditions/labs present with safety fields', () => {
  const cores = CAT.filter((c) => c.core);
  assert.ok(cores.length >= 120, 'cores=' + cores.length);
  ['paracetamol', 'amoxicillin', 'metformin', 'warfarin', 'methotrexate', 'asthma', 'creatinine'].forEach((s) => {
    assert.ok(CAT.some((c) => c.slug === s), 'missing ' + s);
  });
  CAT.filter((c) => c.cat === 'Drugs').forEach((d) => {
    assert.ok(d.doseNote && d.doseNote.length > 10, d.slug + ' doseNote');
    assert.ok(d.summary && d.keyRisks.length >= 1, d.slug + ' cautions');
  });
});
t('interactions resolve to real drug slugs', () => {
  const drugSlugs = new Set(D.DRUGS.map((d) => d.slug));
  assert.ok(D.INTERACTIONS.length >= 15);
  D.INTERACTIONS.forEach((p) => {
    assert.ok(drugSlugs.has(p.a), 'pair a ' + p.a);
    assert.ok(drugSlugs.has(p.b), 'pair b ' + p.b);
    assert.ok(p.note && p.note.length > 20, p.a + '+' + p.b);
  });
});
t('practice cases are simulated + patient fields sane', () => {
  const cases = CAT.filter((c) => c.cat === 'Practice Cases' && c.generated);
  assert.ok(cases.length >= 10000, 'cases=' + cases.length);
  cases.slice(0, 2000).forEach((c) => {
    assert.ok(c.summary.includes('Simulated case'), c.slug + ' simulated label');
    assert.ok(c.patient && c.patient.weightKg > 0 && c.patient.ageYears >= 1, c.slug + ' patient');
    assert.ok(c.learningPoints && c.learningPoints.length >= 3, c.slug + ' learning');
  });
});
t('lab variants cover age/sex grid', () => {
  const labs = CAT.filter((c) => c.cat === 'Lab Tests');
  assert.ok(labs.length >= 300, 'labs=' + labs.length);
  labs.forEach((l) => assert.ok(l.core || l.labRange, l.slug + ' range'));
});
t('presets resolve (drugs + conditions + patient)', () => {
  const slugs = new Set(CAT.map((c) => c.slug));
  assert.ok(D.PRESETS.length >= 4);
  D.PRESETS.forEach((p) => {
    p.drugs.concat(p.conditions).forEach((s) => assert.ok(slugs.has(s), p.id + ' missing ' + s));
    assert.ok(p.patient && p.patient.weightKg > 0 && p.patient.scrMgDl > 0, p.id + ' patient');
  });
});
t('no case entry carries a dose recommendation field', () => {
  CAT.filter((c) => c.cat === 'Practice Cases').forEach((c) => {
    assert.ok(!('doseMg' in c) && !('prescription' in c), c.slug + ' must not carry prescribing fields');
  });
});

console.log('\n' + passed + ' passed, ' + failed + ' failed, catalog=' + CAT.length + ' entries, core=' + CAT.filter((c) => c.core).length);
if (failed) process.exit(1);
