# RRich

**Finance encyclopedia & portfolio simulator** — reference-style instrument articles
(risk level, fees, suitable-for, pros/risks, official-source links) fused with an
interactive Portfolio Studio (allocation sliders, correlation-aware volatility,
seeded Monte Carlo, stress scenarios), in a macOS-principled UI.

> Educational only. Not financial advice. All returns/volatilities shown are
> illustrative simulator assumptions, not forecasts or live market data.

- **Catalog**: 41 hand-written core instruments (IDX blue chips, US/global ETFs &
  stocks, government bonds, sukuk, funds, deposits, gold, crypto) plus deterministic
  parametric variants for bonds/sukuk/deposits/gold — every entry addressable
  (`#/i/<slug>`) with its own specs and an illustrative growth-of-100 chart.
- **Portfolio Studio**: add holdings (max 8), drag allocation sliders (always 100%),
  live expected return / volatility / Sharpe / diversification, Monte Carlo
  p10–p90 band, risk–return scatter, allocation donut, 5 stress scenarios,
  8 model portfolios, CSV/JSON export, share links, localStorage persistence.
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
| `src/Studio.jsx` | Portfolio engine UI + charts + export/share. |
| `src/charts.jsx` | Hand-rolled SVG charts. |
| `styles.css` | Design tokens, dark/light, responsive, a11y. |
| `test-smoke.js` | `node test-smoke.js` — integrity + goldens. |

## License

MIT — see `LICENSE` (add before publishing). Third-party documents are linked, not redistributed.
