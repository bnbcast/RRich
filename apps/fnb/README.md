# Rasarick (FnB)

**Food & beverage encyclopedia & recipe studio** — ingredient/dish articles
(nutrition, allergens, substitutions, storage) fused with an interactive
Recipe Studio (drag ingredient cards, click-pin flavor pairing, live
nutrition/cost totals), in the same monorepo as Finance (RRich) and Medicine.

> Educational simulation. Nutrition/cost figures are typical approximations —
> verify allergens, cooking temperatures, and prices before cooking or selling.

- **Catalog**: 70 core articles (38 ingredient families, 16 dishes, 8 techniques,
  8 beverages) deterministically expanded into **53,830 entries** — ingredient
  variants (form × origin × grade × pack) and dish variants
  (protein × method × heat × sauce × portion), every entry addressable.
- **Recipe Studio**: palette, draggable canvas with pairing wires, grams
  inspector, live kcal/protein/cost-per-serving/salinity, cooking-temperature
  curve, cost-share donut, shopping-list CSV, share links, autosave.
- **Calculators**: recipe totals, baker's percentages, scaling, yield/salinity/
  marinade/temperature — pure `logic.js`, golden-tested.

## Quick start

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # catalog integrity + kitchen-math goldens
npm run build   # shells (core) + sitemap + bundle gate to dist/
```

See the repo-root README for the monorepo build (`npm run build` at root builds
all three apps into `dist/finance|fnb|medicine` with a hub at `/`).
