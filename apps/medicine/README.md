# Medimarick (Medicine)

**Medical encyclopedia & clinical case studio — EDUCATION ONLY.**
Drug/condition/lab articles (cautions, red flags, dose notes, interactions)
fused with a simulated Case Studio (patient sliders, interaction/renal/allergy
checks). Sibling app in the RRich monorepo (`apps/medicine`).

> Not medical advice, diagnosis, or prescribing guidance. Verify everything in
> current local formularies/guidelines. Simulated cases are not real patients.

- **Catalog**: 127 core articles (54 curated drugs, 24 conditions, 25 labs,
  24 presentation archetypes) expanded into **11,947 entries** — lab
  age/sex reference variants and **11,520 simulated practice cases**
  (presentation × age × sex × comorbidity × severity). No invented dose
  permutations: drug entries are curated reals only.
- **Case Studio**: simulated patient (age/weight/height/sex/Scr/BP), drug &
  condition canvas nodes, curated interaction auto-wires, renal-band and
  allergy-text alerts, BMI/BSA/CrCl/eGFR/MAP tiles, paracetamol mg/kg check,
  case-summary export, share links, autosave.
- **Calculators**: BMI/BSA/MAP/anion-gap, CrCl/eGFR/renal bands,
  mg/kg + daily-cap + drip rates, interaction checker — pure `logic.js`, golden-tested.

## Quick start

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # catalog integrity + clinical-math goldens
npm run build   # shells (core) + sitemap + bundle gate to dist/
```

See the repo-root README for the monorepo build.
