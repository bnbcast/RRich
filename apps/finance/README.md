# RRich

**Finance encyclopedia & portfolio simulator** — reference-style instrument articles
(risk level, fees, suitable-for, pros/risks, official-source links) fused with an
interactive Portfolio Studio (allocation sliders, correlation-aware volatility,
seeded Monte Carlo, stress scenarios), in a macOS-principled UI.

> Educational only. Not financial advice. All returns/volatilities shown are
> illustrative simulator assumptions, not forecasts or live market data.

- **Catalog**: 76 core instruments (IDX blue chips, US/global ETFs & stocks,
  government bonds, sukuk, funds, deposits, gold, crypto) plus deterministic
  parametric variants (bond tenor×coupon grids, rating×tenor×spread corporates,
  sukuk/deposit grids, gold size×form×purity×premium, fund share classes) —
  **2,149 entries**, every one addressable (`/i/<slug>/`, prerendered shells)
  with its own specs, seeded artwork, and an illustrative growth-of-100 chart.
  Explore is a virtualized, faceted, Quick-Look catalog (Schemarick-style).
- **Portfolio Studio**: draggable-node SVG canvas — click-pin-to-link correlation
  wires, pan/zoom, keyboard nudge, wire-by-list fallback — plus palette
  Library/Holdings tabs, Inspector with risk contributions, undo/redo (40),
  Run/Step/speed Monte Carlo playback, Plot/Log/Rules(code)/Stress docks,
  allocation sliders (always 100%), 8 model portfolios, CSV/JSON import+export,
  share links, throttled localStorage autosave.
- **Calculators**: compound interest, KPR amortization, DCA, retirement
  (nominal + inflation-adjusted), emergency fund, CAGR/NPV/IRR — same pure
  `logic.js` core as the simulator, golden-value tested.

## Quick start

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # catalog integrity + calculator goldens (node, zero deps)
npm run build   # production build to dist/
```

Requires Node 18+. No backend, no accounts — static hosting is enough.

## Architecture

| File | Role |
|---|---|
| `logic.js` | Pure UMD core: calculators, portfolio solver (`portfolioStats`), seeded Monte Carlo (`monteCarloBand`), bond YTM. |
| `data.js` | Pure UMD core: core instruments, catalog generator, presets, scenarios, lessons, projects. |
| `src/App.jsx` | Shell: hash/path router, Home, Explore, Article, Tools, Learn, About. |
| `src/Studio.jsx` | Portfolio canvas/docks/inspector + export/share/import. |
| `src/charts.jsx` | Hand-rolled SVG charts (donut, band with playhead, lines, scatter). |
| `src/instrument-art.js` | Deterministic seeded per-instrument SVG artwork. |
| `scripts/` | Path shells for all slugs, sitemap/robots, bundle-budget gate. |
| `styles.css` | Design tokens, dark/light, responsive, a11y. |
| `test-smoke.js` | `node test-smoke.js` — integrity + goldens. |

## License

MIT — see `LICENSE` (add before publishing). Third-party documents are linked, not redistributed.
