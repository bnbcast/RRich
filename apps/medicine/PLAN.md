# Medimarick — Plan & Architecture

**Medical encyclopedia × simulated Case Studio (education only).** React + Vite
SPA in the RRich monorepo (`apps/medicine`), deployed under `/RRich/medicine/`.

## Goal

Help students rehearse clinical reasoning safely: study drugs/conditions/labs,
then practice on simulated cases with dose math, renal checks, and interaction
screening — never on real patients.

## Architecture (mirrors Schemarick/RRich)

| File | Role |
|---|---|
| `logic.js` | Pure UMD core (`MedLogic`): BMI/BSA/CrCl/eGFR2021/MAP/anion-gap, mg/kg & cap checks, renal bands, drip rates, interaction checker. |
| `data.js` | Pure UMD core (`MedData`): curated drugs/conditions/labs/presentations, lab age/sex variants, 11,520 simulated cases, 18 curated interaction pairs, case presets, lessons/projects. |
| `src/App.jsx` | Shell: path router (+hash bridge), Home, virtualized Explore, Article (red flags, interactions, lab ranges, case vignettes, dose mini-calc), Tools, Learn, About. |
| `src/Studio.jsx` | Case Studio: simulated patient panel, canvas nodes, interaction auto-wires, inspector, alerts, summary export, autosave. |
| `src/instrument-art.js` | Seeded system artwork (capsule/heart/lungs/germ/brain/tube/clipboard). |
| `scripts/` | Core path shells + 404 SPA fallback, sitemap, bundle gate. |

## Safety boundaries (hard rules)

- No generated dose variants; drug entries are curated reals with formulary-verification notes.
- Cases are generated simulations, labelled as such everywhere; no prescribing fields.
- Interaction list is a short teaching set — UI states absence is not safety.
- Every surface carries the education-only disclaimer; footer + About carry the long form.
