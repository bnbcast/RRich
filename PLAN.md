# RRich — Plan & Architecture

**Finance encyclopedia × Portfolio Studio.** React + Vite SPA (static hosting, no backend):
Wikipedia-style instrument articles fused with an interactive portfolio simulator,
in a macOS-principled UI (vibrancy sidebar, ⌘K-style search, light/dark themes).

## Goal (locked)

> Help a beginner investor understand the risk and return of a portfolio
> before using real money.

V1 is done when a visitor can: **learn** an instrument (risk 1–5, fees, suitable-for),
**build** a portfolio in Studio (allocations always total 100%), **simulate** it
(expected return, volatility, Sharpe, Monte Carlo band, stress scenarios),
**calculate** with 6 tools, and **export** the model portfolio (CSV/JSON).

Non-goals (V1): live prices, personalized advice, broker/trading integration,
return promises. All return/volatility figures are *illustrative simulator
assumptions by asset archetype*, labelled as such everywhere — never forecasts.

## Run

```
npm install
npm run dev     # http://localhost:5173
npm test        # node test-smoke.js — catalog integrity + calculator goldens + solver checks
npm run build   # production build to dist/
```

## Architecture (mirrors Schemarick)

| File | Role |
|---|---|
| `logic.js` | Pure UMD core (`RRichLogic`): calculators, portfolio solver, seeded Monte Carlo. No DOM, no `Math.random`. Node-tested. |
| `data.js` | Pure UMD core (`RRichData`): ~41 core instrument articles, deterministic parametric variants (gov/corporate bonds, sukuk, deposits, gold) → 500+ catalog entries, 8 model-portfolio presets, stress scenarios, 12 lessons, 8 guided projects. |
| `src/App.jsx` | React shell: router, Home, Explore, Article, Tools, Learn, About. |
| `src/Studio.jsx` | Portfolio Studio: palette, allocation sliders, metrics inspector, donut/equity/scatter charts, stress tests, export/share, localStorage. |
| `src/charts.jsx` | Hand-rolled SVG charts (donut, band, lines, scatter). No chart dependency. |
| `styles.css` | macOS design tokens, dark/light, responsive, coarse-pointer targets, reduced motion. |
| `test-smoke.js` | Golden values (CAGR/IRR/KPR/retirement), catalog integrity (unique slugs, preset weights = 100, preset slugs exist), solver determinism. |

## Data honesty policy

- No live/current prices, market caps, dividend yields, or price targets anywhere.
- `expReturn`/`vol` per instrument are long-run *archetype assumptions* for the
  simulator, shown with an "illustrative" label and an assumptions note.
- Generated bond/deposit/gold variants are labelled **model variants** (real
  series codes are never invented). Stocks are curated real tickers only.
- Tax fields always read "check official source" with a dated-source policy.
- Footer + per-page disclaimer: educational only, not financial advice.

## Roadmap

- Phase 2: per-instrument prerendered shells + sitemap-core (SEO), PWA service worker.
- Phase 3: dated, sourced snapshot data per instrument (verified against IDX/issuer docs).
- Phase 4: rebalancing simulator, DCA-with-real-historical-series if licensed data is secured.
