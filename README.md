# RRich Monorepo — Finance · FnB · Medicine

Three Schemarick-style encyclopedias with interactive studios, in **one repo/folder**,
deployed to one GitHub Pages site:

| App | Folder | Studio | Catalog |
|---|---|---|---|
| **RRich** (Finance) | `apps/finance` | Portfolio Studio (canvas, correlation wires, Monte Carlo, stress) | 42,808 entries |
| **Rasarick** (FnB) | `apps/fnb` | Recipe Studio (drag cards, flavor pairing, costing) | 53,830 entries |
| **Medimarick** (Medicine) | `apps/medicine` | Case Studio (simulated patients, interaction/renal checks) | 11,947 entries |

**Total: 108,585 catalog entries** (measured by `npm test` at root) across
**100k+ pages** (SPA routes; core articles get prerendered shells, variants hydrate via 404 fallback).

Live: https://bnbcast.github.io/RRich/ (hub → `/finance/`, `/fnb/`, `/medicine/`)

> Education only in all three apps — not financial, dietary, or medical advice.
> Verify in official sources before real-world decisions.

## Layout

```
apps/finance/     RRich finance encyclopedia + Portfolio Studio
apps/fnb/         Rasarick FnB encyclopedia + Recipe Studio
apps/medicine/    Medimarick medical encyclopedia + Case Studio (simulated)
scripts/          build-all.mjs · test-all.mjs · serve.mjs
hub.html          root landing page (counts injected at build)
.github/workflows/deploy.yml   CI: install+test all apps, build-all, Pages deploy
```

Each app is self-contained (own `package.json`, `logic.js` pure core, `data.js`
catalog generator, `src/App.jsx`, `src/Studio.jsx`, scripts for shells/sitemap/bundle gate).

## Quick start

```bash
# per-app dev (any one of them)
cd apps/finance   # or fnb / medicine
npm install
npm run dev

# whole monorepo
npm test          # all three smoke suites + measured 100k total (installs required per app first)
npm run build     # builds all apps into dist/<app>/ + hub at dist/index.html
npm run serve     # serve dist/ locally at http://127.0.0.1:4173/
```

Requires Node 18+. Deployment: push to `main` → GitHub Actions installs, tests,
builds all apps, and deploys `dist/` to GitHub Pages.

## License

MIT — see `LICENSE`. Third-party documents are linked, not redistributed.
