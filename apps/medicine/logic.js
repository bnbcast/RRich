/* MedLogic — pure UMD core for Medimarick (EDUCATION ONLY): bedside
   calculators and interaction checking. No DOM, no randomness.
   Invalid input returns null (never NaN). Formulas are standard teaching
   approximations — always verify against local formularies/guidelines. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.MedLogic = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  function isNum(x) { return typeof x === 'number' && isFinite(x); }
  function clamp(x, lo, hi) { return Math.min(hi, Math.max(lo, x)); }
  function fmtNum(v, digits) {
    if (!isNum(v)) return '—';
    return v.toFixed(digits == null ? 1 : digits).replace('.', ',');
  }
  function bmi(weightKg, heightM) {
    if (!isNum(weightKg) || !isNum(heightM) || weightKg <= 0 || heightM <= 0) return null;
    return weightKg / (heightM * heightM);
  }
  function bmiCategory(b) {
    if (!isNum(b)) return null;
    if (b < 18.5) return 'Underweight';
    if (b < 25) return 'Healthy weight';
    if (b < 30) return 'Overweight';
    return 'Obese';
  }
  function bsaMosteller(weightKg, heightCm) {
    if (!isNum(weightKg) || !isNum(heightCm) || weightKg <= 0 || heightCm <= 0) return null;
    return Math.sqrt(weightKg * heightCm / 3600);
  }
  /* Cockcroft-Gault creatinine clearance (ml/min). Scr in mg/dL. */
  function crCl(ageYears, sex, weightKg, scrMgDl) {
    if (!isNum(ageYears) || !isNum(weightKg) || !isNum(scrMgDl)) return null;
    if (ageYears < 0 || ageYears > 120 || weightKg <= 0 || scrMgDl <= 0) return null;
    var v = (140 - ageYears) * weightKg / (72 * scrMgDl);
    if (String(sex).toLowerCase().charAt(0) === 'f') v *= 0.85;
    return v;
  }
  /* CKD-EPI 2021 (race-free) eGFR in ml/min/1.73m2. Scr mg/dL. */
  function eGFR2021(ageYears, sex, scrMgDl) {
    if (!isNum(ageYears) || !isNum(scrMgDl) || ageYears < 0 || scrMgDl <= 0) return null;
    var female = String(sex).toLowerCase().charAt(0) === 'f';
    var k = female ? 0.7 : 0.9;
    var a = female ? -0.241 : -0.302;
    var ratio = scrMgDl / k;
    var v = 142 * Math.pow(Math.min(ratio, 1), a) * Math.pow(Math.max(ratio, 1), -1.2) * Math.pow(0.9938, ageYears);
    if (female) v *= 1.012;
    return v;
  }
  function mapCalc(sbp, dbp) {
    if (!isNum(sbp) || !isNum(dbp) || sbp <= 0 || dbp < 0) return null;
    return dbp + (sbp - dbp) / 3;
  }
  function anionGap(na, cl, hco3) {
    if (!isNum(na) || !isNum(cl) || !isNum(hco3)) return null;
    return na - (cl + hco3);
  }
  function doseMgPerKg(weightKg, mgPerKg) {
    if (!isNum(weightKg) || !isNum(mgPerKg) || weightKg <= 0 || mgPerKg < 0) return null;
    return weightKg * mgPerKg;
  }
  /* Maximum daily dose check: dosePerAdministration * dosesPerDay vs cap. */
  function doseCapCheck(perDoseMg, dosesPerDay, maxDailyMg) {
    if (!isNum(perDoseMg) || !isNum(dosesPerDay) || !isNum(maxDailyMg)) return null;
    var total = perDoseMg * dosesPerDay;
    return { totalMg: total, maxDailyMg: maxDailyMg, withinCap: total <= maxDailyMg, excessMg: Math.max(0, total - maxDailyMg) };
  }
  /* Generic renal dose banding teaching aid (NOT a prescribing rule). */
  function renalDoseBand(crClValue) {
    if (!isNum(crClValue) || crClValue < 0) return null;
    if (crClValue >= 50) return { band: '>=50', factor: 1, label: 'Standard dose band (verify drug-specific guidance)' };
    if (crClValue >= 30) return { band: '30-49', factor: 0.75, label: 'Reduced band — check drug-specific renal guidance' };
    if (crClValue >= 10) return { band: '10-29', factor: 0.5, label: 'Substantially reduced band — specialist/formulary check' };
    return { band: '<10', factor: 0.25, label: 'Severe impairment band — specialist/formulary check required' };
  }
  function dripRateMlPerHour(volumeMl, durationHours) {
    if (!isNum(volumeMl) || !isNum(durationHours) || volumeMl < 0 || durationHours <= 0) return null;
    return volumeMl / durationHours;
  }
  function dripRateMicrodropsPerMin(volumeMl, durationHours, microdropsPerMl) {
    var mlHr = dripRateMlPerHour(volumeMl, durationHours);
    if (mlHr == null || !isNum(microdropsPerMl) || microdropsPerMl <= 0) return null;
    return mlHr * microdropsPerMl / 60;
  }
  /* pairs: [{a,b,severity,note}] with slugs. Returns matched pairs among selectedSlugs. */
  function checkInteractions(selectedSlugs, pairs) {
    if (!Array.isArray(selectedSlugs) || !Array.isArray(pairs)) return null;
    var set = {};
    selectedSlugs.forEach(function (s) { set[s] = true; });
    var out = [];
    pairs.forEach(function (p) {
      if (p && set[p.a] && set[p.b]) out.push(p);
    });
    return out;
  }
  function polypharmacyBand(count) {
    if (!isNum(count) || count < 0) return null;
    if (count >= 10) return 'High (≥10 medicines)';
    if (count >= 5) return 'Polypharmacy (≥5 medicines)';
    return 'Low (' + count + ' medicines)';
  }
  return {
    clamp: clamp, isNum: isNum, fmtNum: fmtNum,
    bmi: bmi, bmiCategory: bmiCategory, bsaMosteller: bsaMosteller,
    crCl: crCl, eGFR2021: eGFR2021, mapCalc: mapCalc, anionGap: anionGap,
    doseMgPerKg: doseMgPerKg, doseCapCheck: doseCapCheck, renalDoseBand: renalDoseBand,
    dripRateMlPerHour: dripRateMlPerHour, dripRateMicrodropsPerMin: dripRateMicrodropsPerMin,
    checkInteractions: checkInteractions, polypharmacyBand: polypharmacyBand
  };
});
