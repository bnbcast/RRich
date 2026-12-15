/* MedData — pure UMD core for Medimarick. EDUCATION ONLY.
   Curated real drugs/conditions/labs (no invented dose permutations).
   Practice cases are simulated vignettes generated from presentation
   archetypes × age × sex × comorbidity × severity — not real patients. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.MedData = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var CATEGORIES = ['Drugs', 'Conditions', 'Lab Tests', 'Practice Cases'];
  var CATEGORY_META = {
    'Drugs': { icon: 'pill', color: '#4F7CFF', blurb: 'Common medicines: class, cautions, interactions, dose notes.' },
    'Conditions': { icon: 'stetho', color: '#00C2A8', blurb: 'Common presentations: red flags and first workup thinking.' },
    'Lab Tests': { icon: 'flask', color: '#FFB020', blurb: 'Typical adult reference ranges with age/sex variants.' },
    'Practice Cases': { icon: 'person', color: '#B388FF', blurb: 'Simulated vignettes for reasoning practice — not real patients.' }
  };
  var ASSUMPTIONS_NOTE = 'Educational reference only — verify every dose, indication, and range in current local formularies/guidelines (BPOM/FDA labels, Kemenkes/WHO guidance).';
  var DOMAIN_NOTE = ASSUMPTIONS_NOTE;
  var SAFETY_NOTE = 'EDUCATION ONLY — not medical advice, diagnosis, or prescribing guidance. In a real emergency call emergency services / go to the nearest emergency department.';

  function inst(o) {
    o.core = true;
    o.specs = o.specs || [];
    o.keyRisks = o.keyRisks || [];
    o.redFlags = o.redFlags || [];
    o.sources = o.sources || [];
    return o;
  }
  function splitList(s) { return s ? String(s).split(';').map(function (x) { return x.trim(); }).filter(Boolean) : []; }

  /* [slug, code, name, system, summary, doseNote, cautions(;), how, perKg[lo,hi]?] */
  var DRUG_ROWS = [
    ['paracetamol', 'PCM', 'Paracetamol (Acetaminophen)', 'nervous', 'Analgesic/antipyretic for pain and fever.', 'Adults typically 500-1000 mg every 4-6 h, max 4 g/24 h (lower with liver risk/low weight).', 'Liver injury in overdose; hidden paracetamol in combination products; alcohol/liver disease caution', 'Blocks prostaglandin synthesis centrally; minimal anti-inflammatory effect.', [10, 15]],
    ['ibuprofen', 'IBU', 'Ibuprofen', 'musculoskeletal', 'NSAID for pain, fever, inflammation.', 'OTC adults typically 200-400 mg every 4-6 h, max 1200 mg/24 h OTC.', 'GI bleed/ulcer, kidney injury, cardiovascular risk; avoid in pregnancy (esp. late), dehydration, anticoagulant use', 'NSAID: COX inhibition reduces prostaglandins.', [5, 10]],
    ['diclofenac', 'DIC', 'Diclofenac', 'musculoskeletal', 'NSAID for musculoskeletal pain/inflammation.', 'Oral typically 25-50 mg, 2-3x daily (verify local product).', 'GI/CV/renal NSAID risks; cardiovascular history caution', 'NSAID with stronger anti-inflammatory profile.'],
    ['aspirin', 'ASP', 'Aspirin', 'cardiovascular', 'Analgesic at higher doses; antiplatelet at low dose.', 'Antiplatelet typically 75-100 mg daily (indication-specific); analgesic ranges differ.', 'Bleeding risk; Reye risk in children with viral illness; asthma sensitivity', 'Irreversible COX inhibition — antiplatelet effect lasts platelet lifespan.'],
    ['tramadol', 'TRM', 'Tramadol', 'nervous', 'Opioid analgesic for moderate pain.', 'Typically 50-100 mg every 4-6 h, max 400 mg/24 h (verify).', 'Dependence, seizures, serotonin syndrome with serotonergic drugs; sedation with alcohol/benzos', 'Weak opioid agonist + monoamine reuptake inhibition.'],
    ['amoxicillin', 'AMX', 'Amoxicillin', 'infectious', 'Beta-lactam antibiotic for susceptible bacterial infections.', 'Dose varies by indication, severity, weight, renal function — see formulary.', 'Penicillin allergy (anaphylaxis history), rash, C. difficile diarrhea', 'Aminopenicillin: inhibits bacterial cell-wall synthesis.'],
    ['azithromycin', 'AZI', 'Azithromycin', 'infectious', 'Macrolide antibiotic (respiratory, STI, atypical coverage).', 'Common course 500 mg day 1 then 250 mg daily x4 (verify indication/formulary).', 'QT prolongation caution; diarrhea; interactions via QT drugs', 'Macrolide: 50S ribosomal inhibition.'],
    ['ciprofloxacin', 'CIP', 'Ciprofloxacin', 'infectious', 'Fluoroquinolone for selected infections.', 'Typically 250-500 mg every 12 h (indication-specific).', 'Tendon rupture, QT, dysglycemia, CNS effects; pediatric/pregnancy restrictions', 'Fluoroquinolone: DNA gyrase/topoisomerase inhibition.'],
    ['metronidazole', 'MTZ', 'Metronidazole', 'infectious', 'Anaerobic bacteria and protozoa coverage.', 'Typically 400 mg every 8 h (indication-specific).', 'Alcohol intolerance reaction; neuropathy with prolonged use; warfarin interaction', 'Nitroimidazole: DNA damage in anaerobes.'],
    ['doxycycline', 'DOX', 'Doxycycline', 'infectious', 'Tetracycline for atypical/respiratory/tick-borne infections.', 'Typically 100 mg every 12 h initially (verify).', 'Photosensitivity, esophagitis (take upright with water), pregnancy/teeth caution', 'Tetracycline: 30S ribosomal inhibition.'],
    ['ceftriaxone', 'CEF', 'Ceftriaxone (hospital IV)', 'infectious', 'Third-generation cephalosporin, hospital IV use.', 'Hospital dosing by indication/weight (typically 1-2 g daily IV/IM for adults).', 'Hypersensitivity (beta-lactam history), biliary sludging, calcium co-infusion caution in neonates', 'Cephalosporin: bactericidal cell-wall inhibition.'],
    ['amlodipine', 'AML', 'Amlodipine', 'cardiovascular', 'Calcium-channel blocker for hypertension/angina.', 'Typically 5-10 mg once daily.', 'Ankle edema, headache/flushing; do not stop abruptly issues are mainly with beta-blockers', 'Dihydropyridine CCB: L-type calcium channel blockade.'],
    ['losartan', 'LOS', 'Losartan', 'cardiovascular', 'ARB for hypertension and diabetic kidney protection.', 'Typically 50-100 mg once daily (renal/K+ monitoring).', 'Hyperkalemia, renal dysfunction, pregnancy contraindication (fetotoxic)', 'Angiotensin II AT1 receptor blockade.'],
    ['candesartan', 'CAN', 'Candesartan', 'cardiovascular', 'ARB for hypertension/heart failure protocols.', 'Typically starts 8 mg daily, titrated (verify).', 'Hyperkalemia, renal monitoring, pregnancy contraindication', 'Angiotensin II AT1 receptor blockade (long-acting).'],
    ['valsartan', 'VAL', 'Valsartan', 'cardiovascular', 'ARB for hypertension/heart failure.', 'Typically 80-320 mg daily by indication.', 'Hyperkalemia, renal monitoring, pregnancy contraindication', 'Angiotensin II AT1 receptor blockade.'],
    ['ramipril', 'RAM', 'Ramipril', 'cardiovascular', 'ACE inhibitor for hypertension/HF post-MI protocols.', 'Typically starts 1.25-2.5 mg daily, titrated (cough/angioedema history matters).', 'Cough, angioedema, hyperkalemia, renal/pregnancy contraindications', 'ACE inhibition reduces angiotensin II and raises bradykinin.'],
    ['atenolol', 'ATE', 'Atenolol', 'cardiovascular', 'Beta-blocker (cardioselective) for hypertension/angina.', 'Typically 25-100 mg once daily (renal adjustment).', 'Bradycardia, bronchospasm caution in asthma, masks hypoglycemia signs', 'Beta-1 blockade reduces heart rate/contractility.'],
    ['bisoprolol', 'BIS', 'Bisoprolol', 'cardiovascular', 'Cardioselective beta-blocker, HF protocols.', 'Typically 1.25-10 mg once daily titrated.', 'Bradycardia/hypotension; abrupt withdrawal harm in ischemic disease', 'Beta-1 blockade, titration in heart failure is protocolised.'],
    ['furosemide', 'FUR', 'Furosemide', 'cardiovascular', 'Loop diuretic for fluid overload/heart failure.', 'Oral typically 20-40 mg daily initially (titrate to response).', 'Dehydration, hypokalemia, ototoxicity at high IV doses', 'Loop diuretic: Na-K-2Cl cotransporter in thick ascending limb.'],
    ['hydrochlorothiazide', 'HCTZ', 'Hydrochlorothiazide', 'cardiovascular', 'Thiazide diuretic for hypertension.', 'Typically 12.5-25 mg once daily.', 'Hypokalemia/hyponatremia, gout precipitation, photosensitivity', 'Thiazide: Na-Cl cotransporter in distal tubule.'],
    ['spironolactone', 'SPR', 'Spironolactone', 'cardiovascular', 'Potassium-sparing diuretic/aldosterone antagonist.', 'Typically 25-100 mg daily by indication (K+/renal monitoring).', 'Hyperkalemia (esp. with ACEi/ARB/CKD), gynecomastia', 'Aldosterone receptor blockade in collecting duct.'],
    ['atorvastatin', 'ATV', 'Atorvastatin', 'cardiovascular', 'Statin for LDL lowering and CV risk reduction.', 'Typically 10-80 mg once daily (intensity by risk).', 'Myalgia/rhabdomyolysis risk, liver enzyme checks, pregnancy contraindication', 'HMG-CoA reductase inhibition.'],
    ['simvastatin', 'SIM', 'Simvastatin', 'cardiovascular', 'Statin (evening dosing tradition).', 'Typically 10-40 mg in the evening (dose caps with interacting drugs).', 'Myopathy risk rises with CYP3A4 inhibitors and amlodipine co-use (cap applies)', 'HMG-CoA reductase inhibition (prodrug).'],
    ['metformin', 'MET', 'Metformin', 'endocrine', 'First-line type 2 diabetes therapy (hepatic glucose output down).', 'Typically starts 500 mg daily with food, titrated to tolerance/renal function (max varies).', 'Lactic acidosis risk in renal failure/acute illness/contrast protocols; B12 lowering; GI upset', 'Biguanide: decreases hepatic glucose production, improves insulin sensitivity.'],
    ['glibenclamide', 'GLI', 'Glibenclamide (Glyburide)', 'endocrine', 'Sulfonylurea insulin secretagogue.', 'Typically 2.5-10 mg daily (often breakfast); hypoglycemia risk higher in elderly/CKD.', 'Prolonged hypoglycemia, weight gain; beta-blockers mask warning symptoms', 'Closes pancreatic K-ATP channels -> insulin release.'],
    ['insulin-aspart', 'IAS', 'Insulin Aspart (rapid-acting)', 'endocrine', 'Rapid-acting mealtime insulin analog.', 'Units individualized by carbohydrate/insulin-to-carb and correction protocols — specialist/formulary dosing only.', 'Hypoglycemia; injection technique and sick-day rules are safety-critical', 'Rapid-acting insulin analog (onset ~15 min).'],
    ['insulin-glargine', 'IGL', 'Insulin Glargine (basal)', 'endocrine', 'Long-acting basal insulin analog.', 'Units individualized (starting/titration by protocol and glucose monitoring).', 'Hypoglycemia (esp. fasting/overnight); do not mix in same syringe with other insulins', 'Basal insulin analog (peakless ~24 h profile).'],
    ['insulin-nph', 'INP', 'Insulin NPH (intermediate)', 'endocrine', 'Intermediate-acting basal insulin suspension.', 'Units individualized with monitoring; resuspend gently before use.', 'Hypoglycemia; variable absorption vs analogs', 'NPH: protamine-suspension intermediate insulin.'],
    ['levothyroxine', 'LVT', 'Levothyroxine', 'endocrine', 'Thyroid hormone replacement for hypothyroidism.', 'Typically starts 25-100 mcg daily fasting, titrated by TSH every 4-6 weeks (verify).', 'Over-replacement: palpitations/weight loss; interactions with iron/calcium timing', 'Synthetic T4 converted to T3 peripherally.'],
    ['salbutamol', 'SAL', 'Salbutamol Inhaler', 'respiratory', 'Short-acting beta-2 bronchodilator (reliever).', 'MDI typically 100 mcg/puff, 1-2 puffs as needed (device/formulary specific).', 'Tremor, palpitations, hypokalemia at high doses; overuse signals poor control', 'Beta-2 agonism relaxes bronchial smooth muscle.'],
    ['budesonide-inhaler', 'BUD', 'Budesonide Inhaler', 'respiratory', 'Inhaled corticosteroid controller for asthma.', 'Dose by device/strength and severity (daily controller, rinse mouth).', 'Oral thrush/hoarseness; growth monitoring in children (long-term)', 'Inhaled glucocorticoid suppresses airway inflammation.'],
    ['fluticasone-inhaler', 'FLT', 'Fluticasone Inhaler', 'respiratory', 'Inhaled corticosteroid controller for asthma.', 'Dose by device/strength (daily controller, rinse mouth).', 'Oral candidiasis risk; systemic effects at very high doses', 'Inhaled glucocorticoid suppresses airway inflammation.'],
    ['montelukast', 'MON', 'Montelukast', 'respiratory', 'Leukotriene modifier for asthma/allergic rhinitis.', 'Typically 10 mg nightly in adults (age-banded in children).', 'Neuropsychiatric symptoms warning — stop/report mood changes', 'Cysteinyl leukotriene receptor antagonist.'],
    ['cetirizine', 'CET', 'Cetirizine', 'respiratory', 'Second-generation antihistamine for allergy.', 'Typically 10 mg once daily in adults (renal adjustment).', 'Mild sedation in some people; anticholinergic effects low', 'H1 receptor inverse agonist (peripheral).'],
    ['loratadine', 'LOR', 'Loratadine', 'respiratory', 'Second-generation antihistamine for allergy.', 'Typically 10 mg once daily in adults.', 'Generally non-sedating; headache reported', 'H1 receptor inverse agonist (peripheral).'],
    ['chlorpheniramine', 'CHL', 'Chlorpheniramine', 'respiratory', 'First-generation (sedating) antihistamine.', 'Typically 4 mg every 4-6 h in adults (max per label).', 'Sedation, anticholinergic effects (dry mouth, urinary retention), driving impairment', 'H1 blockade with central/anticholinergic effects.'],
    ['omeprazole', 'OME', 'Omeprazole', 'gi', 'Proton-pump inhibitor for acid-related disorders.', 'Typically 20 mg once daily before food (course by indication).', 'Long-term: B12/magnesium lowering, bone/C. diff associations; CYP interactions', 'Irreversible gastric H+/K+ ATPase inhibition.'],
    ['ondansetron', 'OND', 'Ondansetron', 'gi', 'Antiemetic (5-HT3 antagonist).', 'Typically 4-8 mg per dose (indication/protocol specific).', 'QT prolongation caution with other QT drugs; headache/constipation', 'Serotonin 5-HT3 receptor blockade in CTZ/gut.'],
    ['domperidone', 'DOM', 'Domperidone', 'gi', 'Prokinetic/antiemetic (peripheral D2 blockade).', 'Typically 10 mg up to 3x daily short courses (cardiac caution, max dose rules vary).', 'QT prolongation/sudden cardiac risk — avoid with QT drugs and cardiac disease', 'Dopamine D2 antagonism in upper GI tract.'],
    ['diazepam', 'DZP', 'Diazepam', 'nervous', 'Benzodiazepine: anxiety, muscle spasm, seizures (short-term).', 'Typically 2-10 mg per dose (shortest course, dependence risk).', 'Dependence, sedation, falls; dangerous with alcohol/opioids', 'GABA-A positive allosteric modulator (benzo site).'],
    ['alprazolam', 'ALP', 'Alprazolam', 'nervous', 'Benzodiazepine for anxiety/panic (short-term).', 'Low starting doses (e.g. 0.25 mg) titrated cautiously — dependence risk.', 'Dependence/withdrawal seizures if stopped abruptly; sedation interactions', 'GABA-A positive allosteric modulator (benzo site).'],
    ['gabapentin', 'GAB', 'Gabapentin', 'nervous', 'Neuropathic pain / seizure adjunct.', 'Titrated doses (e.g. 300 mg test doses escalating); renal adjustment required.', 'Sedation, dizziness, misuse potential; taper to stop', 'Binds alpha2-delta calcium channel subunit.'],
    ['amitriptyline', 'AMI', 'Amitriptyline', 'nervous', 'Tricyclic antidepressant; also neuropathic pain at lower doses.', 'Often starts 10-25 mg at night for pain; depression dosing higher/protocolised.', 'Anticholinergic effects, cardiac conduction risk in overdose, sedation', 'Monoamine reuptake inhibition + anticholinergic/sedative effects.'],
    ['sertraline', 'SER', 'Sertraline', 'nervous', 'SSRI antidepressant/anxiety therapy.', 'Typically starts 25-50 mg daily, titrated (weeks to effect).', 'Activation/GI upset early; bleeding risk with NSAIDs/anticoagulants; discontinuation syndrome', 'Serotonin transporter (SERT) inhibition.'],
    ['fluoxetine', 'FLU', 'Fluoxetine', 'nervous', 'SSRI antidepressant/anxiety therapy.', 'Typically 20 mg daily (long half-life; interactions persist weeks).', 'CYP2D6 inhibition interactions; activation/GI effects; serotonin syndrome combos', 'Serotonin transporter (SERT) inhibition, active metabolite norfluoxetine.'],
    ['warfarin', 'WAR', 'Warfarin', 'hematology', 'Vitamin K antagonist anticoagulation (INR-guided).', 'Dose individualized by INR protocol and interacting factors — never fixed-dose.', 'Major bleeding risk; many diet/drug interactions; teratogenic', 'VKORC1 inhibition reduces vitamin K clotting factors II/VII/IX/X.'],
    ['clopidogrel', 'CLO', 'Clopidogrel', 'cardiovascular', 'P2Y12 antiplatelet after stenting/ACS protocols.', 'Typically 75 mg daily (loading by protocol).', 'Bleeding risk; reduced activation with strong CYP2C19 inhibitors (omeprazole debated)', 'Irreversible P2Y12 platelet inhibition (prodrug).'],
    ['enoxaparin', 'ENO', 'Enoxaparin (hospital brand example)', 'hematology', 'Low-molecular-weight heparin for VTE prophylaxis/treatment.', 'Weight/renal-based SC dosing by protocol — hospital/formulary dosing only.', 'Bleeding, heparin-induced thrombocytopenia (HIT) monitoring, neuraxial timing rules', 'Antithrombin-mediated factor Xa inhibition predominant.'],
    ['prednisolone', 'PRE', 'Prednisolone', 'immune', 'Systemic corticosteroid for inflammatory/autoimmune conditions.', 'Dose/duration by indication with taper rules — never stop abruptly after prolonged use.', 'Hyperglycemia, hypertension, infection masking, mood/sleep effects; GI bleed with NSAIDs', 'Glucocorticoid receptor agonism (broad anti-inflammatory).'],
    ['dexamethasone', 'DEX', 'Dexamethasone', 'immune', 'Potent glucocorticoid (cerebral edema, croup, protocols).', 'Dose by indication/weight (single high-potency doses differ from prednisolone).', 'Hyperglycemia, fluid retention (less than prednisolone), infection masking', 'Glucocorticoid receptor agonism (long-acting).'],
    ['methotrexate', 'MTX', 'Methotrexate (weekly — specialist only)', 'immune', 'DMARD/antineoplastic at specialist-supervised doses.', 'WEEKLY dosing only for rheumatic indications — daily use can be fatal. Folic acid co-prescription per protocol.', 'Hepatotoxicity, myelosuppression, teratogenicity; NSAID/alcohol interactions', 'Antifolate: DHFR inhibition at high exposure; anti-inflammatory at low weekly doses.'],
    ['allopurinol', 'ALL', 'Allopurinol', 'musculoskeletal', 'Urate-lowering therapy for gout prevention.', 'Typically starts 100 mg daily, titrated to urate target (renal adjustment).', 'Hypersensitivity syndrome (HLA-B*1502 risk in some ancestries — screening per local guidance)', 'Xanthine oxidase inhibition reduces uric acid production.'],
    ['colchicine', 'COL', 'Colchicine', 'musculoskeletal', 'Acute gout flare therapy (low-dose regimen).', 'Low-dose regimens (e.g. 0.5-1 mg then hourly small doses in protocols) — toxicity margin is narrow.', 'Diarrhea, marrow/GI toxicity in overdose or renal/hepatic impairment; CYP3A4/P-gp interactions', 'Microtubule polymerization inhibition, anti-inflammatory in gout.'],
    ['hydrocortisone-cream', 'HCT', 'Hydrocortisone Cream (topical)', 'immune', 'Low-potency topical steroid for eczema/dermatitis.', 'Thin layer 1-2x daily short courses on affected skin (avoid face/genitals unless directed).', 'Skin thinning with prolonged potent steroid misuse; infection masking', 'Topical glucocorticoid suppresses cutaneous inflammation.']
  ];

  function drugInst(row) {
    var slug = row[0], code = row[1], name = row[2], system = row[3];
    var perKg = row[8] || null;
    return inst({
      slug: slug, ticker: code, code: code, name: name, cat: 'Drugs', classKey: system,
      sector: system, market: 'Formulary — verify local', currency: '—',
      risk: 3, expReturn: 0, vol: 0,
      summary: row[4],
      lead: row[4] + ' This article is an educational summary — dosing, indications, and contraindications must be checked in the current local formulary/label before any clinical use.',
      how: row[7] + ' Monitoring and interaction details below are teaching points, not prescribing instructions.',
      pros: splitList(row[6]).slice(0, 2).map(function (x) { return 'Caution: ' + x; }),
      keyRisks: splitList(row[6]),
      suitableFor: 'Education and case practice. Actual use only with a licensed prescriber/pharmacist and current formulary.',
      horizon: 'Per formulary',
      doseNote: row[5],
      perKg: perKg,
      flavorTags: [system],
      specs: [
        ['System', system], ['Dose note (educational)', row[5]],
        ['Pregnancy', 'Check formulary — do not rely on memory'],
        ['Key cautions', row[6]]
      ],
      sources: []
    });
  }
  var DRUGS = DRUG_ROWS.map(drugInst);

  /* [slug, code, name, system, summary, redFlags(;), workup] */
  var CONDITION_ROWS = [
    ['hypertension', 'HTN', 'Hypertension', 'cardiovascular', 'Sustained elevated blood pressure — usually asymptomatic until complications.', 'Chest pain; breathlessness; neuro symptoms; severe headache with very high BP; pregnancy with headache/visual change', 'Confirm with repeated standardized measurements (and ambulatory/home readings where available); baseline renal, electrolytes, glucose/lipids; assess end-organ damage.'],
    ['type-2-diabetes', 'T2DM', 'Type 2 Diabetes Mellitus', 'endocrine', 'Chronic hyperglycemia with insulin resistance and relative deficiency.', 'Vomiting/abdominal pain/rapid breathing (ketoacidosis); severe dehydration; foot ulcer infection; sudden vision loss', 'HbA1c and glucose criteria; renal function/albuminuria; lipids/BP; foot, eye, and CV risk assessment.'],
    ['asthma', 'AST', 'Asthma', 'respiratory', 'Reversible airway obstruction with variable airflow limitation.', 'Cannot speak full sentences; silent chest; exhaustion; poor reliever response; cyanosis', 'History of triggers/atopy; spirometry when stable; inhaler technique and adherence review; exacerbation action plan.'],
    ['copd', 'COPD', 'Chronic Obstructive Pulmonary Disease', 'respiratory', 'Progressive airflow limitation, usually smoking-related.', 'Increasing breathlessness with confusion/drowsiness; hemoptysis; chest pain; fever with purulent sputum', 'Spirometry confirmation; smoking/vaccine status; exacerbation triggers; inhaler technique.'],
    ['pneumonia', 'PNE', 'Pneumonia', 'infectious', 'Lower respiratory infection with consolidation.', 'Hypoxia, severe breathlessness, confusion, hypotension, pleuritic chest pain', 'Observations/SpO2, chest examination/imaging, severity scores per local protocol; sputum/blood cultures where indicated.'],
    ['uti', 'UTI', 'Urinary Tract Infection', 'infectious', 'Infection of urinary tract, commonly lower tract cystitis.', 'Flank pain/fever/vomiting (upper tract); rigors/hypotension; pregnancy; retention with pain', 'Urinalysis and culture before antibiotics where feasible; pregnancy test where relevant; renal function if unwell.'],
    ['gastroenteritis', 'GE', 'Acute Gastroenteritis', 'gi', 'Diarrhea +/- vomiting, usually infectious and self-limiting.', 'Dehydration signs; blood in stool; severe abdominal pain; reduced urine; elderly/infant vulnerability', 'Hydration assessment, electrolytes if severe/prolonged; stool testing only when indicated (blood, travel, outbreaks).'],
    ['migraine', 'MIG', 'Migraine', 'nervous', 'Recurrent headache syndrome with nausea/photo-phonophobia.', 'Thunderclap onset; focal neurology; fever/neck stiffness; worst-ever headache; new headache over age 50', 'Headache diary (triggers, aura, medication overuse); BP; neuro exam; imaging only for red-flag features.'],
    ['osteoarthritis', 'OA', 'Osteoarthritis', 'musculoskeletal', 'Degenerative joint disease with pain and stiffness.', 'Hot swollen joint (septic arthritis until excluded); trauma; unexplained weight loss/night pain', 'Pattern of use-related pain/easing with rest; imaging only when it changes management; strength/weight plan.'],
    ['low-back-pain', 'LBP', 'Low Back Pain', 'musculoskeletal', 'Very common; most episodes are non-specific mechanical pain.', 'Bladder/bowel dysfunction, saddle anesthesia; cancer history with weight loss; fever/IVDU (discitis); major trauma', 'Red-flag screen first; activity advice; imaging reserved for red flags or persistent disabling courses.'],
    ['gerd-dyspepsia', 'GERD', 'GERD / Dyspepsia', 'gi', 'Acid reflux and upper-abdominal discomfort syndromes.', 'Dysphagia/odynophagia; GI bleeding; unintentional weight loss; persistent vomiting; anemia', 'Alarm-feature screen; H. pylori strategy per local guidance; medication/alcohol review.'],
    ['allergic-rhinitis', 'AR', 'Allergic Rhinitis', 'respiratory', 'IgE-mediated nasal/ocular allergy symptoms.', 'Unilateral obstruction/polyp; epistaxis; orbital swelling/vision change', 'Allergy history and triggers; intranasal therapy technique; asthma comorbidity check.'],
    ['eczema', 'ECZ', 'Eczema (Atopic Dermatitis)', 'immune', 'Relapsing itchy inflammatory skin disease.', 'Honey-colored crusting/pain (impetigo); eczema herpeticum blisters; eye involvement', 'Severity/extent, triggers, infection screen, emollient/topical steroid plan and skin-care education.'],
    ['acne', 'ACN', 'Acne Vulgaris', 'immune', 'Inflammatory pilosebaceous disease of adolescence/adults.', 'Sudden severe nodulocystic flare; scarring risk; signs of endocrine excess', 'Lesion grading, cosmetics/medication review, pregnancy status before retinoids (teratogenic).'],
    ['anxiety-disorder', 'ANX', 'Anxiety Disorder', 'nervous', 'Excessive worry/fear with somatic and functional impact.', 'Suicidal ideation; chest pain mimics; substance withdrawal seizures', 'GAD-style history, caffeine/substances, thyroid/medical mimics, risk and support assessment.'],
    ['depression', 'DEP', 'Depressive Disorder', 'nervous', 'Low mood/anhedonia with cognitive and somatic symptoms.', 'Suicidal intent/plan/means; psychosis; postpartum onset; mania switch history', 'PHQ-style quantification, safety planning, bipolar screen before antidepressants, medical mimics (thyroid/anemia).'],
    ['insomnia', 'INS', 'Insomnia', 'nervous', 'Difficulty initiating/maintaining sleep with daytime impact.', 'Loud snoring/apneas; restless legs; mania (reduced need for sleep); substance use', 'Sleep diary, caffeine/alcohol/screens, mood and sleep-apnea screens; CBT-I principles first.'],
    ['epilepsy', 'EPI', 'Epilepsy', 'nervous', 'Recurrent unprovoked seizures.', 'Prolonged seizure >5 min; injury; pregnancy on valproate; driving safety', 'Seizure semiology video/history, triggers, adherence, EEG/neuroimaging referral pathways.'],
    ['heart-failure', 'HF', 'Heart Failure', 'cardiovascular', 'Ventricular dysfunction with congestion/low output syndromes.', 'Acute breathlessness/pink frothy sputum; hypotension; chest pain; syncope', 'BNP, ECG, imaging/echo pathways; congestion vs perfusion exam; medication tolerance review.'],
    ['hyperlipidemia', 'LIP', 'Hyperlipidemia', 'cardiovascular', 'Elevated atherogenic lipids increasing CV risk.', 'Tendon xanthomata (familial), eruptive xanthomata with severe triglycerides', 'Fasting/non-fasting lipid panel per protocol; diabetes/CKD/thyroid secondary causes; global CV risk score.'],
    ['gout', 'GOUT', 'Gout', 'musculoskeletal', 'Crystal arthritis from monosodium urate deposition.', 'Hot joint with fever (septic arthritis mimic); tophi ulceration/infection', 'Urate level (may be normal in flare), renal function, diuretic/alcohol review; joint aspiration when diagnosis uncertain.'],
    ['iron-deficiency-anemia', 'IDA', 'Iron Deficiency Anemia', 'hematology', 'Microcytic anemia from negative iron balance.', 'GI bleeding signs; severe dyspnea/chest pain; pica; menorrhagia history', 'Ferritin/iron studies interpretation with inflammation, GI blood loss evaluation per age/sex, dietary review.'],
    ['obesity', 'OBE', 'Obesity', 'endocrine', 'Excess adiposity with cardiometabolic risk.', 'Rapid weight gain (endocrine/Cushing features); sleep apnea symptoms', 'BMI/waist, BP/glucose/lipids, sleep apnea screen, medication-induced weight review.'],
    ['viral-hepatitis', 'HEP', 'Viral Hepatitis (Overview)', 'infectious', 'Hepatotropic viral infections with hepatitis syndromes.', 'Encephalopathy, coagulopathy, jaundice with severe symptoms; pregnancy exposures', 'Serology panels by virus, LFTs/INR, fibrosis assessment pathways, vaccination of contacts where relevant.']
  ];
  var CONDITIONS = CONDITION_ROWS.map(function (r) {
    return inst({
      slug: r[0], ticker: r[1], code: r[1], name: r[2], cat: 'Conditions', classKey: r[3],
      sector: r[3], market: 'Guideline-based', currency: '—', risk: 3, expReturn: 0, vol: 0,
      summary: r[4],
      lead: r[4] + ' Red-flag and workup points below are teaching summaries — follow current local guidelines for real care.',
      how: r[6],
      pros: [], keyRisks: splitList(r[5]),
      redFlags: splitList(r[5]),
      suitableFor: 'Clinical reasoning practice and revision.',
      horizon: 'Per guideline',
      doseNote: 'See drug articles and local guidelines.',
      flavorTags: [r[3]],
      specs: [['System', r[3]], ['Red flags', r[5]], ['First workup', r[6]]],
      sources: []
    });
  });

  /* [slug, code, name, unit, adultRange, note] */
  var LAB_ROWS = [
    ['hemoglobin', 'HB', 'Hemoglobin', 'g/dL', 'F 12.0-15.5 · M 13.5-17.5', 'Interpret with MCV, symptoms, pregnancy, altitude/smoking.'],
    ['wbc-count', 'WBC', 'White Cell Count', 'x10^9/L', '4.0-11.0', 'Differential matters more than total in many contexts.'],
    ['platelets', 'PLT', 'Platelet Count', 'x10^9/L', '150-400', 'Check for clumping if unexpectedly low (EDTA artifact).'],
    ['creatinine', 'CRE', 'Creatinine (serum)', 'mg/dL', 'F 0.5-0.9 · M 0.7-1.2', 'Muscle mass, diet, and drugs affect levels; trend with eGFR/CrCl.'],
    ['alt', 'ALT', 'ALT (Alanine Aminotransferase)', 'U/L', '<40 (lab-dependent)', 'Hepatocellular injury pattern; check ALP/bilirubin alongside.'],
    ['ast', 'AST', 'AST (Aspartate Aminotransferase)', 'U/L', '<40 (lab-dependent)', 'Also released from muscle/hemolysis — context required.'],
    ['total-bilirubin', 'BIL', 'Total Bilirubin', 'mg/dL', '0.2-1.2', 'Fractionate when elevated (direct vs indirect patterns).'],
    ['fasting-glucose', 'FGL', 'Fasting Glucose', 'mg/dL', '70-99 (normal fasting)', 'Confirm diabetes criteria with repeat/HbA1c per guideline.'],
    ['hba1c', 'A1C', 'HbA1c', '%', '<5.7 normal · ≥6.5 diabetes range', 'Affected by anemia, hemoglobinopathies, recent transfusion.'],
    ['sodium', 'NA', 'Sodium (serum)', 'mmol/L', '135-145', 'Correct for glucose in hyperglycemia interpretations.'],
    ['potassium', 'K', 'Potassium (serum)', 'mmol/L', '3.5-5.0', 'Hemolysis falsely elevates; ECG correlation when abnormal.'],
    ['chloride', 'CL', 'Chloride (serum)', 'mmol/L', '98-107', 'Interpret with bicarbonate/anion gap and volume status.'],
    ['bicarbonate', 'HCO3', 'Bicarbonate (venous)', 'mmol/L', '22-28', 'Low values suggest metabolic acidosis compensation/primary loss.'],
    ['calcium-total', 'CA', 'Total Calcium', 'mg/dL', '8.5-10.5', 'Correct for albumin (or ionized calcium) before acting.'],
    ['tsh', 'TSH', 'TSH', 'mIU/L', '0.4-4.5 (non-pregnant adults)', 'Pregnancy and assay differences shift ranges — use lab range.'],
    ['total-cholesterol', 'TC', 'Total Cholesterol', 'mg/dL', '<200 desirable', 'Global CV risk matters more than any single lipid fraction.'],
    ['ldl', 'LDL', 'LDL Cholesterol', 'mg/dL', '<100 optimal (risk-based targets vary)', 'Targets intensify with established ASCVD/diabetes per guidelines.'],
    ['hdl', 'HDL', 'HDL Cholesterol', 'mg/dL', 'M >40 · F >50 protective trend', 'Low HDL often tracks triglycerides/insulin resistance.'],
    ['triglycerides', 'TG', 'Triglycerides (fasting)', 'mg/dL', '<150', 'Severe elevation (>500) raises pancreatitis concern.'],
    ['uric-acid', 'UA', 'Uric Acid', 'mg/dL', 'F 2.4-6.0 · M 3.4-7.0', 'Asymptomatic hyperuricemia usually needs cause review, not reflex treatment.'],
    ['bun', 'BUN', 'Blood Urea Nitrogen', 'mg/dL', '7-20', 'Raised by dehydration, GI bleed, high protein/catabolism.'],
    ['albumin', 'ALB', 'Albumin (serum)', 'g/dL', '3.5-5.5', 'Nutrition, inflammation, liver synthetic function, losses.'],
    ['crp', 'CRP', 'C-Reactive Protein', 'mg/L', '<5 (standard assay)', 'Non-specific inflammation marker; trend with clinical picture.'],
    ['esr', 'ESR', 'Erythrocyte Sedimentation Rate', 'mm/h', '0-20 (rises with age/anemia)', 'Very non-specific; age/sex/anemia adjustments needed.'],
    ['ferritin', 'FER', 'Ferritin', 'ng/mL', 'F 15-150 · M 30-400', 'Acute-phase reactant — inflammation can mask iron deficiency.']
  ];
  var LAB_AGE_GROUPS = [
    ['child', 'Child (1-5 y)'], ['school', 'School-age (6-11 y)'], ['adolescent', 'Adolescent (12-17 y)'],
    ['adult-f', 'Adult female (18-64 y)'], ['adult-m', 'Adult male (18-64 y)'], ['older', 'Older adult (65+ y)']
  ];
  function labRangeFor(row, ageSlug, sex) {
    var adult = row[4];
    if (ageSlug === 'child' || ageSlug === 'school') return 'Pediatric age-specific range — use the testing laboratory\u2019s pediatric reference (not the adult range).';
    if (ageSlug === 'adolescent') return adult + ' (adult range shown; verify against laboratory adolescent ranges).';
    if (ageSlug === 'adult-f') {
      if (row[0] === 'hemoglobin') return '12.0-15.5';
      if (row[0] === 'creatinine') return '0.5-0.9';
      if (row[0] === 'uric-acid') return '2.4-6.0';
      if (row[0] === 'ferritin') return '15-150';
      if (row[0] === 'hdl') return '>50';
      return adult;
    }
    if (ageSlug === 'adult-m') {
      if (row[0] === 'hemoglobin') return '13.5-17.5';
      if (row[0] === 'creatinine') return '0.7-1.2';
      if (row[0] === 'uric-acid') return '3.4-7.0';
      if (row[0] === 'ferritin') return '30-400';
      if (row[0] === 'hdl') return '>40';
      return adult;
    }
    return adult + ' (older-adult range may differ; use laboratory range).';
  }
  var LABS = LAB_ROWS.map(function (r) {
    return inst({
      slug: r[0], ticker: r[1], code: r[1], name: r[2], cat: 'Lab Tests', classKey: 'labs',
      sector: 'Laboratory', market: 'Laboratory-dependent', currency: r[3], risk: 1, expReturn: 0, vol: 0,
      summary: r[5] + ' Typical adult range: ' + r[4] + ' ' + r[3] + '.',
      lead: r[2] + ' is reported in ' + r[3] + '. Adult reference: ' + r[4] + '. ' + r[5],
      how: 'Interpretation is contextual: symptoms, trends, medications, fasting state, and the testing laboratory\u2019s own reference intervals outrank any memorized range. Repeat unexpected critical values after checking sample quality (hemolysis, dilution, timing).',
      pros: [], keyRisks: ['Single thresholds mislead — trend and context rule'],
      suitableFor: 'Students learning lab interpretation.',
      horizon: 'Per clinical context',
      doseNote: 'Range only — verify with the reporting laboratory.',
      flavorTags: ['labs'],
      specs: [['Unit', r[3]], ['Adult reference', r[4]], ['Note', r[5]]],
      labUnit: r[3], adultRange: r[4], labNote: r[5],
      sources: []
    });
  });

  /* Curated interaction pairs (educational; absence of a pair is NOT safety). */
  var INTERACTIONS = [
    { a: 'warfarin', b: 'aspirin', severity: 'major', note: 'Bleeding risk rises sharply — combined use only with specialist indication and GI protection review.' },
    { a: 'warfarin', b: 'ibuprofen', severity: 'major', note: 'NSAID + anticoagulant: GI/major bleeding risk. Prefer alternatives discussed with prescriber.' },
    { a: 'warfarin', b: 'diclofenac', severity: 'major', note: 'NSAID + anticoagulant bleeding risk as above.' },
    { a: 'aspirin', b: 'ibuprofen', severity: 'moderate', note: 'GI bleeding risk up; ibuprofen can interfere with aspirin antiplatelet effect depending on timing.' },
    { a: 'ibuprofen', b: 'prednisolone', severity: 'moderate', note: 'Steroid + NSAID increases GI ulcer/bleed risk — gastroprotection review.' },
    { a: 'methotrexate', b: 'ibuprofen', severity: 'major', note: 'NSAIDs reduce methotrexate clearance — toxicity risk, especially high-dose MTX/renal impairment.' },
    { a: 'amlodipine', b: 'simvastatin', severity: 'moderate', note: 'Simvastatin dose is capped (usually 20 mg) with amlodipine — myopathy risk.' },
    { a: 'losartan', b: 'spironolactone', severity: 'moderate', note: 'Hyperkalemia and renal deterioration risk — K+/creatinine monitoring essential.' },
    { a: 'furosemide', b: 'ibuprofen', severity: 'moderate', note: 'NSAIDs blunt diuretic effect and stress kidneys — volume/BP may worsen.' },
    { a: 'tramadol', b: 'fluoxetine', severity: 'major', note: 'Serotonin syndrome risk (also seizure threshold) — avoid combination without specialist review.' },
    { a: 'tramadol', b: 'diazepam', severity: 'major', note: 'Additive sedation/respiratory depression — avoid alcohol and other sedatives.' },
    { a: 'diazepam', b: 'alprazolam', severity: 'moderate', note: 'Duplicate benzodiazepines: additive sedation/dependence — review need for both.' },
    { a: 'sertraline', b: 'ibuprofen', severity: 'moderate', note: 'SSRI + NSAID increases GI bleeding risk.' },
    { a: 'clopidogrel', b: 'omeprazole', severity: 'moderate', note: 'Omeprazole may reduce clopidogrel activation (evidence debated) — discuss PPI choice with pharmacist/cardiology.' },
    { a: 'glibenclamide', b: 'atenolol', severity: 'moderate', note: 'Beta-blockers mask hypoglycemia warning signs (tremor/palpitations) — glucose monitoring caution.' },
    { a: 'prednisolone', b: 'glibenclamide', severity: 'moderate', note: 'Steroids raise glucose and can destabilize diabetes control — monitor closely.' },
    { a: 'doxycycline', b: 'warfarin', severity: 'moderate', note: 'INR may rise — anticoagulation monitoring when antibiotics change.' },
    { a: 'ondansetron', b: 'azithromycin', severity: 'moderate', note: 'Both can prolong QT — review other QT risks/electrolytes.' }
  ];

  /* [slug, code, name, system, complaint, redFlags(;), considerations] */
  var PRESENTATION_ROWS = [
    ['case-chest-discomfort', 'CXRX', 'Chest Discomfort', 'cardiovascular', 'central chest pressure/discomfort', 'Pain with exertion or sweating; breathlessness; radiation to jaw/arm; hypotension', 'Acute coronary syndrome, pulmonary embolism, aortic dissection, GERD/musculoskeletal mimics — emergency evaluation first.'],
    ['case-breathlessness', 'SOB', 'Breathlessness', 'respiratory', 'progressive shortness of breath', 'SpO2 low, cannot speak sentences, stridor, pink frothy sputum, confusion', 'Asthma/COPD exacerbation, heart failure, pneumonia, PE, anemia — ABCDE assessment.'],
    ['case-fever', 'FEV', 'Fever', 'infectious', 'measured fever with systemic symptoms', 'Rigors/hypotension, neck stiffness, petechial rash, focal neurology, dehydration', 'Source hunt: respiratory, urinary, GI, skin, CNS; sepsis recognition and cultures before antibiotics when indicated.'],
    ['case-cough', 'COU', 'Persistent Cough', 'respiratory', 'cough lasting weeks', 'Hemoptysis, weight loss/night sweats, hypoxia, clubbing', 'Post-viral, asthma, GERD, ACE-inhibitor effect, TB in the right context — duration and exposures guide workup.'],
    ['case-abdo-pain', 'ABD', 'Abdominal Pain', 'gi', 'diffuse abdominal pain', 'Rigidity/guarding, GI bleeding, persistent vomiting, jaundice, pregnancy with pain/bleeding', 'Surgical vs medical causes, pregnancy test where relevant, observations and analgesia review.'],
    ['case-headache', 'HEAD', 'Headache', 'nervous', 'new or changed headache pattern', 'Thunderclap; focal neurology; fever/neck stiffness; worst-ever; new onset over 50', 'Primary headache disorders vs secondary causes — red-flag screen determines imaging urgency.'],
    ['case-dizziness', 'DIZ', 'Dizziness / Vertigo', 'nervous', 'episodic dizziness and imbalance', 'Focal neurology, chest pain/palpitations, syncope with injury, severe dehydration', 'BPPV vs vestibular vs cardiovascular causes; orthostatic vitals and medication review.'],
    ['case-palpitations', 'PALP', 'Palpitations', 'cardiovascular', 'awareness of rapid/irregular heartbeat', 'Chest pain, syncope, severe breathlessness, hypotension', 'ECG capture during symptoms where possible; thyroid, anemia, caffeine/stimulant review.'],
    ['case-leg-swelling', 'EDE', 'Leg Swelling', 'cardiovascular', 'progressive bilateral leg edema', 'Unilateral painful swelling (DVT); acute breathlessness; rapidly rising weight', 'Heart failure, venous insufficiency, hypoalbuminemia, drug-induced (CCB) edema.'],
    ['case-rash', 'RASH', 'New Rash', 'immune', 'widespread itchy rash', 'Mucosal blisters, facial swelling, fever with purpura, skin pain (SJS spectrum)', 'Allergic, infectious, drug reaction timelines; distribution/morphology drives next steps.'],
    ['case-diarrhea', 'DIAR', 'Diarrhea', 'gi', 'acute watery diarrhea', 'Dehydration, blood in stool, severe pain, fever with rigors', 'Infectious vs medication/food causes; hydration and electrolyte risk in extremes of age.'],
    ['case-vomiting', 'VOM', 'Vomiting', 'gi', 'persistent vomiting', 'Hematemesis, severe dehydration, severe headache/neurology, pregnancy hyperemesis signs', 'Obstruction, infection, metabolic, neurologic, and drug causes — hydration first.'],
    ['case-urinary', 'UTI-SX', 'Urinary Pain/Frequency', 'renal', 'dysuria with frequency and urgency', 'Flank pain/fever, retention, visible hematuria clots, pregnancy', 'Cystitis vs pyelonephritis vs STI/prostatitis context; culture before antibiotics when indicated.'],
    ['case-fatigue', 'FAT', 'Fatigue', 'endocrine', 'persistent tiredness and low energy', 'Weight loss, pallor/bleeding, breathlessness at rest, suicidal ideation', 'Anemia, thyroid, diabetes, sleep apnea, mood, medications — broad but structured screen.'],
    ['case-weight-loss', 'WL', 'Unintentional Weight Loss', 'endocrine', 'losing weight without trying', 'Night sweats, lymphadenopathy, GI bleeding, dysphagia', 'Malignancy, hyperthyroidism, diabetes, malabsorption, depression — quantify and investigate purposefully.'],
    ['case-sore-throat', 'THR', 'Sore Throat', 'infectious', 'sore throat with odynophagia', 'Drooling/stridor, unilateral swelling, neck stiffness, dehydration', 'Viral vs bacterial pharyngitis scores, abscess signs, supportive care thresholds.'],
    ['case-joint-pain', 'JNT', 'Joint Pain', 'musculoskeletal', 'painful swollen joint(s)', 'Hot red joint with fever (septic arthritis), rash, psoriasis pattern', 'Crystal, septic, autoimmune vs degenerative — aspiration when a hot joint is undifferentiated.'],
    ['case-back-pain', 'BACK', 'Back Pain', 'musculoskeletal', 'low back pain radiating to buttock/leg', 'Bladder/bowel change, saddle anesthesia, weakness, fever, cancer history', 'Red-flag screen, radiculopathy exam, imaging only when indicated.'],
    ['case-numbness', 'NUMB', 'Numbness / Weakness', 'nervous', 'new limb numbness and weakness', 'Face/arm/leg focal deficit (stroke clock), progressive ascent, sphincter involvement', 'Vascular vs compressive vs peripheral causes; time-critical stroke pathway when focal.'],
    ['case-vision', 'VIS', 'Visual Change', 'nervous', 'new blurred vision or visual field loss', 'Sudden loss, eye pain/redness, neurologic deficits, severe headache', 'Ophthalmic vs neurologic localization; urgent referral thresholds.'],
    ['case-low-mood', 'MOOD', 'Low Mood', 'nervous', 'weeks of low mood and anhedonia', 'Suicidal plan/means, psychosis, postpartum context, mania history', 'Safety assessment first, medical mimics, sleep/appetite, support and follow-up planning.'],
    ['case-anxiety', 'ANX-SX', 'Anxiety Symptoms', 'nervous', 'episodic anxiety with palpitations and breathlessness', 'Chest pain, suicidal ideation, substance withdrawal features', 'Panic vs cardiac/thyroid mimics; caffeine/substance review; coping and therapy pathways.'],
    ['case-confusion', 'CONF', 'Confusion', 'nervous', 'acute confusion and inattention', 'Fever, hypoxia, focal neurology, recent medication changes, dehydration', 'Delirium screen (ABCDE, glucose, infection, drugs, metabolic) — treat causes, protect safety.'],
    ['case-thirst', 'THIRST', 'Excessive Thirst / Urination', 'endocrine', 'polyuria with polydipsia', 'Vomiting/abdominal pain/rapid breathing, weight loss, dehydration', 'Diabetes mellitus vs diabetes insipidus vs hypercalcemia — glucose first, then osmolality context.']
  ];
  var PRESENTATIONS = PRESENTATION_ROWS.map(function (r) {
    return inst({
      slug: r[0], ticker: r[1], code: r[1], name: r[2], cat: 'Practice Cases', classKey: r[3],
      sector: r[3], market: 'Simulated case', currency: '—', risk: 3, expReturn: 0, vol: 0,
      summary: 'Simulated case archetype: ' + r[4] + '. Generate patient variants by age, sex, comorbidity, and severity in the catalog.',
      lead: 'Presentation: ' + r[4] + '. ' + r[6],
      how: 'Reason in order: ABCDE and observations, red-flag screen, focused examination, targeted tests, then management thresholds per local guidelines.',
      pros: [], keyRisks: splitList(r[5]), redFlags: splitList(r[5]),
      suitableFor: 'Clinical reasoning practice with simulated patients.',
      horizon: 'Simulation',
      flavorTags: [r[3]],
      specs: [['System', r[3]], ['Red flags', r[5]], ['Considerations', r[6]], ['Data policy', 'Simulated — not a real patient']],
      presentation: { complaint: r[4], considerations: r[6] },
      sources: []
    });
  });

  var CORE = DRUGS.concat(CONDITIONS, LABS, PRESENTATIONS);

  function cloneVariant(family, slug, name, patch, deltaSpecs) {
    var v = {};
    Object.keys(family).forEach(function (k) { v[k] = family[k]; });
    Object.keys(patch || {}).forEach(function (k) { v[k] = patch[k]; });
    v.slug = slug;
    v.name = name;
    v.core = false;
    v.generated = true;
    v.familySlug = family.slug;
    v.specs = family.specs || [];
    v.deltaSpecs = deltaSpecs || [];
    v.isModelVariant = true;
    return v;
  }

  var AGE_GROUPS = [
    { slug: 'child', label: 'Child (4 y)', age: 4, weightKg: 18, heightCm: 110 },
    { slug: 'school', label: 'School-age (10 y)', age: 10, weightKg: 32, heightCm: 140 },
    { slug: 'adolescent', label: 'Adolescent (16 y)', age: 16, weightKg: 58, heightCm: 168 },
    { slug: 'adult', label: 'Adult (35 y)', age: 35, weightKg: 72, heightCm: 172 },
    { slug: 'older', label: 'Older adult (68 y)', age: 68, weightKg: 70, heightCm: 165 },
    { slug: 'elderly', label: 'Elderly (82 y)', age: 82, weightKg: 62, heightCm: 160 }
  ];
  var COMORBIDITIES = [
    ['none', 'No comorbidity', 0.8], ['hypertension', 'Hypertension', 0.9], ['diabetes', 'Type 2 diabetes', 1.0],
    ['ckd', 'CKD stage 3', 1.6], ['asthma', 'Asthma', 0.8], ['heart-failure', 'Heart failure', 1.1],
    ['anticoagulant', 'On anticoagulant', 0.9], ['immunosuppressed', 'Immunosuppressed', 0.8],
    ['frailty', 'Frailty / falls risk', 1.0], ['recent-surgery', 'Recent surgery', 0.9]
  ];
  var SEVERITIES = [
    ['mild', 'Mild', 'Symptoms mild, observations normal'],
    ['moderate', 'Moderate', 'Ongoing symptoms — same-day assessment advised'],
    ['severe', 'Severe', 'Marked symptoms or abnormal observations — urgent assessment'],
    ['critical', 'Critical', 'Unstable presentation — emergency care now']
  ];
  var SEXES = [['female', 'Female'], ['male', 'Male']];

  function generateCatalog() {
    var out = CORE.slice();
    // Lab variants: age group x sex reference-range entries.
    LAB_ROWS.forEach(function (row, li) {
      var famEntry = LABS[li];
      LAB_AGE_GROUPS.forEach(function (ag) {
        SEXES.forEach(function (sx) {
          var range = labRangeFor(row, ag[0], sx[0]);
          out.push(cloneVariant(famEntry,
            row[0] + '-' + ag[0] + '-' + sx[0],
            row[2] + ' (model) — ' + ag[1] + ' · ' + sx[1],
            {
              summary: 'Reference-range variant for ' + row[2] + ' in ' + ag[1].toLowerCase() + ' (' + sx[1].toLowerCase() + '): ' + range + ' ' + row[3] + '. ' + row[5],
              labRange: range, ageGroup: ag[1], sex: sx[1]
            },
            [['Age group (model)', ag[1]], ['Sex (model)', sx[1]], ['Reference range', range + ' ' + row[3]]]
          ));
        });
      });
    });
    // Practice-case variants: presentation x age x sex x comorbidity x severity.
    PRESENTATIONS.forEach(function (pres) {
      var presInfo = pres.presentation || { complaint: '', considerations: '' };
      AGE_GROUPS.forEach(function (ag) {
        SEXES.forEach(function (sx) {
          COMORBIDITIES.forEach(function (co) {
            SEVERITIES.forEach(function (se) {
              var patient = {
                ageYears: ag.age, sex: sx[0], weightKg: ag.weightKg, heightCm: ag.heightCm,
                ageGroup: ag.label, comorbidity: co[1], severity: se[1], scrMgDl: co[2]
              };
              var vignette = 'Simulated case: a ' + ag.age + '-year-old ' + sx[1].toLowerCase() + ' (' + ag.weightKg + ' kg, ' + ag.heightCm + ' cm) presents with ' + presInfo.complaint + '. Background: ' + co[1].toLowerCase() + '. Severity markers: ' + se[2].toLowerCase() + '.';
              var learn = [
                'Exclude red flags first: ' + pres.redFlags.join('; ') + '.',
                'Severity is ' + se[1].toLowerCase() + ' — escalation threshold: ' + se[2].toLowerCase() + '.',
                co[0] === 'none' ? 'No comorbidity adjustments — still verify allergy and pregnancy status before any drug choice.' : 'Comorbidity (\u2018' + co[1] + '\u2019) changes drug safety margins — check renal dosing/interactions before prescribing anything.'
              ];
              out.push(cloneVariant(pres,
                pres.slug + '-' + ag.slug + '-' + sx[0] + '-' + co[0] + '-' + se[0],
                'Case (simulated) — ' + pres.name + ' · ' + ag.label + ' · ' + sx[1] + ' · ' + se[1],
                {
                  summary: vignette + ' Educational simulation only — not a real patient and not medical advice.',
                  lead: vignette,
                  how: pres.how,
                  patient: patient,
                  learningPoints: learn,
                  vignette: vignette
                },
                [['Patient', ag.label + ' · ' + sx[1]], ['Comorbidity (simulated)', co[1]], ['Severity (simulated)', se[1]], ['Scr (simulated)', co[2] + ' mg/dL']]
              ));
            });
          });
        });
      });
    });
    return out;
  }

  function catalogCount() {
    return CORE.length + LAB_ROWS.length * LAB_AGE_GROUPS.length * 2 + PRESENTATIONS.length * AGE_GROUPS.length * 2 * COMORBIDITIES.length * SEVERITIES.length;
  }
  function catalogCountsByCat() {
    var counts = {};
    CORE.forEach(function (c) { counts[c.cat] = (counts[c.cat] || 0) + 1; });
    counts['Lab Tests'] = (counts['Lab Tests'] || 0) + LAB_ROWS.length * LAB_AGE_GROUPS.length * 2;
    counts['Practice Cases'] = (counts['Practice Cases'] || 0) + PRESENTATIONS.length * AGE_GROUPS.length * 2 * COMORBIDITIES.length * SEVERITIES.length;
    return counts;
  }

  var _catalog = null;
  function catalog() {
    if (!_catalog) _catalog = generateCatalog();
    return _catalog;
  }

  var PRESETS = [
    { id: 'hypertension-polypharmacy', title: 'Hypertension Polypharmacy', desc: 'Older adult on three cardiovascular drugs — interaction and renal checks.', patient: { ageYears: 68, sex: 'male', weightKg: 70, heightCm: 165, scrMgDl: 1.1 }, drugs: ['amlodipine', 'losartan', 'atorvastatin'], conditions: ['hypertension', 'hyperlipidemia'] },
    { id: 'asthma-attack-sim', title: 'Asthma — Simulated Attack', desc: 'Young adult with reliever overuse pattern — controller review.', patient: { ageYears: 24, sex: 'female', weightKg: 58, heightCm: 162, scrMgDl: 0.7 }, drugs: ['salbutamol', 'fluticasone-inhaler'], conditions: ['asthma'] },
    { id: 'diabetes-nsaid-risk', title: 'Diabetes + NSAID Risk', desc: 'CKD + diabetes with new ibuprofen — renal/GI/bleed review.', patient: { ageYears: 71, sex: 'male', weightKg: 76, heightCm: 168, scrMgDl: 1.6 }, drugs: ['metformin', 'ibuprofen', 'losartan'], conditions: ['type-2-diabetes', 'osteoarthritis'] },
    { id: 'fever-child', title: 'Febrile Child — Dosing Math', desc: 'Weight-based paracetamol practice for a 20 kg child.', patient: { ageYears: 6, sex: 'female', weightKg: 20, heightCm: 115, scrMgDl: 0.4 }, drugs: ['paracetamol'], conditions: ['gastroenteritis'] }
  ];

  var LESSONS = [
    { id: 'abcde-vitals', title: 'ABCDE + Vital Signs First', minutes: 6, goal: 'Assess airway, breathing, circulation, disability, exposure before diagnoses.', body: 'Observations interpret the patient before any label does. SpO2, respiratory rate, BP/MAP, pulse, temperature, capillary refill, and AVPU/GCS frame every decision that follows.', tool: 'vitals' },
    { id: 'dose-math', title: 'Dose Math Without Fear', minutes: 6, goal: 'Compute mg/kg doses and daily caps reliably.', body: 'Dose = weight (kg) x mg/kg. Then multiply by doses per day and compare with the maximum daily cap. Paracetamol in children is the classic drill: 10-15 mg/kg per dose, with a daily ceiling.', tool: 'dosing' },
    { id: 'renal-dosing', title: 'Renal Dosing & CrCl', minutes: 6, goal: 'Estimate creatinine clearance and recognize dose-adjustment triggers.', body: 'Cockcroft-Gault still drives many drug labels. Low CrCl means accumulation: gabapentin, metformin, enoxaparin and many others need adjustment or avoidance — always per the specific drug label.', tool: 'renal' },
    { id: 'interactions', title: 'Interactions & Polypharmacy', minutes: 6, goal: 'Screen every drug list for bleeding, sedation, QT, serotonin, and renal stacks.', body: 'The dangerous pairs repeat: anticoagulant+NSAID, SSRI+NSAID, benzo+opioid, QT-drug stacks, hyperkalemia combos. Absence from an interaction list is never proof of safety.', tool: 'interactions' },
    { id: 'allergy-pregnancy', title: 'Allergy & Pregnancy Checks', minutes: 4, goal: 'Verify allergy and pregnancy status before naming any drug.', body: 'Penicillin anaphylaxis history, NSAID sensitivity in asthma, and pregnancy contraindications (ACEi/ARB, warfarin, methotrexate, statins) are day-one checks. When unsure, stop and ask a pharmacist.', tool: 'interactions' },
    { id: 'labs-basics', title: 'Reading Labs in Context', minutes: 6, goal: 'Interpret ranges with trends, units, and the patient in front of you.', body: 'Hemolysis fakes potassium, anemia skews HbA1c, inflammation raises ferritin. A result without a clinical question is noise; a trend with context is a decision.', tool: 'vitals' },
    { id: 'red-flags', title: 'Red Flags & Referral Thresholds', minutes: 5, goal: 'Know the findings that end watchful waiting.', body: 'Thunderclap headache, hot joint, saddle anesthesia, GI bleeding, hypoxia, suicidal intent — red flags convert \u201cwatch\u201d into \u201cact now\u201d. Document the screen even when negative.', tool: 'vitals' },
    { id: 'sbar', title: 'SBAR Handover & Documentation', minutes: 4, goal: 'Communicate Situation-Background-Assessment-Recommendation clearly.', body: 'Structured handover prevents the telephone-game losses that harm patients. Include allergy/pregnancy status, vitals trend, interventions given, and what you need from the receiver.', tool: 'studio' }
  ];

  var PROJECTS = [
    { id: 'hypertension-case', title: 'Hypertension Case Drill', preset: 'hypertension-polypharmacy', difficulty: 1, time: '20 min', desc: 'Load the case, compute CrCl, and screen the three-drug list for interactions.', steps: ['Load preset in Case Studio', 'Record CrCl/BMI/MAP', 'Check interaction alerts', 'Open each drug article and note monitoring'] },
    { id: 'asthma-review', title: 'Asthma Control Review', preset: 'asthma-attack-sim', difficulty: 1, time: '20 min', desc: 'Reliever overuse is a control problem, not a dosing problem — review inhaler logic.', steps: ['Load asthma preset', 'Open salbutamol + fluticasone articles', 'List red flags for exacerbation', 'Write an action-plan outline'] },
    { id: 'nsaid-risk-audit', title: 'NSAID Risk Audit', preset: 'diabetes-nsaid-risk', difficulty: 2, time: '25 min', desc: 'Audit ibuprofen in CKD+diabetes: renal, GI, bleeding, and BP angles.', steps: ['Load preset', 'Note CrCl band', 'List NSAID cautions from the article', 'Propose safer analgesia questions for prescriber'] },
    { id: 'child-dose-drill', title: 'Child Dose Drill', preset: 'fever-child', difficulty: 2, time: '15 min', desc: 'Paracetamol mg/kg math for a 20 kg child, with daily cap check.', steps: ['Load fever-child preset', 'Set paracetamol 15 mg/kg in Dosing tool', 'Check 4-dose daily total vs cap', 'Note allergy/weight verification steps'] },
    { id: 'case-variant-sprint', title: 'Case Variant Sprint', preset: 'hypertension-polypharmacy', difficulty: 3, time: '40 min', desc: 'Pick one presentation and compare mild vs critical simulated variants.', steps: ['Explore Practice Cases for one presentation', 'Open mild and critical variants', 'Diff red flags and learning points', 'Load the critical variant in Case Studio'] },
    { id: 'lab-interpretation', title: 'Lab Interpretation Set', preset: 'asthma-attack-sim', difficulty: 2, time: '25 min', desc: 'Work through creatinine, potassium, and HbA1c range variants by age/sex.', steps: ['Open creatinine lab article', 'Compare adult-f vs adult-m variants', 'Compute CrCl in Renal tool', 'Open HbA1c and note anemia caveats'] }
  ];

  var SCENARIOS = [];

  return {
    CATEGORIES: CATEGORIES,
    CATEGORY_META: CATEGORY_META,
    ASSUMPTIONS_NOTE: ASSUMPTIONS_NOTE,
    DOMAIN_NOTE: DOMAIN_NOTE,
    SAFETY_NOTE: SAFETY_NOTE,
    CORE: CORE,
    DRUGS: DRUGS,
    CONDITIONS: CONDITIONS,
    LABS: LABS,
    PRESENTATIONS: PRESENTATIONS,
    INTERACTIONS: INTERACTIONS,
    generateCatalog: generateCatalog,
    catalog: catalog,
    catalogCount: catalogCount,
    catalogCountsByCat: catalogCountsByCat,
    PRESETS: PRESETS,
    SCENARIOS: SCENARIOS,
    LESSONS: LESSONS,
    PROJECTS: PROJECTS
  };
});
