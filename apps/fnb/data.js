/* FnBData — pure UMD core for Rasarick: ingredient families with parametric
   variants, dish bases with model variants, techniques, beverages, presets.
   Nutrition/cost values are typical per-100g (or per-serving for dishes)
   approximations for education — verify against USDA TKPI/labels. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.FnBData = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var CATEGORIES = ['Proteins', 'Produce', 'Pantry', 'Dairy & Eggs', 'Spices & Sauces', 'Techniques', 'Dishes & Menus', 'Beverages'];
  var CATEGORY_META = {
    'Proteins': { icon: 'drumstick', color: '#E85D04', blurb: 'Meats, fish, eggs-adjacent proteins and plant proteins.' },
    'Produce': { icon: 'leaf', color: '#2FBF71', blurb: 'Vegetables and fruits — freshness and season rule.' },
    'Pantry': { icon: 'jar', color: '#FFB020', blurb: 'Grains, oils, sugars and shelf-stable foundations.' },
    'Dairy & Eggs': { icon: 'bottle', color: '#64B5F6', blurb: 'Milk, cheese, butter, eggs and coconut milk.' },
    'Spices & Sauces': { icon: 'pouch', color: '#E6455A', blurb: 'Heat, aroma and umami — small doses, big effects.' },
    'Techniques': { icon: 'flame', color: '#FF7A1A', blurb: 'Methods that transform ingredients: sear, braise, ferment.' },
    'Dishes & Menus': { icon: 'cloche', color: '#B388FF', blurb: 'Complete recipes costed per serving, with model variants.' },
    'Beverages': { icon: 'cup', color: '#00C2A8', blurb: 'Drinks costed per 100 ml.' }
  };
  var ASSUMPTIONS_NOTE = 'Nutrition and cost figures are typical approximations for simulation — verify against USDA/TKPI data and supplier prices.';
  var DOMAIN_NOTE = ASSUMPTIONS_NOTE;

  function inst(o) {
    o.core = true;
    o.specs = o.specs || [];
    o.pros = o.pros || [];
    o.keyRisks = o.keyRisks || [];
    o.flavorTags = o.flavorTags || [];
    o.sources = o.sources || [];
    return o;
  }
  function nut(kcal, protein, fat, carbs, sodiumMg, costIDR, basis) {
    return { kcal: kcal, protein: protein, fat: fat, carbs: carbs, sodiumMg: sodiumMg, costIDR: costIDR, costBasis: basis || 'per 100g' };
  }

  var PROTEIN_FORMS = [['fresh', 'Fresh', 1, 1], ['chilled', 'Chilled', 1, 1.05], ['frozen', 'Frozen', 0.96, 0.9], ['marinated', 'Marinated', 1.04, 1.08], ['smoked', 'Smoked', 1.12, 1.25], ['ground', 'Ground', 1.02, 0.98], ['whole', 'Whole', 1, 1.02], ['fillet', 'Fillet', 1, 1.12]];
  var PRODUCE_FORMS = [['fresh', 'Fresh', 1, 1], ['frozen', 'Frozen', 0.95, 0.9], ['dried', 'Dried', 3.2, 4.5], ['canned', 'Canned', 0.85, 0.95], ['juiced', 'Juiced', 0.9, 1.2], ['chopped', 'Chopped', 1, 1.05], ['roasted', 'Roasted', 1.08, 1.1], ['pickled', 'Pickled', 0.92, 1.15]];
  var PANTRY_FORMS = [['dry', 'Dry', 1, 1], ['instant', 'Instant', 1.05, 1.18], ['ground', 'Ground', 1, 1.1], ['flaked', 'Flaked', 0.98, 1.05], ['puffed', 'Puffed', 1.1, 1.3], ['granular', 'Granular', 1, 0.95]];
  var DAIRY_FORMS = [['fresh', 'Fresh', 1, 1], ['pasteurized', 'Pasteurized', 1, 1.08], ['fermented', 'Fermented', 0.98, 1.15], ['powdered', 'Powdered', 4.8, 3.8], ['aged', 'Aged', 1.06, 1.3], ['processed', 'Processed', 1.03, 1.1]];
  var SPICE_FORMS = [['whole', 'Whole', 1, 0.95], ['ground', 'Ground', 1, 1.1], ['paste', 'Paste', 0.85, 1.15], ['sauce', 'Sauce', 0.7, 1.2], ['flakes', 'Flakes', 1.02, 1.08], ['extract', 'Extract', 1.2, 1.6]];
  var ORIGINS = [['local', 'Local', 1], ['imported', 'Imported', 1.6], ['organic', 'Organic', 1.8], ['premium', 'Premium', 1.4], ['standard', 'Standard', 0.9], ['budget', 'Budget', 0.75]];
  var GRADES = [['a', 'Grade A', 1.15], ['b', 'Grade B', 1], ['bulk', 'Bulk', 0.85], ['retail', 'Retail pack', 1.1]];
  var PACKS = [['500g', '500g', 1.05], ['1kg', '1kg', 1], ['2kg', '2kg', 0.95], ['bulk', 'Bulk sack', 0.88]];
  function defaultForms(cat) {
    if (cat === 'Proteins') return PROTEIN_FORMS;
    if (cat === 'Produce') return PRODUCE_FORMS;
    if (cat === 'Pantry') return PANTRY_FORMS;
    if (cat === 'Dairy & Eggs') return DAIRY_FORMS;
    return SPICE_FORMS;
  }

  function fam(slug, code, name, cat, classKey, flavor, intensity, nutrition, summary, extra) {
    var o = {
      slug: slug, ticker: code, code: code, name: name, cat: cat, classKey: classKey,
      sector: flavor, market: 'USDA-based approx.', currency: 'IDR',
      risk: intensity, expReturn: 0, vol: 0,
      summary: summary,
      lead: (extra.lead || (name + ' — a kitchen staple whose job in a dish is ' + flavor.toLowerCase() + '. Typical nutrition per 100 g is shown for simulation; verify against USDA/TKPI rows before relying on it.')),
      how: extra.how || ('What to check: freshness/season, storage temperature, and the substitution below. Quantity in a recipe is a flavor and nutrition decision at once — salt, fat, and water move with this ingredient.'),
      pros: extra.pros || [], keyRisks: extra.risks || [],
      suitableFor: extra.suitable || 'Most home and cafe cooking where its flavor role fits.',
      horizon: extra.storage || 'Store per its type; use quickly once opened.',
      nutrition: nutrition,
      allergen: extra.allergen || 'None of the major allergens in plain form (check cross-contact).',
      storage: extra.storage || 'Refrigerate perishables; pantry items cool/dry/dark.',
      substitute: extra.substitute || 'Closest flavor/texture alternative in the same category.',
      flavorTags: extra.tags || [],
      specs: (extra.specs || []).concat([
        ['Energy', nutrition.kcal + ' kcal / 100 g'], ['Protein', nutrition.protein + ' g / 100 g'],
        ['Fat', nutrition.fat + ' g / 100 g'], ['Carbs', nutrition.carbs + ' g / 100 g'],
        ['Sodium', nutrition.sodiumMg + ' mg / 100 g'], ['Cost basis', nutCostLabel(nutrition)],
        ['Allergen', extra.allergen || 'None major (plain)'], ['Storage', extra.storage || 'Cool/dry or refrigerated by type']
      ]),
      forms: extra.forms || null
    };
    return inst(o);
  }
  function nutCostLabel(n) { return 'Rp' + n.costIDR + ' ' + (n.costBasis || 'per 100g'); }

  var FAMILIES = [
    fam('chicken-breast', 'CHB', 'Chicken Breast', 'Proteins', 'protein', 'Mild savory', 1, nut(165, 31, 3.6, 0, 74, 6500), 'Lean, mild protein — the weeknight default. Dries out fast if overcooked.', { tags: ['savory', 'mild', 'umami'], risks: ['Overcooks dry above ~74C core', 'Salmonella risk if undercooked'], pros: ['High protein, low fat', 'Takes any marinade'] }),
    fam('chicken-thigh', 'CHT', 'Chicken Thigh', 'Proteins', 'protein', 'Rich savory', 2, nut(209, 26, 11, 0, 95, 4200), 'Juicier, more forgiving chicken — better for braises and grills.', { tags: ['savory', 'umami', 'rich'], pros: ['Forgiving to overcook', 'Deep chicken flavor'] }),
    fam('ground-beef', 'GBF', 'Ground Beef', 'Proteins', 'protein', 'Beefy umami', 2, nut(250, 26, 15, 0, 72, 12500), 'Burgers, meatballs, ragus — fat ratio drives juiciness.', { tags: ['umami', 'savory', 'rich'], risks: ['Fat % varies wildly by grind', 'Food safety: cook through'] }),
    fam('beef-steak', 'BST', 'Beef Steak Cuts', 'Proteins', 'protein', 'Beefy umami', 2, nut(271, 25, 18, 0, 68, 28000), 'Premium cuts for searing; marbling is flavor and price.', { tags: ['umami', 'rich', 'savory'] }),
    fam('pork-loin', 'PRK', 'Pork Loin', 'Proteins', 'protein', 'Mild sweet-savory', 1, nut(242, 27, 14, 0, 62, 6800), 'Lean, neutral pork for roasts, stir-fries and satay.', { tags: ['savory', 'sweet', 'mild'] }),
    fam('tofu', 'TOF', 'Tofu', 'Proteins', 'protein', 'Mild beany', 1, nut(76, 8, 4.8, 1.9, 14, 1500), 'Soybean curd that drinks marinades; texture is the point.', { tags: ['mild', 'savory', 'beany'], allergen: 'Soy', pros: ['Cheap protein', 'Absorbs sauces'] }),
    fam('tempeh', 'TMP', 'Tempeh', 'Proteins', 'protein', 'Nutty fermented', 2, nut(192, 19, 11, 9, 9, 1800), 'Fermented soybean cake — nutty, firm, deeply Indonesian.', { tags: ['nutty', 'umami', 'earthy'], allergen: 'Soy', pros: ['High protein + fiber', 'Holds texture when fried'] }),
    fam('salmon', 'SLM', 'Salmon', 'Proteins', 'protein', 'Rich oceanic', 2, nut(208, 20, 13, 0, 59, 22000), 'Oily fish with gentle flavor; premium cost, premium fats.', { tags: ['rich', 'oceanic', 'umami'] }),
    fam('shrimp', 'SHR', 'Shrimp', 'Proteins', 'protein', 'Sweet oceanic', 2, nut(99, 24, 1.2, 0.2, 111, 18000), 'Fast-cooking, sweet shellfish — carryover heat ruins it.', { allergen: 'Shellfish (crustacean)', tags: ['sweet', 'oceanic', 'umami'] }),
    fam('canned-tuna', 'TUN', 'Canned Tuna', 'Proteins', 'protein', 'Savory oceanic', 2, nut(132, 28, 1, 0, 360, 4500), 'Shelf-stable protein; sodium and mercury portions matter.', { tags: ['savory', 'oceanic'] }),
    fam('tomato', 'TOM', 'Tomato', 'Produce', 'produce', 'Acidic fresh', 2, nut(18, 0.9, 0.2, 3.9, 5, 2500), 'Acid + sweetness + glutamate — the sauce backbone.', { tags: ['acidic', 'fresh', 'sweet'] }),
    fam('potato', 'POT', 'Potato', 'Produce', 'produce', 'Earthy mild', 1, nut(77, 2, 0.1, 17, 6, 1800), 'Starch workhorse: fries, mash, curries, soups.', { tags: ['earthy', 'mild', 'starchy'] }),
    fam('onion', 'ONI', 'Onion', 'Produce', 'produce', 'Sweet-savory aromatics', 2, nut(40, 1.1, 0.1, 9.3, 4, 2800), 'The base note of most savory cooking once sweated.', { tags: ['sweet', 'savory', 'aromatic'] }),
    fam('garlic', 'GAR', 'Garlic', 'Produce', 'produce', 'Pungent aromatic', 3, nut(149, 6.4, 0.5, 33, 17, 9000), 'Small clove, huge aromatic return; burns bitter if rushed.', { tags: ['aromatic', 'pungent', 'savory'] }),
    fam('fresh-chili', 'CHI', 'Fresh Chili', 'Produce', 'produce', 'Hot fresh', 5, nut(40, 1.9, 0.4, 8.8, 9, 12000), 'Heat with fresh green flavor; seeds and ribs carry fire.', { tags: ['hot', 'fresh', 'vegetal'] }),
    fam('spinach', 'SPI', 'Spinach', 'Produce', 'produce', 'Green vegetal', 1, nut(23, 2.9, 0.4, 3.6, 79, 3500), 'Iron-green wilted in seconds; oxalate note raw.', { tags: ['vegetal', 'fresh', 'earthy'] }),
    fam('carrot', 'CAR', 'Carrot', 'Produce', 'produce', 'Sweet earthy', 1, nut(41, 0.9, 0.2, 9.6, 69, 3000), 'Sweetness and color; mellows with cooking.', { tags: ['sweet', 'earthy'] }),
    fam('mushroom', 'MSH', 'Mushroom', 'Produce', 'produce', 'Umami earthy', 2, nut(22, 3.1, 0.3, 3.3, 5, 8000), 'Umami bombs that must sear, not steam, for depth.', { tags: ['umami', 'earthy', 'savory'] }),
    fam('sweet-corn', 'CRN', 'Sweet Corn', 'Produce', 'produce', 'Sweet starchy', 1, nut(96, 3.4, 1.5, 21, 15, 2000), 'Summer sweetness; kernels for soups, grills, salads.', { tags: ['sweet', 'starchy'] }),
    fam('avocado', 'AVO', 'Avocado', 'Produce', 'produce', 'Creamy mild', 1, nut(160, 2, 15, 9, 7, 6000), 'Fatty creaminess without dairy; browns when cut.', { tags: ['creamy', 'mild', 'rich'] }),
    fam('lime', 'LIM', 'Lime', 'Produce', 'produce', 'Acidic bright', 3, nut(30, 0.7, 0.2, 11, 2, 4000), 'Acid lift — a squeeze corrects fatty, sweet, or flat dishes.', { tags: ['acidic', 'fresh', 'bright'] }),
    fam('white-rice', 'RIC', 'Rice (dry)', 'Pantry', 'pantry', 'Neutral starchy', 1, nut(360, 7, 0.6, 80, 5, 1400), 'Dry rice staple; variety and water ratio decide texture.', { forms: [['white', 'White', 1, 1], ['jasmine', 'Jasmine', 1, 1.15], ['basmati', 'Basmati', 1, 1.5], ['brown', 'Brown', 1.02, 1.2], ['red', 'Red', 1, 1.3], ['black', 'Black', 1.02, 1.6], ['sticky', 'Sticky (ketan)', 1.05, 1.2], ['parboiled', 'Parboiled', 1, 1.1]], tags: ['starchy', 'mild'] }),
    fam('wheat-flour', 'FLR', 'Wheat Flour', 'Pantry', 'pantry', 'Neutral starchy', 1, nut(364, 10, 1, 76, 2, 1200), 'Baking and thickening base; protein % chooses the job.', { allergen: 'Gluten (wheat)', tags: ['starchy', 'mild'] }),
    fam('sugar', 'SUG', 'Sugar', 'Pantry', 'pantry', 'Sweet pure', 1, nut(400, 0, 0, 100, 0, 1800), 'Sweetness and browning fuel; a flavor lever, not filler.', { tags: ['sweet'] }),
    fam('cooking-oil', 'OIL', 'Cooking Oil', 'Pantry', 'pantry', 'Neutral fat', 1, nut(884, 0, 100, 0, 0, 2200), 'Heat transfer medium; smoke point chooses the job.', { forms: [['palm', 'Palm', 1, 0.9], ['sunflower', 'Sunflower', 1, 1.05], ['canola', 'Canola', 1, 1.05], ['coconut', 'Coconut', 1, 1.25], ['olive', 'Olive', 1, 1.7], ['sesame', 'Sesame', 1, 1.8]], tags: ['rich'] }),
    fam('dry-noodles', 'NDL', 'Dry Noodles', 'Pantry', 'pantry', 'Wheaty mild', 1, nut(350, 12, 1.5, 73, 450, 2000), 'Shelf-stable noodles for soups and stir-fries.', { allergen: 'Gluten (wheat); egg in some types', tags: ['starchy', 'mild'] }),
    fam('egg', 'EGG', 'Egg', 'Dairy & Eggs', 'dairy', 'Rich mild', 1, nut(143, 13, 10, 1, 142, 2800), 'Binder, emulsifier, protein — the hardest-working ingredient.', { allergen: 'Egg', tags: ['rich', 'mild', 'savory'] }),
    fam('milk', 'MLK', 'Milk', 'Dairy & Eggs', 'dairy', 'Creamy mild', 1, nut(64, 3.3, 3.6, 4.8, 43, 1800), 'Liquid dairy base for sauces, doughs and beverages.', { allergen: 'Milk', tags: ['creamy', 'mild', 'sweet'] }),
    fam('cheddar-cheese', 'CHS', 'Cheddar Cheese', 'Dairy & Eggs', 'dairy', 'Salty creamy', 2, nut(402, 25, 33, 1.3, 621, 18000), 'Sharp, salty melt — burgers, sauces, gratins.', { allergen: 'Milk', tags: ['creamy', 'salty', 'umami'] }),
    fam('butter', 'BUT', 'Butter', 'Dairy & Eggs', 'dairy', 'Rich creamy', 1, nut(717, 0.9, 81, 0.1, 11, 20000), 'Flavor fat and pastry structure in one block.', { allergen: 'Milk', tags: ['creamy', 'rich'] }),
    fam('coconut-milk', 'COC', 'Coconut Milk', 'Dairy & Eggs', 'dairy', 'Creamy sweet', 1, nut(197, 3.3, 21, 6, 15, 1200), 'Rich coastal base for curries and sweets.', { tags: ['creamy', 'sweet', 'rich'] }),
    fam('soy-sauce', 'SOY', 'Soy Sauce', 'Spices & Sauces', 'spice', 'Salty umami', 3, nut(53, 8, 0, 5, 5493, 800), 'Salt + umami in liquid form; dose small, taste often.', { allergen: 'Soy; sometimes wheat', tags: ['salty', 'umami', 'savory'] }),
    fam('salt', 'SLT', 'Salt', 'Spices & Sauces', 'spice', 'Salty pure', 2, nut(0, 0, 0, 0, 38750, 150), 'Flavor architecture: seasons, preserves, balances.', { forms: [['fine', 'Fine', 1, 1], ['iodized', 'Iodized', 1, 1.05], ['sea', 'Sea salt', 1, 1.4], ['kosher', 'Kosher', 1, 1.3], ['flaky', 'Flaky finishing', 1, 1.8], ['bamboo', 'Bamboo salt', 1, 2.2]], tags: ['salty'] }),
    fam('black-pepper', 'PEP', 'Black Pepper', 'Spices & Sauces', 'spice', 'Warm pungent', 4, nut(255, 11, 3.3, 64, 20, 45000), 'Warm bite that wakes up sauces and grills.', { tags: ['hot', 'warm', 'pungent'] }),
    fam('turmeric', 'TUR', 'Turmeric', 'Spices & Sauces', 'spice', 'Earthy warm', 2, nut(354, 8, 10, 67, 38, 18000), 'Golden color and earthy warmth for curries.', { tags: ['earthy', 'warm'] }),
    fam('coriander-seed', 'COR', 'Coriander Seed', 'Spices & Sauces', 'spice', 'Citrusy warm', 2, nut(298, 12, 18, 55, 35, 16000), 'Lemon-pepper warmth, backbone of spice blends.', { tags: ['citrus', 'warm', 'aromatic'] }),
    fam('cumin', 'CUM', 'Cumin', 'Spices & Sauces', 'spice', 'Earthy nutty', 3, nut(375, 18, 22, 44, 168, 22000), 'Nutty earth heat for tacos, curries, dry rubs.', { tags: ['earthy', 'nutty', 'warm'] }),
    fam('shrimp-paste', 'BLC', 'Shrimp Paste (Belacan)', 'Spices & Sauces', 'spice', 'Funky umami', 5, nut(110, 15, 3, 8, 9000, 15000), 'Fermented funk that becomes depth in sambal.', { allergen: 'Shellfish (crustacean)', tags: ['umami', 'funky', 'salty'] })
  ];

  var TECHNIQUES = [
    ['searing', 'Searing', 'Surface browning via Maillard at high dry heat.', 'Pan/food surface 180-230C until deep brown crust forms.'],
    ['stir-fry', 'Stir-Fry', 'Fast high-heat tossing in thin oil film.', 'Pan 200C+, cuts small/uniform, 2-5 minutes total.'],
    ['braising', 'Braising', 'Low slow cooking in liquid until tender.', '90-100C simmer, 45 min-3 h depending on cut.'],
    ['fermentation', 'Fermentation', 'Microbes transform flavor/texture over time.', 'Controlled temp/time; acidity and aroma develop.'],
    ['emulsification', 'Emulsification', 'Stable blending of fat and water phases.', 'Egg yolk/lecithin or mustard bridges oil droplets.'],
    ['proofing', 'Proofing (Dough)', 'Yeast leavens dough before baking.', '26-28C until roughly doubled; gentle handling.'],
    ['sous-vide', 'Sous Vide', 'Vacuum-bagged precision water bath.', 'Exact temp (+-0.5C) for pasteurization/texture control.'],
    ['tempering', 'Tempering', 'Gradually equalizing temperatures to avoid splitting.', 'Whisk hot liquid into eggs/sauce in additions.']
  ].map(function (x) {
    return inst({
      slug: x[0], ticker: 'TECH', code: 'TECH', name: x[1], cat: 'Techniques', classKey: 'technique',
      sector: 'Method', market: 'Kitchen', currency: 'IDR', risk: 2, expReturn: 0, vol: 0,
      summary: x[2], lead: x[2] + ' ' + x[3],
      how: 'Control variables: heat, time, cut size, and moisture. Write the target (temp/time/texture) before starting; adjust one variable at a time between batches.',
      pros: ['Transforms texture/flavor predictably'], keyRisks: ['Over/undercooking without a thermometer', 'Moisture control errors'],
      suitableFor: 'Home and professional kitchens learning repeatable results.',
      nutrition: nut(0, 0, 0, 0, 0, 0, 'method'),
      allergen: 'Depends on ingredients used.', storage: 'Apply fresh; observe food-safety holding rules.',
      substitute: ' nearest alternative method in Techniques.',
      flavorTags: ['technique'],
      specs: [['Method note', x[3]], ['Control', 'Heat · time · cut size · moisture'], ['Tool', 'Thermometer strongly recommended']]
    });
  });

  var BEVERAGES = [
    ['iced-tea', 'Iced Tea', 45, 0.4, 70], ['coffee-milk', 'Coffee Milk Drink', 65, 1.8, 150],
    ['orange-juice', 'Orange Juice', 45, 0.7, 80], ['avocado-juice', 'Avocado Juice', 95, 1.6, 150],
    ['coconut-water', 'Coconut Water', 19, 0.2, 40], ['chocolate-milk', 'Chocolate Milk', 80, 2.8, 140],
    ['ginger-tea', 'Ginger Tea', 30, 0.3, 60], ['lime-soda', 'Lime Soda', 42, 0.1, 65]
  ].map(function (b) {
    return inst({
      slug: b[0], ticker: 'BEV', code: 'BEV', name: b[1], cat: 'Beverages', classKey: 'beverage',
      sector: 'Drink', market: 'Cafe/home', currency: 'IDR', risk: 1, expReturn: 0, vol: 0,
      summary: 'Ready beverage profile per 100 ml. Sugar and milk choices move cost and kcal most.',
      lead: b[1] + ' is costed per 100 ml. Ice dilution, sugar level, and milk ratio are the levers in a cafe spec.',
      how: 'Write the spec as ratios: base : water/ice : sweetener : milk. Taste for dilution after chilling, not before.',
      pros: ['Fast to spec and cost'], keyRisks: ['Sugar creep in recipes', 'Ice dilution changes strength'],
      suitableFor: 'Cafe menus and home batching.',
      nutrition: nut(b[2], b[3], 1.5, 10, 20, b[4], 'per 100ml'),
      allergen: 'Check milk/soy variants.', storage: 'Chill; observe opened/multi-day limits.',
      substitute: 'Adjust sugar/milk ratios to target profile.',
      flavorTags: ['sweet', 'beverage'],
      specs: [['Serving basis', 'per 100 ml'], ['Key lever', 'Sugar + dilution'], ['Cost basis', 'Rp' + b[4] + ' / 100 ml (illustrative)']]
    });
  });

  var _famMap = null;
  function famBySlug(slug) {
    if (!_famMap) { _famMap = {}; FAMILIES.forEach(function (f) { _famMap[f.slug] = f; }); }
    return _famMap[slug] || null;
  }
  function recipeTotalsFor(items, servings) {
    var t = { kcal: 0, protein: 0, fat: 0, carbs: 0, sodiumMg: 0, costIDR: 0, grams: 0 };
    items.forEach(function (it) {
      var f = famBySlug(it.ing);
      if (!f) return;
      var n = f.nutrition, k = it.grams / 100;
      t.kcal += n.kcal * k; t.protein += n.protein * k; t.fat += n.fat * k;
      t.carbs += n.carbs * k; t.sodiumMg += n.sodiumMg * k; t.costIDR += n.costIDR * k; t.grams += it.grams;
    });
    var s = servings || 1;
    return nut(Math.round(t.kcal / s), Math.round(t.protein / s * 10) / 10, Math.round(t.fat / s * 10) / 10, Math.round(t.carbs / s * 10) / 10, Math.round(t.sodiumMg / s), Math.round(t.costIDR / s), 'per serving');
  }

  var DISHES = [
    ['nasi-goreng', 'Nasi Goreng', 'Fried rice: rice, egg, shallot/onion, garlic, chili, oil.', [['white-rice', 300], ['egg', 100], ['onion', 40], ['garlic', 15], ['fresh-chili', 15], ['cooking-oil', 20]], 2, 'Fried', 10],
    ['rendang', 'Rendang (Beef Coconut Curry)', 'Slow beef braise in coconut milk and spices until dry and dark.', [['beef-steak', 400], ['coconut-milk', 400], ['fresh-chili', 40], ['garlic', 30], ['onion', 80], ['turmeric', 10]], 4, 'Stewed', 150],
    ['carbonara', 'Carbonara-Style Pasta', 'Egg-and-cheese emulsion pasta with pepper.', [['dry-noodles', 240], ['egg', 200], ['cheddar-cheese', 80], ['milk', 200], ['black-pepper', 5]], 2, 'Fried', 12],
    ['smash-burger', 'Smash Burger (No Bun Costed)', 'Lacy-edged beef patty with cheese and tomato. Bun not costed.', [['ground-beef', 300], ['cheddar-cheese', 40], ['tomato', 60], ['onion', 40]], 2, 'Fried', 8],
    ['chicken-curry', 'Chicken Curry', 'Coconut curry with potato and warming spices.', [['chicken-thigh', 500], ['coconut-milk', 400], ['potato', 300], ['onion', 80], ['turmeric', 10], ['fresh-chili', 20]], 4, 'Stewed', 45],
    ['noodle-tomato', 'Tomato Noodles', 'Noodles in garlicky tomato sauce with cheese.', [['dry-noodles', 240], ['tomato', 400], ['garlic', 20], ['cheddar-cheese', 40], ['cooking-oil', 15]], 2, 'Fried', 15],
    ['omelette', 'Cheese Omelette', 'Soft egg omelette with tomato and cheese.', [['egg', 300], ['milk', 60], ['cheddar-cheese', 40], ['tomato', 60]], 2, 'Fried', 8],
    ['cap-cay', 'Cap Cay Stir-Fry', 'Vegetable stir-fry with tofu and garlic.', [['tofu', 300], ['carrot', 160], ['spinach', 160], ['garlic', 20], ['fresh-chili', 10], ['cooking-oil', 30]], 2, 'Fried', 10],
    ['chicken-soup', 'Chicken Rice Soup', 'Clear turmeric chicken soup served over rice.', [['chicken-breast', 300], ['white-rice', 200], ['garlic', 20], ['turmeric', 6], ['lime', 20]], 2, 'Soup', 35],
    ['sambal-shrimp', 'Sambal Shrimp', 'Shrimp glazed in chili-tomato sambal with belacan.', [['shrimp', 400], ['fresh-chili', 80], ['tomato', 160], ['shrimp-paste', 20], ['onion', 60], ['sugar', 15]], 2, 'Fried', 12],
    ['beef-stew', 'Beef Potato Stew', 'Home-style beef and root vegetable stew.', [['ground-beef', 400], ['potato', 400], ['carrot', 160], ['onion', 100], ['tomato', 200]], 4, 'Stewed', 90],
    ['soy-salmon', 'Soy-Glazed Salmon', 'Sweet-salty soy glaze salmon with lime.', [['salmon', 400], ['soy-sauce', 60], ['sugar', 20], ['lime', 20]], 2, 'Fried', 12],
    ['avocado-salad', 'Avocado Tomato Salad', 'No-cook avocado, tomato, lime and onion salad.', [['avocado', 360], ['tomato', 160], ['lime', 20], ['onion', 40]], 2, 'Steamed', 5],
    ['mashed-potato', 'Mashed Potato', 'Buttery mashed potato with warm milk.', [['potato', 800], ['milk', 160], ['butter', 80]], 4, 'Stewed', 25],
    ['spicy-noodle-soup', 'Spicy Noodle Soup', 'Chili-garlic broth noodles with egg and greens.', [['dry-noodles', 240], ['fresh-chili', 50], ['egg', 100], ['spinach', 120], ['garlic', 20]], 2, 'Soup', 15],
    ['tempeh-balado', 'Tempeh Balado', 'Fried tempeh in sweet-hot chili-tomato glaze.', [['tempeh', 500], ['fresh-chili', 60], ['tomato', 200], ['onion', 80], ['sugar', 20], ['cooking-oil', 30]], 2, 'Fried', 18]
  ].map(function (d) {
    var items = d[3].map(function (r) { return { ing: r[0], grams: r[1] }; });
    return {
      slug: d[0], code: 'DSH', name: d[1], summary: d[2], items: items, servings: d[4], method: d[5], timeMin: d[6],
      nutrition: recipeTotalsFor(items, d[4])
    };
  });

  var CORE = FAMILIES.concat(TECHNIQUES, BEVERAGES).concat(DISHES.map(function (d) {
    return inst({
      slug: d.slug, ticker: d.code, code: d.code, name: d.name, cat: 'Dishes & Menus', classKey: 'prepared',
      sector: d.method, market: 'Kitchen', currency: 'IDR', risk: 2, expReturn: 0, vol: 0,
      summary: d.summary,
      lead: d.name + ' is a complete recipe costed per serving from ingredient families. Variants swap the protein, method, heat, sauce, and portion — the base recipe below is the reference spec.',
      how: 'Method: ' + d.method + ' · about ' + d.timeMin + ' min · serves ' + d.servings + '. Scale grams proportionally; re-taste salt/acid at the end, not the start.',
      pros: ['Costed per serving', 'Variant grid for menu engineering'], keyRisks: ['Bun/bread components may not be costed where noted', 'Home stove variance changes timing'],
      suitableFor: 'Home cooks and cafe menu costing.',
      nutrition: d.nutrition, allergen: 'See ingredient articles (soy, egg, milk, shellfish, gluten as applicable).',
      storage: 'Refrigerate leftovers; reheat to steaming.', substitute: 'Swap protein via dish variants below.',
      flavorTags: ['prepared'], recipeItems: d.items, servings: d.servings, method: d.method, timeMin: d.timeMin,
      specs: [['Servings (base)', String(d.servings)], ['Method', d.method], ['Time', d.timeMin + ' min'], ['Cost basis', 'per serving (illustrative)']].concat(d.items.map(function (it) {
        var f = famBySlug(it.ing);
        return [f ? f.name : it.ing, it.grams + ' g'];
      }))
    });
  }));

  function cloneVariant(family, slug, name, patch, deltaSpecs) {
    var v = {};
    Object.keys(family).forEach(function (k) { v[k] = family[k]; });
    Object.keys(patch || {}).forEach(function (k) { v[k] = patch[k]; });
    v.slug = slug;
    v.name = name;
    v.core = false;
    v.generated = true;
    v.familySlug = family.slug;
    v.specs = family.specs || []; // shared by reference (never mutate); delta rows separate
    v.deltaSpecs = deltaSpecs || [];
    v.isModelVariant = true;
    return v;
  }

  var DISH_PROTEINS = [['chicken-breast', 'Chicken'], ['ground-beef', 'Beef'], ['pork-loin', 'Pork'], ['tofu', 'Tofu'], ['tempeh', 'Tempeh'], ['shrimp', 'Shrimp']];
  var DISH_METHODS = [['grilled', 'Grilled', 190, 1.0, 1.05], ['fried', 'Fried', 175, 0.7, 1.1], ['steamed', 'Steamed', 100, 1.2, 0.9], ['stewed', 'Stewed', 95, 1.8, 1.0], ['roasted', 'Roasted', 200, 1.4, 1.08], ['soup', 'Soup', 100, 1.5, 0.95]];
  var DISH_HEATS = [['mild', 'Mild', 1], ['medium', 'Medium', 2], ['hot', 'Hot', 4], ['extra-hot', 'Extra Hot', 5]];
  var DISH_SAUCES = [['house', 'House Sauce', 40, 1500], ['coconut', 'Coconut Sauce', 120, 3000], ['tomato', 'Tomato Sauce', 25, 1200], ['black-pepper', 'Black Pepper Sauce', 15, 1000]];
  var DISH_PORTIONS = [['regular', 'Regular', 1], ['large', 'Large', 1.4], ['sharing', 'Sharing', 2.2]];
  var PROTEIN_SLUGS = {};
  FAMILIES.forEach(function (f) { if (f.cat === 'Proteins') PROTEIN_SLUGS[f.slug] = true; });

  function generateCatalog() {
    var out = CORE.slice();
    // Ingredient variants: form x origin x grade x pack.
    FAMILIES.forEach(function (famEntry) {
      var forms = famEntry.forms || defaultForms(famEntry.cat);
      forms.forEach(function (fo) {
        ORIGINS.forEach(function (og) {
          GRADES.forEach(function (gr) {
            PACKS.forEach(function (pk) {
              var kf = fo[2] || 1, cf = (fo[3] || 1) * og[2] * gr[2] * pk[2];
              var bn = famEntry.nutrition;
              var nutrition = {
                kcal: Math.round(bn.kcal * kf), protein: Math.round(bn.protein * kf * 10) / 10,
                fat: Math.round(bn.fat * kf * 10) / 10, carbs: Math.round(bn.carbs * kf * 10) / 10,
                sodiumMg: Math.round(bn.sodiumMg * kf), costIDR: Math.round(bn.costIDR * cf), costBasis: bn.costBasis
              };
              out.push(cloneVariant(famEntry,
                famEntry.slug + '-' + fo[0] + '-' + og[0] + '-' + gr[0] + '-' + pk[0],
                famEntry.name + ' (model) — ' + fo[1] + ' · ' + og[1] + ' · ' + gr[1],
                {
                  nutrition: nutrition,
                  summary: 'Model variant of ' + famEntry.name + ': ' + fo[1].toLowerCase() + ', ' + og[1].toLowerCase() + ' origin, ' + gr[1].toLowerCase() + ', ' + pk[1] + ' pack. Nutrition/cost adjusted from the family base — a costing model, not a shelf audit.'
                },
                [['Form (model)', fo[1]], ['Origin (model)', og[1]], ['Grade (model)', gr[1]], ['Pack (model)', pk[1]]]
              ));
            });
          });
        });
      });
    });
    // Dish variants: protein x method x heat x sauce x portion.
    DISHES.forEach(function (dish) {
      var firstProtein = null;
      dish.items.forEach(function (it) { if (!firstProtein && PROTEIN_SLUGS[it.ing]) firstProtein = it.ing; });
      DISH_PROTEINS.forEach(function (pr) {
        DISH_METHODS.forEach(function (me) {
          DISH_HEATS.forEach(function (ht) {
            DISH_SAUCES.forEach(function (sa) {
              DISH_PORTIONS.forEach(function (po) {
                var items = dish.items.map(function (it) {
                  var ing = it.ing === firstProtein ? pr[0] : it.ing;
                  return { ing: ing, grams: Math.round(it.grams * po[2]) };
                });
                var nut = recipeTotalsFor(items, dish.servings);
                nut.kcal += sa[2]; nut.costIDR = Math.round(nut.costIDR * me[4] + sa[3]);
                var slug = dish.slug + '-' + pr[0] + '-' + me[0] + '-' + ht[0] + '-' + sa[0] + '-' + po[0];
                out.push(cloneVariant(
                  CORE.filter(function (c) { return c.slug === dish.slug; })[0] || CORE[0],
                  slug,
                  dish.name + ' (model) — ' + pr[1] + ', ' + me[1].toLowerCase() + ', ' + ht[1].toLowerCase(),
                  {
                    nutrition: nut,
                    sector: me[1],
                    risk: Math.max(1, Math.min(5, ht[2])),
                    summary: 'Model menu variant of ' + dish.name + ': ' + pr[1].toLowerCase() + ', ' + me[1].toLowerCase() + ' (' + me[2] + 'C), ' + ht[1].toLowerCase() + ' heat, ' + sa[1].toLowerCase() + ', ' + po[1].toLowerCase() + ' portion. Costed per serving from ingredient families — a menu-engineering model, not a live menu.',
                    recipeItems: items, method: me[1], timeMin: Math.round(dish.timeMin * me[3])
                  },
                  [['Protein (model)', pr[1]], ['Method (model)', me[1] + ' · ' + me[2] + 'C'], ['Heat (model)', ht[1]], ['Sauce (model)', sa[1]], ['Portion (model)', po[1]]]
                ));
              });
            });
          });
        });
      });
    });
    return out;
  }

  function catalogCount() {
    var n = CORE.length;
    FAMILIES.forEach(function (f) {
      var forms = (f.forms || defaultForms(f.cat)).length;
      n += forms * ORIGINS.length * GRADES.length * PACKS.length;
    });
    n += DISHES.length * DISH_PROTEINS.length * DISH_METHODS.length * DISH_HEATS.length * DISH_SAUCES.length * DISH_PORTIONS.length;
    return n;
  }

  function catalogCountsByCat() {
    var counts = {};
    CORE.forEach(function (c) { counts[c.cat] = (counts[c.cat] || 0) + 1; });
    FAMILIES.forEach(function (f) {
      var forms = (f.forms || defaultForms(f.cat)).length;
      counts[f.cat] = (counts[f.cat] || 0) + forms * ORIGINS.length * GRADES.length * PACKS.length;
    });
    counts['Dishes & Menus'] = (counts['Dishes & Menus'] || 0) + DISHES.length * DISH_PROTEINS.length * DISH_METHODS.length * DISH_HEATS.length * DISH_SAUCES.length * DISH_PORTIONS.length;
    return counts;
  }

  var _catalog = null;
  function catalog() {
    if (!_catalog) _catalog = generateCatalog();
    return _catalog;
  }

  var PRESETS = [
    { id: 'nasi-goreng-kitchen', title: 'Nasi Goreng', desc: 'Fried rice with egg, onion, garlic and chili.', servings: 2, holdings: [{ slug: 'white-rice', grams: 300 }, { slug: 'egg', grams: 100 }, { slug: 'onion', grams: 40 }, { slug: 'garlic', grams: 15 }, { slug: 'fresh-chili', grams: 15 }, { slug: 'cooking-oil', grams: 20 }] },
    { id: 'carbonara-kitchen', title: 'Carbonara-Style Pasta', desc: 'Egg-cheese emulsion noodles.', servings: 2, holdings: [{ slug: 'dry-noodles', grams: 240 }, { slug: 'egg', grams: 200 }, { slug: 'cheddar-cheese', grams: 80 }, { slug: 'milk', grams: 200 }] },
    { id: 'rendang-kitchen', title: 'Rendang-Style Beef', desc: 'Beef braised in coconut milk and spices.', servings: 4, holdings: [{ slug: 'beef-steak', grams: 400 }, { slug: 'coconut-milk', grams: 400 }, { slug: 'fresh-chili', grams: 40 }, { slug: 'garlic', grams: 30 }, { slug: 'onion', grams: 80 }, { slug: 'turmeric', grams: 10 }] },
    { id: 'burger-kitchen', title: 'Smash Burger (No Bun)', desc: 'Beef, cheese, tomato, onion — bun not costed.', servings: 2, holdings: [{ slug: 'ground-beef', grams: 300 }, { slug: 'cheddar-cheese', grams: 40 }, { slug: 'tomato', grams: 60 }, { slug: 'onion', grams: 40 }] },
    { id: 'curry-kitchen', title: 'Chicken Curry', desc: 'Coconut chicken curry with potato.', servings: 4, holdings: [{ slug: 'chicken-thigh', grams: 500 }, { slug: 'coconut-milk', grams: 400 }, { slug: 'potato', grams: 300 }, { slug: 'onion', grams: 80 }, { slug: 'turmeric', grams: 10 }, { slug: 'fresh-chili', grams: 20 }] },
    { id: 'salmon-kitchen', title: 'Soy-Glazed Salmon', desc: 'Sweet-salty soy salmon with lime.', servings: 2, holdings: [{ slug: 'salmon', grams: 400 }, { slug: 'soy-sauce', grams: 60 }, { slug: 'sugar', grams: 20 }, { slug: 'lime', grams: 20 }] }
  ];

  var LESSONS = [
    { id: 'knife-heat', title: 'Knife, Heat, and Timing', minutes: 5, goal: 'Control cut size and pan heat so ingredients finish together.', body: 'Uniform cuts cook evenly; a screaming-hot pan sears while a crowded pan steams. Dry surfaces brown, wet surfaces wait. Salt early for proteins, taste-adjust acid and salt at the end.', tool: 'totals' },
    { id: 'flavor-balance', title: 'Salt, Acid, Sweet, Fat, Heat', minutes: 5, goal: 'Balance a dish with the five levers instead of adding more of everything.', body: 'Salt wakes flavor, acid brightens, sugar rounds sharp edges, fat carries aroma, and heat arrives last and loudest. Most \u201cbland\u201d dishes are missing acid or salt — not ingredients.', tool: 'totals' },
    { id: 'bakers-math', title: 'Baker\u2019s Percentages', minutes: 6, goal: 'Express every dough ingredient as a % of flour weight.', body: 'Flour is always 100%. Water at 65% means 650 g per 1 kg flour. Starter counts partly as flour and water. Percentages scale any batch size without changing the dough.', tool: 'baking' },
    { id: 'scaling', title: 'Scaling Recipes Safely', minutes: 4, goal: 'Scale amounts linearly, seasoning conservatively.', body: 'Multiply quantities by target/base servings. Spices and salt scale slightly less than linearly in small batches — scale, taste, adjust. Cooking time barely changes with batch size; evaporation does.', tool: 'scaling' },
    { id: 'food-safety', title: 'Food Safety & Storage', minutes: 5, goal: 'Hold, cool, and reheat safely; respect perishables.', body: 'Keep cold food cold and hot food hot. Cool leftovers quickly in shallow containers, refrigerate within two hours, and reheat until steaming. When in doubt, throw it out — no recipe is worth it.', tool: 'totals' },
    { id: 'costing', title: 'Costing a Plate (Food Cost)', minutes: 6, goal: 'Compute cost per serving from per-100g ingredient costs.', body: 'Cost per serving = sum of grams/100 x cost per 100 g, divided by servings. Cafes target food cost roughly 25-35% of menu price — the model dishes in this app are practice for exactly that math.', tool: 'totals' },
    { id: 'umami-pairing', title: 'Umami & Pairing Logic', minutes: 4, goal: 'Pair ingredients by shared flavor compounds.', body: 'Ingredients that share aroma compounds tend to work together. Tomato+garlic+oil, chili+lime+shrimp paste, cheese+egg+pepper are compound-sharing classics. The Studio pairing score counts shared flavor tags as a starting hypothesis — taste decides.', tool: 'studio' },
    { id: 'menu-engineering', title: 'Menu Engineering with Variants', minutes: 6, goal: 'Use dish variants to test protein/method/portion economics.', body: 'A model variant grid shows how swapping protein or portion moves cost and kcal per serving. Design menus around dishes whose variants stay profitable across ingredient price swings, not just today\u2019s prices.', tool: 'studio' }
  ];

  var PROJECTS = [
    { id: 'nasi-goreng-lab', title: 'Nasi Goreng Lab', preset: 'nasi-goreng-kitchen', difficulty: 1, time: '20 min', desc: 'Load the preset, then double the chili and watch sodium/cost move.', steps: ['Load Nasi Goreng in Recipe Studio', 'Add 30 g extra chili', 'Compare per-serving cost before/after', 'Export the shopping list CSV'] },
    { id: 'baking-101', title: 'Baking 101', preset: 'carbonara-kitchen', difficulty: 1, time: '15 min', desc: 'Use the Baker\u2019s calculator: 500 g flour at 65% hydration.', steps: ['Open Baker\u2019s % tool', 'Set flour 500 g, hydration 65%', 'Add 100 g starter and observe', 'Scale to 2 kg flour'] },
    { id: 'rendang-project', title: 'Rendang Project', preset: 'rendang-kitchen', difficulty: 3, time: '2.5 h', desc: 'Cost a slow braise properly: coconut milk dominates cost and kcal.', steps: ['Load Rendang preset', 'Find its per-serving cost', 'Swap beef for chicken in dish variants', 'Compare cost and protein'] },
    { id: 'burger-costing', title: 'Burger Costing', preset: 'burger-kitchen', difficulty: 2, time: '20 min', desc: 'Price a smash burger (bun excluded) and test a large portion.', steps: ['Load Burger preset', 'Record cost per serving', 'Open the base dish variant grid', 'Pick the cheapest large variant'] },
    { id: 'curry-family', title: 'Family Curry Scaling', preset: 'curry-kitchen', difficulty: 2, time: '25 min', desc: 'Scale 4 servings to 12 with the Scaling tool, then sanity-check salt.', steps: ['Use Scaling tool (4 -> 12 servings)', 'Apply factors to preset grams', 'Check salinity in Recipe Studio', 'Adjust chili to taste notes'] },
    { id: 'salmon-spec', title: 'Salmon Spec Sheet', preset: 'salmon-kitchen', difficulty: 1, time: '15 min', desc: 'Write a one-page spec: grams, cost, allergens for soy-glazed salmon.', steps: ['Load Salmon preset', 'Open each ingredient article', 'Note allergens (fish, soy)', 'Export shopping list'] }
  ];

  var SCENARIOS = [];

  return {
    CATEGORIES: CATEGORIES,
    CATEGORY_META: CATEGORY_META,
    ASSUMPTIONS_NOTE: ASSUMPTIONS_NOTE,
    DOMAIN_NOTE: DOMAIN_NOTE,
    CORE: CORE,
    FAMILIES: FAMILIES,
    DISHES: DISHES,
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
