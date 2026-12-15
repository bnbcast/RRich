# Rasarick — Plan & Architecture

**FnB encyclopedia × Recipe Studio.** React + Vite SPA (static hosting), sibling
app in the RRich monorepo (`apps/fnb`), deployed under `/RRich/fnb/`.

## Goal

Help home cooks and small FnB businesses understand ingredients and cost a plate
before cooking — safely experiment with grams, pairings, nutrition, and cost in
Recipe Studio.

## Architecture (mirrors Schemarick/RRich)

| File | Role |
|---|---|
| `logic.js` | Pure UMD core (`FnBLogic`): recipe totals, baker's %, scaling, yield/salinity/marinade, temps, pairing, cooking curve. |
| `data.js` | Pure UMD core (`FnBData`): 70 core articles, parametric generators (~53,830 entries), recipes presets, lessons/projects. Lazy `catalog()` + arithmetic `catalogCount()`. |
| `src/App.jsx` | Shell: path router (+hash bridge), Home, virtualized Explore (lazy haystack), Article (nutrition fact box, portion mini-calc), Tools, Learn, About. |
| `src/Studio.jsx` | Recipe canvas: palette, draggable nodes, pairing pin links, grams inspector, totals, temp curve, cost donut, shopping-list export, autosave. |
| `src/instrument-art.js` | Seeded per-family food artwork (drumstick/leaf/jar/bottle/pouch/flame/cloche/cup). |
| `scripts/` | Core path shells + 404 SPA fallback, sitemap, bundle gate. |

## Data honesty

Nutrition = typical per-100g values (USDA-style approximations); dish nutrition
is computed from ingredient families per serving. Costs are illustrative IDR
retail approximations. Variants are labelled (model). Allergens/storage are
per-entry starting points — always check labels.
