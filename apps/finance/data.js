/* RRichData — pure UMD core: core instruments, parametric catalog generator,
   model-portfolio presets, stress scenarios, lessons, guided projects.
   Honesty rules:
   - Stocks tickers are curated real names; NO current prices/targets/yields claimed.
   - expReturn / vol are ILLUSTRATIVE long-run archetype assumptions for the simulator.
   - Generated bond/deposit/gold entries are labelled "model variants" — no invented series codes. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.RRichData = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var CATEGORIES = ['Stocks', 'Bonds', 'Sukuk', 'Mutual Funds & ETFs', 'Deposits & Money Market', 'Gold, Commodities & Crypto'];

  var ASSUMPTIONS_NOTE = 'Returns and volatility are illustrative long-run assumptions by asset archetype for simulation only — not forecasts, not live market data.';

  function inst(o) {
    o.core = true;
    o.specs = o.specs || [];
    o.keyRisks = o.keyRisks || [];
    o.pros = o.pros || [];
    o.suitableFor = o.suitableFor || '';
    o.horizon = o.horizon || 'Long term (5y+)';
    o.sources = o.sources || [];
    o.feeNote = o.feeNote || 'Check the official prospectus/fees.';
    o.taxNote = 'Tax treatment varies — check the official source.';
    return o;
  }

  var CORE = [
    /* ---- IDX blue chips (vol bands illustrative midpoints) ---- */
    inst({ slug: 'bbca', ticker: 'BBCA', name: 'Bank Central Asia', cat: 'Stocks', classKey: 'equityID', sector: 'Financials · Banks', market: 'IDX', currency: 'IDR', risk: 2, expReturn: 0.11, vol: 0.20, summary: 'Indonesia\u2019s largest private bank by market value; transaction-banking and payments franchise.', rationale: 'Defensive quality compounder within IDX financials; still a single-stock risk.', keyRisks: ['Single-name concentration', 'Credit cycle in lending', 'Rate-sensitive earnings'], pros: ['Strong deposit franchise', 'Proven through-cycle execution'], suitableFor: 'Long-horizon investors who accept single-stock volatility.', specs: [['Sector', 'Financials · Banks'], ['Market', 'IDX'], ['Currency', 'IDR'], ['Portfolio role', 'Defensive core']] }),
    inst({ slug: 'bbri', ticker: 'BBRI', name: 'Bank Rakyat Indonesia', cat: 'Stocks', classKey: 'equityID', sector: 'Financials · Banks', market: 'IDX', currency: 'IDR', risk: 3, expReturn: 0.11, vol: 0.25, summary: 'State-owned lender focused on micro and small-business lending across Indonesia.', rationale: 'High-beta financials exposure with a mass-market lending model.', keyRisks: ['Micro/SME credit quality', 'Policy exposure as a state bank', 'Single-name concentration'], pros: ['Deep rural distribution', 'Large low-cost funding base'], suitableFor: 'Investors comfortable with bank-cycle swings.', specs: [['Sector', 'Financials · Banks'], ['Market', 'IDX'], ['Currency', 'IDR'], ['Portfolio role', 'Cyclical core']] }),
    inst({ slug: 'bmri', ticker: 'BMRI', name: 'Bank Mandiri', cat: 'Stocks', classKey: 'equityID', sector: 'Financials · Banks', market: 'IDX', currency: 'IDR', risk: 3, expReturn: 0.11, vol: 0.25, summary: 'State-owned full-service corporate and retail bank.', rationale: 'Corporate-banking exposure paired with growing retail/digital.', keyRisks: ['Corporate credit cycle', 'State-bank policy exposure', 'Single-name concentration'], pros: ['Diversified lending book', 'Scale benefits'], suitableFor: 'Long-horizon equity investors.', specs: [['Sector', 'Financials · Banks'], ['Market', 'IDX'], ['Currency', 'IDR'], ['Portfolio role', 'Cyclical core']] }),
    inst({ slug: 'tlkm', ticker: 'TLKM', name: 'Telkom Indonesia', cat: 'Stocks', classKey: 'equityID', sector: 'Communication Services · Telecom', market: 'IDX', currency: 'IDR', risk: 2, expReturn: 0.09, vol: 0.20, summary: 'Incumbent telecom operator: fixed broadband, mobile, and enterprise connectivity.', rationale: 'Infrastructure-like traits within equities; steadier than cyclical sectors.', keyRisks: ['Capex intensity', 'Competition pricing', 'Regulation'], pros: ['Recurring connectivity revenue', 'National network scale'], suitableFor: 'Investors seeking steadier equity exposure.', specs: [['Sector', 'Telecom'], ['Market', 'IDX'], ['Currency', 'IDR'], ['Portfolio role', 'Defensive core']] }),
    inst({ slug: 'asii', ticker: 'ASII', name: 'Astra International', cat: 'Stocks', classKey: 'equityID', sector: 'Industrials · Conglomerate', market: 'IDX', currency: 'IDR', risk: 3, expReturn: 0.10, vol: 0.28, summary: 'Conglomerate spanning autos, financial services, heavy equipment, and plantations.', rationale: 'Diversified-by-business single stock, but still one ticker and one governance risk.', keyRisks: ['Auto-cycle exposure', 'Commodity-linked units', 'Conglomerate complexity'], pros: ['Multiple cash-flow engines', 'Long operating history'], suitableFor: 'Investors wanting diversified business exposure via one stock (with limits).', specs: [['Sector', 'Conglomerate'], ['Market', 'IDX'], ['Currency', 'IDR'], ['Portfolio role', 'Core']] }),
    inst({ slug: 'unvr', ticker: 'UNVR', name: 'Unilever Indonesia', cat: 'Stocks', classKey: 'equityID', sector: 'Consumer Staples · Household', market: 'IDX', currency: 'IDR', risk: 2, expReturn: 0.09, vol: 0.20, summary: 'Branded consumer goods: home care, personal care, and foods.', rationale: 'Staples demand profile; lower typical equity volatility.', keyRisks: ['Input-cost inflation', 'Volume softness when consumers weaken', 'Single-name risk'], pros: ['Everyday-needs products', 'Strong brands/distribution'], suitableFor: 'Defensive equity sleeve candidates.', specs: [['Sector', 'Consumer Staples'], ['Market', 'IDX'], ['Currency', 'IDR'], ['Portfolio role', 'Defensive']] }),
    inst({ slug: 'icbp', ticker: 'ICBP', name: 'Indofood CBP Sukses Makmur', cat: 'Stocks', classKey: 'equityID', sector: 'Consumer Staples · Food', market: 'IDX', currency: 'IDR', risk: 2, expReturn: 0.09, vol: 0.20, summary: 'Branded foods producer behind instant noodles and packaged staples.', rationale: 'Staples earnings profile with export optionality.', keyRisks: ['Wheat/input costs', 'FX on imported inputs', 'Single-name risk'], pros: ['Repeat-purchase products', 'Regional footprint'], suitableFor: 'Defensive equity sleeve candidates.', specs: [['Sector', 'Consumer Staples'], ['Market', 'IDX'], ['Currency', 'IDR'], ['Portfolio role', 'Defensive']] }),
    inst({ slug: 'klbf', ticker: 'KLBF', name: 'Kalbe Farma', cat: 'Stocks', classKey: 'equityID', sector: 'Healthcare · Pharma', market: 'IDX', currency: 'IDR', risk: 2, expReturn: 0.09, vol: 0.20, summary: 'Pharmaceuticals, consumer health, nutritionals, and distribution.', rationale: 'Healthcare demand is comparatively non-cyclical.', keyRisks: ['Regulatory pricing', 'Input/FX costs', 'Single-name risk'], pros: ['Essential products', 'Integrated distribution'], suitableFor: 'Defensive equity sleeve candidates.', specs: [['Sector', 'Healthcare'], ['Market', 'IDX'], ['Currency', 'IDR'], ['Portfolio role', 'Defensive']] }),
    inst({ slug: 'goto', ticker: 'GOTO', name: 'GoTo Gojek Tokopedia', cat: 'Stocks', classKey: 'equityID', sector: 'Technology · Internet Platforms', market: 'IDX', currency: 'IDR', risk: 5, expReturn: 0.10, vol: 0.50, summary: 'Super-app group across mobility, food delivery, and e-commerce.', rationale: 'Growth-platform risk: profitability path and competition dominate outcome dispersion.', keyRisks: ['Very high volatility', 'Profitability uncertainty', 'Platform competition'], pros: ['Large user ecosystem', 'Several service verticals'], suitableFor: 'Only as a small, explicitly speculative satellite — if at all.', specs: [['Sector', 'Technology'], ['Market', 'IDX'], ['Currency', 'IDR'], ['Portfolio role', 'Speculative satellite']] }),
    inst({ slug: 'antm', ticker: 'ANTM', name: 'Aneka Tambang', cat: 'Stocks', classKey: 'equityID', sector: 'Materials · Metals & Mining', market: 'IDX', currency: 'IDR', risk: 4, expReturn: 0.10, vol: 0.38, summary: 'State miner: nickel, gold, and other metals production and processing.', rationale: 'Commodity-price-driven earnings; high equity volatility follows metal cycles.', keyRisks: ['Metal price cycles', 'Project execution', 'Environmental/regulatory'], pros: ['Resource base', 'Downstream optionality'], suitableFor: 'Cyclical investors who can size small.', specs: [['Sector', 'Materials'], ['Market', 'IDX'], ['Currency', 'IDR'], ['Portfolio role', 'Cyclical']] }),
    inst({ slug: 'pgas', ticker: 'PGAS', name: 'Perusahaan Gas Negara', cat: 'Stocks', classKey: 'equityID', sector: 'Energy · Gas Utility', market: 'IDX', currency: 'IDR', risk: 3, expReturn: 0.09, vol: 0.28, summary: 'Gas transmission and distribution utility.', rationale: 'Utility-like volumes with energy-regulation exposure.', keyRisks: ['Tariff regulation', 'Gas supply/costs', 'Capex'], pros: ['Network infrastructure', 'Essential service demand'], suitableFor: 'Investors comfortable with regulated-utility risk.', specs: [['Sector', 'Energy'], ['Market', 'IDX'], ['Currency', 'IDR'], ['Portfolio role', 'Core']] }),
    inst({ slug: 'untr', ticker: 'UNTR', name: 'United Tractors', cat: 'Stocks', classKey: 'equityID', sector: 'Industrials · Heavy Equipment', market: 'IDX', currency: 'IDR', risk: 3, expReturn: 0.10, vol: 0.28, summary: 'Heavy equipment distribution and mining services (Komatsu ecosystem).', rationale: 'Leveraged to mining capex cycles through equipment and services.', keyRisks: ['Mining cycle', 'Commodity-linked demand', 'Single-name risk'], pros: ['Installed-base services', 'Market leadership in niche'], suitableFor: 'Cyclical sleeve candidates, sized deliberately.', specs: [['Sector', 'Industrials'], ['Market', 'IDX'], ['Currency', 'IDR'], ['Portfolio role', 'Cyclical']] }),

    /* ---- US / global ---- */
    inst({ slug: 'voo', ticker: 'VOO', name: 'Vanguard S&P 500 ETF', cat: 'Mutual Funds & ETFs', classKey: 'equityUS', sector: 'US Broad Equity', market: 'NYSE Arca', currency: 'USD', risk: 3, expReturn: 0.10, vol: 0.175, summary: 'Tracks the S&P 500: 500 large US companies in one listed fund.', rationale: 'One-ticker US equity core; look through to country, currency, and concentration in mega-caps.', keyRisks: ['Equity drawdowns', 'USD/IDR currency moves', 'US mega-cap concentration'], pros: ['Instant diversification across 500 names', 'Low expense ratio (check current factsheet)'], suitableFor: 'Long-horizon core equity exposure.', feeNote: 'Expense ratio is low for an index ETF — verify in the current factsheet.', specs: [['Type', 'Index ETF'], ['Underlying', 'S&P 500'], ['Currency', 'USD (unhedged for IDR investors)'], ['Portfolio role', 'Core equity']] }),
    inst({ slug: 'qqq', ticker: 'QQQ', name: 'Invesco QQQ Trust', cat: 'Mutual Funds & ETFs', classKey: 'equityUS', sector: 'US Growth / Technology', market: 'Nasdaq', currency: 'USD', risk: 4, expReturn: 0.11, vol: 0.25, summary: 'Tracks the Nasdaq-100: the largest non-financial Nasdaq companies.', rationale: 'Growth/tech-tilted equity — higher volatility and sector concentration than broad US equity.', keyRisks: ['Tech valuation swings', 'Sector concentration', 'USD/IDR moves'], pros: ['Growth-tilted exposure', 'Liquid listed fund'], suitableFor: 'Growth sleeve within a diversified plan, not a whole portfolio for most beginners.', specs: [['Type', 'Index ETF'], ['Underlying', 'Nasdaq-100'], ['Currency', 'USD'], ['Portfolio role', 'Growth satellite']] }),
    inst({ slug: 'vxus', ticker: 'VXUS', name: 'Vanguard Total International Stock ETF', cat: 'Mutual Funds & ETFs', classKey: 'equityGlobal', sector: 'Global Equity ex-US', market: 'Nasdaq', currency: 'USD', risk: 3, expReturn: 0.09, vol: 0.175, summary: 'Developed + emerging markets outside the US in one ETF.', rationale: 'Geographic diversification beyond a single country.', keyRisks: ['Non-US political/FX risk', 'Equity drawdowns', 'Withholding layers in global funds'], pros: ['Thousands of companies', 'Regional spread'], suitableFor: 'Global diversification alongside US/IDX equity.', specs: [['Type', 'Index ETF'], ['Underlying', 'FTSE Global All Cap ex-US'], ['Currency', 'USD'], ['Portfolio role', 'Global equity']] }),
    inst({ slug: 'schd', ticker: 'SCHD', name: 'Schwab US Dividend Equity ETF', cat: 'Mutual Funds & ETFs', classKey: 'equityUS', sector: 'US Dividend / Value', market: 'NYSE Arca', currency: 'USD', risk: 3, expReturn: 0.09, vol: 0.15, summary: 'US dividend-paying companies selected by yield and quality screens.', rationale: 'Value/dividend tilt tends to be steadier than growth equity — not guaranteed.', keyRisks: ['Dividend cuts possible', 'Sector tilts', 'USD/IDR moves'], pros: ['Dividend-oriented holdings', 'Lower volatility profile historically'], suitableFor: 'Income-tilted equity sleeve.', specs: [['Type', 'Index ETF'], ['Style', 'Dividend / value'], ['Currency', 'USD'], ['Portfolio role', 'Income equity']] }),
    inst({ slug: 'msft', ticker: 'MSFT', name: 'Microsoft', cat: 'Stocks', classKey: 'equityUS', sector: 'Technology · Software', market: 'Nasdaq', currency: 'USD', risk: 3, expReturn: 0.10, vol: 0.24, summary: 'Enterprise software, cloud (Azure), productivity, and gaming.', rationale: 'Mega-cap quality compounder archetype — still single-stock and valuation-sensitive.', keyRisks: ['Valuation multiple compression', 'AI-capex ROI questions', 'USD/IDR moves'], pros: ['Diversified enterprise revenue', 'Recurring subscriptions'], suitableFor: 'Single-stock sleeve only with deliberate sizing.', specs: [['Sector', 'Technology'], ['Market', 'Nasdaq'], ['Currency', 'USD'], ['Portfolio role', 'Core single stock']] }),
    inst({ slug: 'aapl', ticker: 'AAPL', name: 'Apple', cat: 'Stocks', classKey: 'equityUS', sector: 'Technology · Consumer', market: 'Nasdaq', currency: 'USD', risk: 4, expReturn: 0.10, vol: 0.26, summary: 'iPhone ecosystem, services, wearables, and silicon.', rationale: 'Consumer-tech concentration via one mega-cap.', keyRisks: ['Product-cycle risk', 'China/supply exposure', 'USD/IDR moves'], pros: ['Huge installed base', 'High-margin services mix'], suitableFor: 'Single-stock sleeve with strict sizing.', specs: [['Sector', 'Technology'], ['Market', 'Nasdaq'], ['Currency', 'USD'], ['Portfolio role', 'Single stock']] }),
    inst({ slug: 'nvda', ticker: 'NVDA', name: 'NVIDIA', cat: 'Stocks', classKey: 'equityUS', sector: 'Technology · Semiconductors / AI', market: 'Nasdaq', currency: 'USD', risk: 5, expReturn: 0.12, vol: 0.45, summary: 'GPU and AI-accelerator leader riding data-center capex.', rationale: 'Extreme growth expectations demand extreme outcome dispersion — classic satellite sizing.', keyRisks: ['Very high volatility', 'Customer capex cyclicality', 'Export controls', 'Valuation'], pros: ['AI infrastructure leverage', 'Software ecosystem'], suitableFor: 'Small speculative satellite only; unsuitable as a core holding for most beginners.', specs: [['Sector', 'Semiconductors'], ['Market', 'Nasdaq'], ['Currency', 'USD'], ['Portfolio role', 'Speculative satellite']] }),
    inst({ slug: 'jpm', ticker: 'JPM', name: 'JPMorgan Chase', cat: 'Stocks', classKey: 'equityUS', sector: 'Financials · Banks', market: 'NYSE', currency: 'USD', risk: 3, expReturn: 0.10, vol: 0.22, summary: 'Largest US bank across consumer, wholesale, payments, and asset management.', rationale: 'US financials exposure with diversified revenue; still cyclical single-stock risk.', keyRisks: ['Credit cycle', 'Markets revenue swings', 'USD/IDR moves'], pros: ['Diversified banking franchise', 'Scale and deposit base'], suitableFor: 'Single-stock sleeve with deliberate sizing.', specs: [['Sector', 'Financials'], ['Market', 'NYSE'], ['Currency', 'USD'], ['Portfolio role', 'Single stock']] }),

    /* ---- funds archetypes ---- */
    inst({ slug: 'money-market-fund', ticker: 'RDPU', name: 'Money Market Fund (RDPU)', cat: 'Mutual Funds & ETFs', classKey: 'money', sector: 'Money Market', market: 'Indonesia (OJK fund)', currency: 'IDR', risk: 1, expReturn: 0.05, vol: 0.005, summary: 'A fund holding short-term deposits and money-market paper; NAV accretes daily, net of fees.', rationale: 'Liquidity tool for emergency funds and short goals — not LPS-guaranteed (it is a fund, not a bank deposit).', keyRisks: ['Not LPS-guaranteed', 'Variable daily return', 'Manager/custodian still matters'], pros: ['Easy access via apps from small amounts', 'T+1/T+2 settlement typical'], suitableFor: 'Emergency fund parking and short-horizon cash buffers.', feeNote: 'Expense ratio typically 0.5–1.5% p.a. — check the fund factsheet.', specs: [['Type', 'Open-ended mutual fund'], ['Settlement', 'Typically T+1/T+2'], ['LPS insured', 'No — fund units, not deposits'], ['Portfolio role', 'Cash / liquidity']] }),
    inst({ slug: 'id-bond-fund', ticker: 'RDPT', name: 'Indonesia Bond Fund (RDPT)', cat: 'Mutual Funds & ETFs', classKey: 'bondGov', sector: 'Fixed Income · Indonesia', market: 'Indonesia (OJK fund)', currency: 'IDR', risk: 2, expReturn: 0.06, vol: 0.04, summary: 'Pooled fund of Indonesian bonds (mostly government) with daily NAV.', rationale: 'Bond exposure without picking a single series; NAV can fall when yields rise.', keyRisks: ['Interest-rate (duration) risk', 'Credit mix varies by fund', 'Fees drag returns'], pros: ['Diversified bond holdings', 'Small minimums via apps'], suitableFor: 'Steady sleeve for goals beyond ~3 years.', specs: [['Type', 'Open-ended mutual fund'], ['Underlying', 'ID government bonds (typical)'], ['Risk driver', 'BN yields / duration'], ['Portfolio role', 'Bond ballast']] }),
    inst({ slug: 'id-stock-index-fund', ticker: 'RDS', name: 'Indonesia Stock Index Fund', cat: 'Mutual Funds & ETFs', classKey: 'equityID', sector: 'Equity · Indonesia Index', market: 'Indonesia (OJK fund)', currency: 'IDR', risk: 4, expReturn: 0.10, vol: 0.20, summary: 'Index mutual fund tracking an IDX benchmark (e.g. LQ45/IDX30-style).', rationale: 'Whole-market exposure minus single-stock picking; still full equity volatility.', keyRisks: ['Equity drawdowns', 'Tracking difference', 'Active variants charge more'], pros: ['Instant stock diversification', 'Index fees can be <0.5%'], suitableFor: 'Core ID equity exposure for beginners.', specs: [['Type', 'Index mutual fund'], ['Benchmark', 'Varies — check factsheet'], ['Currency', 'IDR'], ['Portfolio role', 'Core ID equity']] }),
    inst({ slug: 'global-stock-fund', ticker: 'RDS-G', name: 'Global Stock Fund', cat: 'Mutual Funds & ETFs', classKey: 'equityGlobal', sector: 'Equity · Global', market: 'Indonesia (OJK fund)', currency: 'IDR', risk: 4, expReturn: 0.095, vol: 0.18, summary: 'Fund investing in global equities, managed in IDR wrapper.', rationale: 'Global diversification with local-currency access; underlying FX risk remains embedded.', keyRisks: ['Global equity drawdowns', 'Embedded FX risk', 'Higher fees on active funds'], pros: ['One fund, global spread', 'Small minimums'], suitableFor: 'Global equity sleeve without a foreign brokerage.', specs: [['Type', 'Mutual fund'], ['Underlying', 'Global equities'], ['Currency', 'IDR (fund), global underlying'], ['Portfolio role', 'Global equity']] }),
    inst({ slug: 'gold-fund', ticker: 'RD-EMAS', name: 'Gold Fund', cat: 'Mutual Funds & ETFs', classKey: 'gold', sector: 'Commodity · Gold', market: 'Indonesia (OJK fund)', currency: 'IDR', risk: 3, expReturn: 0.07, vol: 0.15, summary: 'Fund tracking gold prices (physical-backed or gold-linked) with daily NAV.', rationale: 'Gold exposure without storage; price follows spot × USD/IDR plus fund costs.', keyRisks: ['Gold price swings', 'Tracking difference', 'Still volatile year to year'], pros: ['No physical storage', 'Small minimums'], suitableFor: 'Diversifier sleeve; not a savings account.', specs: [['Type', 'Mutual fund / ETF'], ['Underlying', 'Gold'], ['Custody', 'With custodian — no bars at home'], ['Portfolio role', 'Real-asset diversifier']] }),
    inst({ slug: 'dividend-equity-fund', ticker: 'RDS-DIV', name: 'Dividend Equity Fund', cat: 'Mutual Funds & ETFs', classKey: 'equityID', sector: 'Equity · Dividend', market: 'Indonesia (OJK fund)', currency: 'IDR', risk: 3, expReturn: 0.09, vol: 0.16, summary: 'Fund of dividend-paying IDX stocks.', rationale: 'Income-tilted equity; dividends are not guaranteed and distributions vary.', keyRisks: ['Dividend variability', 'Equity drawdowns', 'Sector concentration'], pros: ['Regular distribution potential', 'Value tilt'], suitableFor: 'Income-oriented equity sleeve.', specs: [['Type', 'Mutual fund'], ['Style', 'Dividend'], ['Currency', 'IDR'], ['Portfolio role', 'Income equity']] }),
    inst({ slug: 'idx30-etf', ticker: 'IDX30 ETF', name: 'IDX30-Style Equity ETF', cat: 'Mutual Funds & ETFs', classKey: 'equityID', sector: 'Equity · Indonesia Index ETF', market: 'IDX (listed)', currency: 'IDR', risk: 4, expReturn: 0.10, vol: 0.20, summary: 'Exchange-listed fund tracking 30 liquid IDX companies (IDX30 methodology).', rationale: 'Listed (intraday) sibling of an index fund; market price can differ from NAV.', keyRisks: ['Equity drawdowns', 'Premium/discount to NAV', '1-lot minimums'], pros: ['Intraday trading', 'Transparent index'], suitableFor: 'Core ID equity via brokerage account.', specs: [['Type', 'Listed ETF'], ['Benchmark', 'IDX30-style'], ['Currency', 'IDR'], ['Portfolio role', 'Core ID equity']] }),
    inst({ slug: 'us-treasury-etf', ticker: 'SGOV-style', name: 'US Treasury Bill ETF (archetype)', cat: 'Mutual Funds & ETFs', classKey: 'money', sector: 'Money Market · US Treasury', market: 'US (listed)', currency: 'USD', risk: 2, expReturn: 0.045, vol: 0.01, summary: 'ETF holding short US Treasury bills — a USD cash archetype.', rationale: 'In USD terms near-cash; for IDR investors the USD/IDR rate dominates outcomes.', keyRisks: ['FX risk for IDR goals', 'US money-market regulation', 'Platform access/fees'], pros: ['High-quality short paper', 'Listed liquidity'], suitableFor: 'USD liabilities/goals only, with FX understood.', specs: [['Type', 'Listed ETF'], ['Underlying', 'US T-bills'], ['Currency', 'USD'], ['Portfolio role', 'USD cash']] }),
    inst({ slug: 'reit-etf', ticker: 'REIT ETF', name: 'REIT ETF (archetype)', cat: 'Mutual Funds & ETFs', classKey: 'reit', sector: 'Real Estate', market: 'Global (listed)', currency: 'USD', risk: 4, expReturn: 0.085, vol: 0.18, summary: 'Listed fund of real-estate investment trusts owning income property.', rationale: 'Property-income exposure with equity-market volatility on top.', keyRisks: ['Rate sensitivity', 'Property cycles', 'Leverage inside REITs'], pros: ['Rental-income pass-through', 'Listed liquidity'], suitableFor: 'Small real-asset satellite.', specs: [['Type', 'Listed ETF'], ['Underlying', 'REITs'], ['Currency', 'USD'], ['Portfolio role', 'Real-asset satellite']] }),
    inst({ slug: 'target-retirement-fund', ticker: 'TRF', name: 'Target Retirement Fund', cat: 'Mutual Funds & ETFs', classKey: 'balanced', sector: 'Multi-Asset · Glidepath', market: 'Indonesia/Global variants', currency: 'IDR', risk: 3, expReturn: 0.085, vol: 0.12, summary: 'Auto-glidepath fund that de-risks as the target year approaches.', rationale: 'One-fund automation of the equity→bond shift; check the actual glidepath and fees.', keyRisks: ['Glidepath may not match you', 'Fees', 'Target-date ≠ guarantee'], pros: ['Built-in rebalancing discipline', 'Simple for beginners'], suitableFor: 'Hands-off long-horizon savers.', specs: [['Type', 'Target-date fund'], ['Mechanism', 'Glidepath de-risking'], ['Currency', 'IDR variants exist'], ['Portfolio role', 'All-in-one core']] }),

    /* ---- bonds / sukuk archetypes ---- */
    inst({ slug: 'indonesia-government-bond', ticker: 'FR', name: 'Indonesian Government Bond (FR)', cat: 'Bonds', classKey: 'bondGov', sector: 'Sovereign · IDR', market: 'Secondary (bond market)', currency: 'IDR', risk: 2, expReturn: 0.065, vol: 0.05, summary: 'Fixed-rate IDR sovereign bond (FR series) paying semiannual coupons; tradable before maturity.', rationale: 'If held to maturity, IDR principal/coupons are sovereign obligations; selling early exposes price risk as yields move.', keyRisks: ['Price falls when yields rise (longer tenor = more)', 'Inflation erodes real return', 'Liquidity/spread on early sale'], pros: ['Sovereign IDR cash flows', 'Tradable secondary market'], suitableFor: 'Hold-to-maturity income builders and bond sleeves.', specs: [['Issuer', 'Republic of Indonesia'], ['Coupon', 'Fixed, semiannual'], ['Tradable', 'Yes (secondary)'], ['Model variants in catalog', '30,975 tenor×coupon combos']] }),
    inst({ slug: 'retail-government-bond', ticker: 'ORI/SR', name: 'Retail Government Bond (ORI/SR)', cat: 'Bonds', classKey: 'bondGov', sector: 'Sovereign · Retail IDR', market: 'Primary retail offering', currency: 'IDR', risk: 2, expReturn: 0.065, vol: 0.02, summary: 'Fixed-rate retail sovereign bonds sold in small denominations (from Rp1 million typical).', rationale: 'Hold-to-maturity retail income; ORI is generally non-tradable, SR is tradable — check the series.', keyRisks: ['Lock-in if non-tradable series', 'Inflation', 'Series terms vary each offering'], pros: ['Small denominations', 'Sovereign-backed cash flows'], suitableFor: 'Beginner bond buyers with hold-to-maturity horizon.', specs: [['Issuer', 'Republic of Indonesia'], ['Minimum', 'Typically Rp1 million'], ['Coupon', 'Fixed, monthly (retail)'], ['Tradable', 'Depends on series']] }),
    inst({ slug: 'sukuk-retail-sr', ticker: 'SR', name: 'Retail Sukuk — Tradable Fixed (SR)', cat: 'Sukuk', classKey: 'sukuk', sector: 'Sovereign Sukuk · IDR', market: 'Primary retail + secondary', currency: 'IDR', risk: 2, expReturn: 0.065, vol: 0.025, summary: 'Fixed imbal hasil sukuk backed by state assets (ijara/wakalah structure); tradable on secondary market.', rationale: 'Income from underlying asset returns, not interest; sovereign/APBN backing similar to conventional SBN.', keyRisks: ['Early-sale price risk', 'Inflation', 'Series terms vary'], pros: ['Tradable (exit before maturity)', 'Monthly payments typical'], suitableFor: 'Sharia-compliant retail income with an exit option.', specs: [['Structure', 'Ijara / wakalah (per prospectus)'], ['Return', 'Fixed imbal hasil'], ['Tradable', 'Yes (secondary)'], ['Minimum', 'Typically Rp1 million']] }),
    inst({ slug: 'sukuk-retail-st', ticker: 'ST', name: 'Retail Sukuk — Floating with Floor (ST)', cat: 'Sukuk', classKey: 'sukuk', sector: 'Sovereign Sukuk · IDR', market: 'Primary retail (non-tradable)', currency: 'IDR', risk: 2, expReturn: 0.06, vol: 0.015, summary: 'Floating imbal hasil linked to BI rate with a guaranteed minimum (floor); cannot be traded, with limited early redemption after ~12 months.', rationale: 'Return follows policy rate above the floor; liquidity is intentionally constrained.', keyRisks: ['Non-tradable lock-in', 'Floating reset uncertainty', 'Early-redemption caps apply'], pros: ['Floor protects minimum return', 'Rises with BI rate'], suitableFor: 'Buy-and-hold retail investors who can commit for the tenor.', specs: [['Return', 'Floating + floor'], ['Tradable', 'No (early redemption facility)'], ['Minimum', 'Typically Rp1 million'], ['Structure', 'Wakalah (per prospectus)']] }),
    inst({ slug: 'corporate-bond', ticker: 'CORP', name: 'Corporate Bond (archetype)', cat: 'Bonds', classKey: 'bondCorp', sector: 'Corporate Credit · IDR', market: 'IDX / OTC', currency: 'IDR', risk: 3, expReturn: 0.075, vol: 0.06, summary: 'Company-issued IDR bond: promised coupons in exchange for credit risk.', rationale: 'Coupon compensates for default risk — compare spread over government bonds and the rating (AAA strongest, BBB lowest investment grade, below = speculative).', keyRisks: ['Default/downgrade risk', 'Duration risk if long tenor', 'Liquidity can vanish'], pros: ['Higher promised yield than sovereign', 'Defined maturity'], suitableFor: 'Investors who can read ratings/prospectuses and size credit risk small.', specs: [['Rating scale', 'AAA … BBB (investment grade), BB below'], ['Coupon', 'Fixed, per terms'], ['Key check', 'Spread over SBN + prospectus'], ['Portfolio role', 'Credit satellite']] }),

    /* ---- deposits / cash ---- */
    inst({ slug: 'term-deposit', ticker: 'TD', name: 'Bank Term Deposit', cat: 'Deposits & Money Market', classKey: 'deposit', sector: 'Bank Deposit · IDR', market: 'Bank (Indonesia)', currency: 'IDR', risk: 1, expReturn: 0.055, vol: 0, summary: 'Fixed-tenor bank deposit at a contractual rate; principal+interest may be LPS-guaranteed only if eligibility conditions and coverage limits are met — check LPS before relying on it.', rationale: 'Predictable nominal maturity value (principal × (1+rate×months/12) before tax/fees) when held to maturity.', keyRisks: ['Early-withdrawal penalties', 'Rate may exceed LPS threshold (coverage void) — verify', 'Inflation'], pros: ['Contractual rate to maturity', 'Simple and predictable'], suitableFor: 'Goal buckets with fixed dates and no early-access need.', specs: [['Tenor', '1–24 months typical'], ['Rate', 'Fixed to maturity'], ['LPS', 'Conditional — verify current terms'], ['Portfolio role', 'Goal bucket']] }),

    /* ---- gold / commodities / crypto ---- */
    inst({ slug: 'physical-gold-bar', ticker: 'AU', name: 'Physical Gold Bar (24k)', cat: 'Gold, Commodities & Crypto', classKey: 'gold', sector: 'Precious Metal · Physical', market: 'Retail bullion', currency: 'IDR', risk: 3, expReturn: 0.07, vol: 0.15, summary: 'Investment-grade gold bars (e.g. 0.5–100 g) bought at spot + premium, sold back at buyback spread.', rationale: 'Crisis/FX diversifier with storage, authenticity, and spread costs; smaller bars carry much higher premium per gram.', keyRisks: ['Buyback spreads (3–10% on small bars)', 'Theft/counterfeit', 'No cash flow'], pros: ['Physical possession', 'IDR/USD hedge traits'], suitableFor: 'Long-horizon diversifier sized modestly.', specs: [['Purity', '999 / 999.9 typical'], ['Costs', 'Premium + buyback spread'], ['Storage', 'Home safe / locker / vault'], ['Portfolio role', 'Real-asset diversifier']] }),
    inst({ slug: 'physical-silver', ticker: 'AG', name: 'Physical Silver', cat: 'Gold, Commodities & Crypto', classKey: 'commodity', sector: 'Precious Metal · Physical', market: 'Retail bullion', currency: 'IDR', risk: 4, expReturn: 0.07, vol: 0.30, summary: 'Silver bars/coins — industrial + precious metal in one.', rationale: 'Far more volatile than gold, with bulky storage per unit value.', keyRisks: ['High volatility', 'Storage volume', 'Wide retail spreads'], pros: ['Industrial demand link', 'Lower entry ticket'], suitableFor: 'Small satellite speculation only.', specs: [['Purity', '999 typical'], ['Costs', 'Premium + spread'], ['Portfolio role', 'Satellite']] }),
    inst({ slug: 'energy-commodity-proxy', ticker: 'ENERGY', name: 'Energy Commodity Exposure (proxy)', cat: 'Gold, Commodities & Crypto', classKey: 'commodity', sector: 'Commodity · Energy', market: 'Listed proxy / fund', currency: 'USD', risk: 4, expReturn: 0.07, vol: 0.35, summary: 'Exposure to oil/energy via listed funds — futures roll costs and contango can eat returns.', rationale: 'Commodity beta without physical barrels; structure costs matter.', keyRisks: ['Roll yield/contango', 'Demand shocks', 'High volatility'], pros: ['Inflation-shock sensitivity', 'Diversifies equity beta'], suitableFor: 'Small satellite sleeves.', specs: [['Vehicle', 'Listed fund/proxy'], ['Key cost', 'Roll/contango'], ['Currency', 'USD'], ['Portfolio role', 'Satellite']] }),
    inst({ slug: 'bitcoin-btc', ticker: 'BTC', name: 'Bitcoin', cat: 'Gold, Commodities & Crypto', classKey: 'crypto', sector: 'Crypto · Spot', market: 'Crypto exchanges', currency: 'USD', risk: 5, expReturn: 0.10, vol: 0.70, summary: 'Decentralised spot crypto asset; custody (exchange vs self-custody) is the core risk decision.', rationale: 'Extreme volatility with irreversible loss modes: lost keys, exchange failure, hacks.', keyRisks: ['Can lose most/all value', 'Exchange/custody failure', 'Regulatory shifts'], pros: ['24/7 global market access', 'Scarce-supply narrative'], suitableFor: 'Explicit speculation with money whose loss is survivable — nothing else.', specs: [['Custody', 'Exchange or self-custody'], ['Volatility', 'Extreme (illustrative 70%)'], ['Portfolio role', 'Speculative satellite']] }),
    inst({ slug: 'ethereum-eth', ticker: 'ETH', name: 'Ethereum', cat: 'Gold, Commodities & Crypto', classKey: 'crypto', sector: 'Crypto · Spot', market: 'Crypto exchanges', currency: 'USD', risk: 5, expReturn: 0.10, vol: 0.75, summary: 'Smart-contract platform asset with staking and DeFi ecosystem exposure.', rationale: 'Same custody/volatility warnings as BTC, plus protocol/smart-contract risk.', keyRisks: ['Extreme volatility', 'Smart-contract/protocol risk', 'Custody loss irreversible'], pros: ['Programmable money ecosystem', 'Staking yield potential (variable)'], suitableFor: 'Explicit speculation only.', specs: [['Custody', 'Exchange or self-custody'], ['Volatility', 'Extreme (illustrative 75%)'], ['Portfolio role', 'Speculative satellite']] }),
    inst({ slug: 'balanced-fund', ticker: 'RDC', name: 'Balanced Fund (Campuran)', cat: 'Mutual Funds & ETFs', classKey: 'balanced', sector: 'Multi-Asset · Balanced', market: 'Indonesia (OJK fund)', currency: 'IDR', risk: 3, expReturn: 0.075, vol: 0.11, summary: 'One-ticket mixed fund holding equities, bonds, and cash in a manager-set ratio (commonly near 60/40, but varies by fund).', rationale: 'Convenience replaces DIY rebalancing — but you must verify the actual equity/bond split can drift with manager decisions.', lead: 'A balanced (campuran) fund buys the stock/bond/cash mix inside one NAV. It is the one-ticket version of Balanced Core — with manager discretion and fees on top.', how: 'What to check: current asset allocation in the factsheet, equity-vs-bond drift over time, expense ratio, and whether the manager rebalances or lets winners run.', keyRisks: ['Manager allocation drift', 'Fees', 'Still falls in joint equity+bond stress'], pros: ['One fund, automatic mix', 'Small minimums'], suitableFor: 'Beginners wanting a hands-off core.', specs: [['Type', 'Mixed mutual fund'], ['Typical mix', 'Equity/bond/cash — verify'], ['Currency', 'IDR'], ['Portfolio role', 'All-in-one core']] }),
    inst({ slug: 'all-world-etf', ticker: 'VT', name: 'All-World Equity ETF (archetype)', cat: 'Mutual Funds & ETFs', classKey: 'equityGlobal', sector: 'Global Equity · All-World', market: 'NYSE Arca', currency: 'USD', risk: 3, expReturn: 0.095, vol: 0.17, summary: 'Archetype of all-world index ETFs (VT-style): US plus developed and emerging markets in market-cap proportions, one listed fund.', rationale: 'Maximum geographic diversification per ticker; US weight still dominates by market cap.', lead: 'All-world ETFs own essentially the global stock market — including the US, but also Europe, Japan, China, and Indonesia (tiny weight). One ticker replaces a regional allocation puzzle.', how: 'What to check: country weights, expense ratio, and dividend withholding layers across markets. For IDR investors, USD/IDR moves sit on top of everything.', keyRisks: ['Global equity drawdowns', 'FX translation', 'Withholding drag in some markets'], pros: ['Thousands of companies worldwide', 'True one-fund equity core'], suitableFor: 'Long-horizon global equity core.', specs: [['Type', 'Index ETF (archetype)'], ['Underlying', 'Global all-cap equities'], ['Currency', 'USD'], ['Portfolio role', 'Global core']] }),
    inst({ slug: 'sharia-equity-fund', ticker: 'RDS-SH', name: 'Sharia Equity Fund (archetype)', cat: 'Mutual Funds & ETFs', classKey: 'equityID', sector: 'Equity · Sharia-screened Indonesia', market: 'Indonesia (OJK fund)', currency: 'IDR', risk: 4, expReturn: 0.10, vol: 0.20, summary: 'Archetype of sharia-screened Indonesian equity funds investing only in stocks on the Daftar Efek Syariah list.', rationale: 'Same equity engine with business-activity and financial-ratio screens — excludes conventional banks, alcohol, gambling-linked names.', lead: 'Sharia equity funds hold only stocks passing OJK sharia screening (business type plus debt/margin limits), reviewed periodically in the Daftar Efek Syariah.', how: 'What to check: the DES list vintage used, screening methodology notes in the prospectus, and tracking vs the conventional index — screens create persistent sector tilts (no big banks).', keyRisks: ['Screen tilts vs index', 'Equity drawdowns', 'DES list changes force trades'], pros: ['Aligned with sharia principles', 'Embedded screening research'], suitableFor: 'Investors who want ID equity within sharia constraints.', specs: [['Type', 'Sharia mutual fund (archetype)'], ['Screen', 'Daftar Efek Syariah (OJK)'], ['Currency', 'IDR'], ['Portfolio role', 'Sharia core equity']] })
  ];

  /* ---- Deeper article content for flagship core instruments ---- */
  var CONTENT = {
    bbca: { lead: 'Bank Central Asia is the archetype Indonesian private bank: a huge low-cost deposit base funding lending, payments, and wealth services. It is the stock beginners most often confuse with a savings account — it is not one; it is equity.', how: 'How it works: deposits fund loans; earnings come from net interest margin plus fees. What to check in the annual report: loan growth quality (NPL ratio), CASA share of deposits, and how much of profit is fee income vs credit spread.' },
    voo: { lead: 'VOO holds roughly 500 large US companies in market-cap proportions, rebalanced as the index changes. You buy the US large-cap economy in one ticker — including its current concentration in technology mega-caps.', how: 'What to check: the factsheet expense ratio, the top-10 holdings weight (concentration), and how much of your return will come from USD/IDR moves rather than US stocks themselves.' },
    qqq: { lead: 'QQQ tracks the Nasdaq-100, which excludes financials and tilts heavily to technology and growth. Same country as VOO, very different risk shape.', how: 'What to check: sector weights vs VOO, and whether a growth tilt fits your horizon — this fund can fall further and faster in growth sell-offs.' },
    vxus: { lead: 'VXUS holds thousands of companies outside the US across developed and emerging markets. It is the geographic diversifier most US-heavy portfolios are missing.', how: 'What to check: emerging-market weight, withholding-tax drag inside the fund, and currency mix — returns arrive in USD but the underlying FX risks are global.' },
    schd: { lead: 'SCHD screens US dividend payers by yield and quality ratios (debt, ROE, dividend sustainability). The screen tilts it toward value sectors like energy and staples.', how: 'What to check: distribution history (dividends can be cut), sector concentration, and whether market price is at a premium or discount to NAV.' },
    nvda: { lead: 'NVIDIA designs GPUs and AI accelerators; its fortunes are tied to hyperscaler data-center capex. Few stocks in history have repriced this fast in both directions.', how: 'What to check: data-center revenue concentration, customer capex guidance, gross margin sustainability, and export-control exposure — then size it like the satellite it is.' },
    'indonesia-government-bond': { lead: 'An FR bond is a loan to the Republic of Indonesia in rupiah: fixed semiannual coupons and principal at maturity, tradable in the secondary market before then.', how: 'How it works: if you hold to maturity you receive the promised cash flows (in nominal IDR). If you sell early, price is set by prevailing yields — longer tenor means bigger price swings. What to check: coupon, maturity, and clean vs dirty price in the official series terms.' },
    'retail-government-bond': { lead: 'ORI/SR retail bonds bring sovereign bonds to small investors from about Rp1 million, usually with monthly coupons. Offering terms (tradable or not, tenor, coupon) change with each series.', how: 'What to check first in any series prospectus: is it tradable, what is the early-redemption facility (if any), and the exact coupon schedule. Hold-to-maturity thinking applies.' },
    'sukuk-retail-sr': { lead: 'SR sukuk pays fixed imbal hasil funded by returns on underlying state assets (ijara/wakalah structure per prospectus) and can be sold on the secondary market.', how: 'What to check: tradability is an exit option, not a par guarantee — early sale price can be below par. Verify akad, coupon dates, and minimums in the series prospectus.' },
    'sukuk-retail-st': { lead: 'ST sukuk is non-tradable with a floating imbal hasil (BI rate referenced) subject to a guaranteed floor, plus a limited early-redemption facility after about a year.', how: 'What to check: the floor is a minimum, not a fixed rate; early redemption is capped and windowed. This is a hold-to-maturity instrument — only buy with money you will not need mid-tenor.' },
    'corporate-bond': { lead: 'A corporate bond exchanges a promised coupon for credit risk: the issuer may downgrade or default. Yield over government bonds is the market price of that risk.', how: 'What to check: rating (AAA strongest; BBB lowest investment grade; BB and below speculative), tenor vs rating (long + low-rated compounds risk), and the spread over SBN. A high coupon is compensation, not safety.' },
    'term-deposit': { lead: 'A term deposit locks money at a bank for a fixed tenor at a contractual rate. Maturity value is predictable before tax and penalties — if you do not withdraw early.', how: 'What to check: LPS eligibility is conditional — the recorded rate must meet criteria and coverage is capped per depositor per bank (verify current LPS terms; do not assume). Early withdrawal usually forfeits interest.' },
    'money-market-fund': { lead: 'An RDPU pools short-term instruments (deposits, money-market paper) into fund units priced daily. It feels like a savings account but legally it is a fund.', how: 'What to check: expense ratio, portfolio maturity, and settlement time. Remember: fund units are not LPS-guaranteed deposits. Suitable for liquid buffers, not as a guaranteed vault.' },
    'id-bond-fund': { lead: 'An RDPT holds a diversified Indonesian bond portfolio professionally managed, with daily NAV. It spares you picking series and maturities yourself.', how: 'What to check: duration (price sensitivity), gov-vs-corporate mix, credit quality, and fees. NAV falls when yields rise — it is not a deposit substitute.' },
    'idx30-etf': { lead: 'An IDX30-style ETF is a listed basket of 30 liquid Indonesian companies. Unlike an open-end index fund, it trades intraday and its market price can sit above or below NAV.', how: 'What to check: premium/discount to NAV before buying, bid-ask spread, and the 1-lot (100 shares) minimum. Prefer limit orders over market orders in thin moments.' },
    'gold-fund': { lead: 'A gold fund gives gold-price exposure in rupiah without storing bars: your return is spot gold in USD translated to IDR, minus fund costs and tracking difference.', how: 'What to check: how the fund holds gold (physical-backed vs linked), tracking difference vs spot, and expense ratio. Gold can fall for years at a time — there is no coupon cushion.' },
    'physical-gold-bar': { lead: 'Physical gold is the doomsday/diversifier asset: no counterparty, but a certain haircut. You buy at spot plus premium and sell back at a buyback price — that spread is an instant paper loss.', how: 'What to check: premium per gram by size (small bars are far pricier per gram), certified refiner/assayer, and secure storage. Compare total cost vs a gold fund before choosing form over convenience.' },
    'bitcoin-btc': { lead: 'Bitcoin is a scarce-supply digital asset traded 24/7. Its return drivers are liquidity, sentiment, and adoption cycles — there is no cash flow to anchor value.', how: 'What to check first is custody, not price: exchange balances carry counterparty risk; self-custody carries irreversible key-loss risk. Size it as money you can afford to lose entirely.' },
    'ethereum-eth': { lead: 'Ethereum is a programmable settlement network whose asset captures fee/staking economics. It adds protocol and smart-contract risk on top of crypto volatility.', how: 'What to check: custody route, staking lock-ups/slashing if used via services, and protocol upgrade risk. Staking rewards are variable — not interest, and never guaranteed.' },
    'target-retirement-fund': { lead: 'A target-date fund automatically shifts from equity-heavy to bond-heavy as the target year approaches. It is automation, not magic: you still choose the date and pay fees.', how: 'What to check: the actual glidepath (equity % today vs at target year), total fees, and whether the fund targets the retirement date or goes "through" it. Compare against a DIY two-fund mix once a year.' },
    goto: { lead: 'GoTo combines mobility, food delivery, and e-commerce into one super-app group. The investment debate is about the path to sustainable profitability, not current earnings.', how: 'What to check: contribution margin trends per vertical, cash burn vs funding, and competitive intensity. Treat any position as venture-style satellite exposure.' },
    bbri: { lead: 'Bank Rakyat Indonesia is the micro-lending giant: millions of small loans funded by a vast low-cost deposit network. Returns follow credit quality in the smallest businesses.', how: 'What to check: NPL formation in micro segment, loan growth vs funding cost, and dividend payout consistency. State ownership adds a policy dimension.' },
    bmri: { lead: 'Bank Mandiri anchors corporate lending for Indonesia\u2019s largest companies plus growing transaction banking. It is the wholesale counterpart to BBCA\u2019s retail franchise.', how: 'What to check: corporate loan concentration, CASA growth, and fee income from transaction banking. Compare NIM and credit cost against BBCA/BBRI in the annual reports.' },
    tlkm: { lead: 'Telkom is Indonesia\u2019s connectivity incumbent: fiber broadband, mobile via its listed units, and enterprise services. Cash flows resemble infrastructure more than typical stocks.', how: 'What to check: capex intensity per incremental subscriber, competition pricing in mobile, and data-center/enterprise growth vs legacy voice decline.' },
    asii: { lead: 'Astra is a portfolio disguised as a stock: cars, motorcycles, financial services, heavy equipment, plantations, and infrastructure stakes under one management.', how: 'What to check: earnings contribution by segment (what drives this year?), auto financing credit quality, and how much value sits in listed subsidiaries you could buy directly.' },
    unvr: { lead: 'Unilever Indonesia sells household and personal-care staples Indonesians buy weekly. Volume resilience makes earnings steadier — until input inflation squeezes margins.', how: 'What to check: price-vs-volume mix in sales growth, palm/chemical input costs, and distribution reach into modern trade vs traditional stores.' },
    icbp: { lead: 'Indofood CBP is the branded-foods engine (noodles, dairy, snacks) of the Indofood group, with export reach across Asia and Africa.', how: 'What to check: wheat and dairy input costs, FX exposure on imports, and premiumization (higher-price packs) vs downtrading in weak consumer years.' },
    klbf: { lead: 'Kalbe Farma spans prescription pharma, consumer health, nutritionals, and one of Indonesia\u2019s largest distribution networks — healthcare demand that rarely stops.', how: 'What to check: branded vs generic mix, government procurement exposure, and distribution receivable days. Healthcare earnings are steadier, not flat.' },
    antm: { lead: 'Aneka Tambang mines nickel, gold, and bauxite with expanding smelter downstreaming. Its stock price is a levered bet on metal prices plus project delivery.', how: 'What to check: nickel price vs cash cost curve position, smelter ramp-up milestones, and reserve life. Commodity miners must be sized for down cycles.' },
    pgas: { lead: 'Perusahaan Gas Negara transmits and distributes city gas and LNG regasification. Regulated tariffs make it utility-like; gas sourcing makes it commodity-exposed.', how: 'What to check: regulated tariff adjustments, gas supply contracts vs demand, and capex for new infrastructure. Cash conversion matters more than headline growth.' },
    untr: { lead: 'United Tractors distributes Komatsu heavy equipment and runs mining contracting. When coal capex booms, UNTR booms; when miners pause, UNTR pauses.', how: 'What to check: mining contractor backlog, coal price sensitivity of customer capex, and parts/service recurring revenue share.' },
    msft: { lead: 'Microsoft sells the software layer of global business: Windows/Office subscriptions, Azure cloud, and now AI services. Recurring revenue is the core trait.', how: 'What to check: Azure growth vs hyperscaler rivals, AI capex payback, and operating leverage as cloud mix rises. Valuation assumes a lot of this goes right.' },
    aapl: { lead: 'Apple is an installed-base business: iPhones feed high-margin Services (App Store, iCloud, payments) sold to over a billion active devices.', how: 'What to check: iPhone upgrade cycle length, Services growth and gross margin, buyback pace, and supply-chain/geopolitical exposure. The multiple prices perfection.' },
    jpm: { lead: 'JPMorgan is the diversified US banking champion across consumer, wholesale markets, and asset management. Diversification inside one bank is real — but cycles are too.', how: 'What to check: net interest income sensitivity to Fed cuts, credit card charge-offs, and markets revenue variability. Compare ROTCE through a cycle, not a year.' },
    'id-stock-index-fund': { lead: 'An IDX index fund replicates a benchmark (LQ45, IDX30, composite-style) instead of picking stocks. Your return is the market\u2019s return minus a small fee.', how: 'What to check: benchmark definition, tracking difference vs the index, and total expense ratio. Prefer low-cost index over expensive active unless the manager earns it.' },
    'global-stock-fund': { lead: 'A global stock fund wraps world equities into an IDR unit. Underneath, currency risk never disappears — it is just professionally managed around.', how: 'What to check: regional allocation, hedging policy (usually unhedged), fees vs a VOO+VXUS DIY combo, and settlement lags for offshore assets.' },
    'dividend-equity-fund': { lead: 'Dividend funds own habitual payers and pass distributions through (or accumulate them). The yield is a byproduct of stock selection, not a promise.', how: 'What to check: distribution history and coverage (is payout funded by earnings or capital?), sector concentration in banks/utilities, and total return vs plain index.' },
    'us-treasury-etf': { lead: 'A T-bill ETF is near-cash in dollars: short US government paper, tiny price wiggles, yield resets with Fed policy. For IDR spenders the exchange rate is the risk.', how: 'What to check: expense ratio, average maturity (weeks), and your actual goal currency. USD cash for USD goals; IDR money-market for IDR goals — do not mix purposes.' },
    'reit-etf': { lead: 'REIT ETFs own listed landlords: malls, offices, warehouses, apartments. Rents become distributions, but interest rates hit both property values and REIT borrowing costs.', how: 'What to check: occupancy and lease expiry profile, leverage and refinancing walls, and discount/premium to NAV. Rate hikes are this sector\u2019s headwind.' },
    'physical-silver': { lead: 'Silver is half precious metal, half industrial input (solar, electronics). That dual nature makes it jumpier than gold — in both directions.', how: 'What to check: industrial demand vs mine supply balance, gold/silver ratio context, and retail spreads (often wider than gold). Storage per rupiah of value is bulky.' },
    'energy-commodity-proxy': { lead: 'Energy proxies give oil/gas exposure through listed funds rather than barrels. Futures roll mechanics quietly tax returns in contango markets.', how: 'What to check: fund structure (futures vs equities), roll yield history, and expense ratio. You are buying a vehicle, not spot oil — read how it works before sizing.' }
  };
  CORE.forEach(function (c) {
    var extra = CONTENT[c.slug];
    if (extra) { c.lead = extra.lead; c.how = extra.how; }
  });

  /* Deep-dive paragraphs for flagships (mechanics and trade-offs, no price claims). */
  var DEEP = {
    bbca: 'The analytical question for BBCA is never \u201cis it a good bank?\u201d but \u201chow much compounding are you paying for?\u201d Decades of high ROTCE built a premium multiple; owning it is a bet that fee income and low credit costs persist while digital banks attack deposits. The bear case is never fraud — it is multiple compression plus a credit cycle arriving together.',
    voo: 'VOO\u2019s past is dominated by US mega-cap earnings; its future depends on whether equal-weighted America can keep up with cap-weighted America. You are long the winners by construction, and short diversification by weight. For IDR investors, add a second decision: the same portfolio in dollars can gain in USD and lose in rupiah terms in a strong-IDR year.',
    'indonesia-government-bond': 'Think of FR bonds as a yield curve you can hold. Short tenors behave like deposits with tradability; long tenors behave like leveraged duration bets. The coupon is fixed, the principal is sovereign in nominal rupiah, and everything else — inflation, reinvestment, resale price — is your problem to manage around those two anchors.',
    'sukuk-retail-sr': 'SR sukuk separates two decisions beginners often merge: sharia compliance of the structure and market risk of early sale. Held to maturity, cash flows are contractual like any SBN. Sold early, price is whatever the secondary market bids that day — tradability buys optionality, not par protection.',
    'money-market-fund': 'RDPU\u2019s job in a portfolio is boring by design: park money for near-term needs while earning a money-market yield net of fees. The failure mode is category confusion — treating fund units as insured deposits, or reaching into longer bonds for extra yield with emergency money. Boring is the feature.',
    'idx30-etf': 'The IDX30 concentrates Indonesia into its 30 most liquid names — which means banks and big caps dominate, and the index inherits their political and rate sensitivities. It is the Indonesian market in miniature, including miniature-turned-large single-stock weights. Premium/discount discipline matters more here than in deeply liquid US ETFs.',
    'physical-gold-bar': 'Physical gold\u2019s return is spot price in rupiah minus every friction you paid to own it: premium, spread, storage, insurance. Small bars maximize friction per gram. The honest comparison is never \u201cgold vs cash\u201d but total cost of this form vs a gold fund, held for your actual horizon.',
    'bitcoin-btc': 'Bitcoin has no cash flows to discount, so valuation is a liquidity and adoption narrative that reprices violently. Custody choice is the real product decision: exchange convenience carries counterparty risk; self-custody carries irreversible operational risk. Position sizing is the entire risk management system.',
    nvda: 'NVIDIA\u2019s equity story compresses three bets into one multiple: data-center capex keeps growing, share links (GPU + software) keep pricing power, and margins stay elite against AMD/ASIC competition. Any one failing re-rates the stock violently — which is why the same ticker appears in both \u201cquality compounder\u201d and \u201cspeculative satellite\u201d conversations.',
    goto: 'GoTo is a cash-flow transition story: subsidies built scale; take-rate and fintech attach must now convert scale into contribution margin. The questions that matter are unit economics per order and funding runway, not downloads or GMV headlines. That is venture math inside a listed wrapper — size accordingly.',
    'target-retirement-fund': 'A glidepath is an opinion about sequence risk: the closer retirement, the less a crash matters and the more it hurts. Target-date funds mechanize that opinion. Your job is checking the opinion\u2019s shape (aggressive vs conservative glide), the fee for mechanization, and whether the date on the fund matches your actual retirement date.',
    'term-deposit': 'A term deposit trades flexibility for a contractual rate. The two ways beginners lose money here are breaking tenor early (penalty/clawback) and assuming guarantee coverage that rate criteria voided. Read the LPS conditions as part of the product, not fine print — for deposits, eligibility *is* the safety feature.',
    msft: 'Microsoft\u2019s investment debate is about monetizing AI capex through Azure and Copilot without crushing margins. The stock embeds enormous expectations: any guidance wobble reprices it like a growth stock, while the subscription base cushions like a compounder. Watch segment disclosure changes — they reveal where AI money actually lands.',
    aapl: 'Apple\u2019s moat is switching costs across a billion-device installed base, monetized increasingly through Services. The debate is saturation: iPhone replacement cycles lengthen while Services growth must carry the multiple. Buybacks shrink the share count relentlessly, so per-share compounding can persist even when unit growth slows.',
    jpm: 'JPMorgan is the diversified-banking archetype: consumer, wholesale, markets, and asset management smoothing each other across cycles. The analytical task is segment ROTCE through a full credit cycle, not peak-year earnings. Its scale in payments and deposits is a structural advantage that smaller banks cannot replicate quickly.',
    qqq: 'QQQ is not \u201cthe US market\u201d — it is the Nasdaq-100\u2019s growth tilt with financials excluded and mega-cap tech dominant. Comparing QQQ to VOO is comparing concentration choices, not stock-picking skill. Drawdowns arrive faster, recoveries historically have too; position sizing should reflect both halves of that sentence.',
    vxus: 'VXUS is the missing diversifier for US-only portfolios: Japan, Europe, China, and emerging markets in one wash. Its long stretches of underperformance vs US stocks are exactly why it works — diversification pays in the regimes where US leadership breaks. Withholding taxes inside the fund are a quiet, permanent drag worth understanding.',
    schd: 'SCHD\u2019s dividend screen tilts toward profitable value sectors (energy, staples, industrials) and away from unprofitable growth. Income is the byproduct; total return is the product. Watch payout sustainability screens vs headline yield — the highest yielders are often value traps the quality screen exists to avoid.',
    bbri: 'BBRI is a bet on Indonesia\u2019s informal economy formalizing through one lender\u2019s rails. Micro margins are fat but credit costs follow household cash flows with a lag, and state ownership adds a policy layer to every decision. The dividend is generous precisely because the market prices the credit cycle honestly.',
    tlkm: 'Telkom\u2019s equity story is converting a legacy fixed-line monopoly into fiber, mobile, and enterprise cash flows while the state remains controlling shareholder. Capex intensity is the swing factor: broadband investment depresses free cash flow for years before monetizing. Towers and data centers are where the incremental value hides.',
    asii: 'Astra\u2019s conglomerate discount is the debate: sum-of-the-parts (autos, finance, heavy equipment, plantations, infrastructure stakes) versus the traded price. Segment earnings rotate — autos one cycle, coal equipment the next — making consolidated growth look smoother than any part. Governance and capital allocation at the parent decide whether the discount earns its keep.',
    unvr: 'Unilever Indonesia sells necessities at premium brand margins, which makes it a purchasing-power proxy for Indonesian consumers. When wallets tighten, volumes fall before prices do; when input costs spike, margins absorb the shock first. Watch the price-vs-volume split — it tells you whether growth is real or inflation in disguise.',
    antm: 'ANTM is a levered play on nickel and gold with smelter downstreaming as the value-creation claim. Reserve quality, ore grade, and project capex overruns decide whether a commodity rally becomes free cash flow or just revenue. State ownership aligns it with downstreaming policy — and ties its capex to national priorities.',
    klbf: 'Kalbe blends three businesses: branded prescription pharma (steady, regulated), consumer health (brand-driven), and distribution (scale-driven, thin margin). The mix dampens cycles but caps excitement. Receivables and inventory discipline in distribution are the operational tell — growth bought with working capital is not growth.',
    bmri: 'Bank Mandiri\u2019s debate is concentration quality: large corporate exposures, state-linked borrowers, and lumpy treasury income vs a genuinely improving retail/digital franchise. Through-cycle credit cost in commodity-linked lending is the number that decides whether the premium multiple is earned or merely inherited from the state-bank halo.',
    icbp: 'ICBP is a volume compounder in a low-growth staple: noodles penetrate every income level, which caps both downside and upside. The margin story is wheat and FX; the growth story is adjacencies (dairy, snacks, overseas plants). Premiumization within noodles matters more than headline tonnage.',
    pgas: 'PGAS sits between regulated tariffs and market-priced gas supply — a spread business wearing a utility costume. Volume growth from new pipelines and LNG regasification competes with legacy distribution decline. Cash conversion and capex discipline separate a utility-like compounder from a project story.',
    untr: 'UNTR monetizes other miners\u2019 capex: equipment sales upfront, parts and contracting as the annuity. Its earnings therefore lead mining sentiment by a quarter and lag coal prices by a contract cycle. The Komatsu ecosystem and Pama contracting quality are the moats; coal price is the weather.',
    'id-bond-fund': 'An Indonesia bond fund\u2019s return is mostly duration: when Bank Indonesia cuts, NAVs jump; when it hikes, they sag. Duration, credit mix (sovereign vs corporate), and fees explain nearly all dispersion between funds. Chasing last year\u2019s best-performing bond fund is chasing last year\u2019s rate path.',
    'dividend-equity-fund': 'Dividend funds sell regularity, but distributions are managed by company boards, not promises. The right lens is total return plus payout coverage from earnings — a high yield funded by asset sales is borrowing from tomorrow. Sector concentration (banks, utilities, telecom) is the hidden risk in the income stream.',
    'us-treasury-etf': 'A T-bill ETF is dollar cash with a ticker. In USD it is nearly boring by design; translated to rupiah it becomes a currency position with a bond attached. The only sound use case is matching USD liabilities or spending — holding it as an IDR savings substitute imports FX volatility for no IDR purpose.',
    'reit-etf': 'REITs convert property leases into listed equity — with equity volatility glued on top. Rates drive both sides: discount rates for property values and borrowing costs for landlords. Occupancy and lease expiry explain the next two years; cap-rate shifts explain the next five.',
    'sukuk-retail-st': 'ST sukuk trades liquidity for a floored floating return: you cannot sell it, you can only redeem early within rules after year one. That lock-in is the product. Investors who might need the money mid-tenor should choose SR (tradable) or deposits instead — the floor pays you for a commitment you must honor.',
    'physical-silver': 'Silver is gold\u2019s volatile industrial cousin: solar and electronics demand on one side, mine supply and speculation on the other. Retail spreads and storage bulk per unit value make small holdings especially inefficient. It diversifies differently than gold precisely because it misbehaves differently.'
  };
  CORE.forEach(function (c) { if (DEEP[c.slug]) c.deep = DEEP[c.slug]; });

  /* Verified official sources — only URLs fetched successfully on the recorded date
     (plus IDX recorded as bot-blocked). Never pattern-generate per-ticker URLs. */
  var SRC = function (label, url, kind, status) { return { label: label, url: url, kind: kind, status: status || 'live', verified: '2026-12-14' }; };
  var SOURCES = {
    aapl: [SRC('Apple Investor Relations', 'https://www.apple.com/investor/', 'issuer-IR')],
    msft: [SRC('Microsoft Investor Relations', 'https://www.microsoft.com/en-us/Investor', 'issuer-IR')],
    amzn: [SRC('Amazon Investor Relations', 'https://ir.aboutamazon.com/', 'issuer-IR')],
    googl: [SRC('Alphabet Investor Relations', 'https://abc.xyz/investor/', 'issuer-IR')],
    nvda: [SRC('NVIDIA Investor Relations', 'https://investor.nvidia.com/', 'issuer-IR')]
  };
  var IDX_SRC = SRC('Indonesia Stock Exchange (IDX)', 'https://www.idx.co.id/', 'exchange', 'blocked');
  var OJK_SRC = SRC('OJK — Financial Services Authority', 'https://www.ojk.go.id/', 'regulator');

  /* ---- Additional curated stocks (concise core articles, sector-templated) ---- */
  var IDX_EXTRA = [
    ['BBNI', 'Bank Negara Indonesia', 'Financials · Banks', 3, 0.27, 0.11], ['BBTN', 'Bank Tabungan Negara', 'Financials · Banks', 3, 0.30, 0.11],
    ['BRIS', 'Bank Syariah Indonesia', 'Financials · Islamic Banks', 3, 0.28, 0.11], ['ISAT', 'Indosat Ooredoo Hutchison', 'Communication Services · Telecom', 3, 0.30, 0.10],
    ['GGRM', 'Gudang Garam', 'Consumer Staples · Tobacco', 3, 0.32, 0.09], ['HMSP', 'HM Sampoerna', 'Consumer Staples · Tobacco', 3, 0.28, 0.09],
    ['INDF', 'Indofood Sukses Makmur', 'Consumer Staples · Food', 2, 0.22, 0.09], ['SMGR', 'Semen Indonesia', 'Industrials · Cement', 3, 0.30, 0.09],
    ['ADRO', 'Alamtri Resources (Adaro)', 'Energy · Coal Mining', 4, 0.38, 0.10], ['PTBA', 'Bukit Asam', 'Energy · Coal Mining', 3, 0.32, 0.10],
    ['INCO', 'Vale Indonesia', 'Materials · Nickel Mining', 4, 0.35, 0.10], ['MDKA', 'Merdeka Copper Gold', 'Materials · Mining', 4, 0.38, 0.10],
    ['AMMN', 'Amman Mineral Internasional', 'Materials · Copper/Gold Mining', 5, 0.45, 0.10], ['PWON', 'Pakuwon Jati', 'Real Estate · Property', 3, 0.30, 0.09],
    ['SMRA', 'Summarecon Agung', 'Real Estate · Property', 4, 0.35, 0.09], ['JSMR', 'Jasa Marga', 'Industrials · Toll Roads', 3, 0.25, 0.09],
    ['TBIG', 'Tower Bersama Infrastructure', 'Communication Services · Telecom Towers', 3, 0.25, 0.09], ['TOWR', 'Sarana Menara Nusantara', 'Communication Services · Telecom Towers', 3, 0.25, 0.09],
    ['BRPT', 'Barito Pacific', 'Industrials · Conglomerate', 5, 0.50, 0.10], ['AUTO', 'Astra Otoparts', 'Industrials · Auto Parts', 3, 0.30, 0.10],
    ['CPIN', 'Charoen Pokphand Indonesia', 'Consumer Staples · Poultry/Feed', 3, 0.30, 0.10],
    ['AMRT', 'Sumber Alfaria Trijaya', 'Consumer Staples · Minimarkets', 3, 0.28, 0.09], ['MYOR', 'Mayora Indah', 'Consumer Staples · Packaged Food', 2, 0.24, 0.09],
    ['SIDO', 'Industri Jamu Sido Muncul', 'Consumer Staples · Herbal/Healthcare', 2, 0.22, 0.09], ['MAPI', 'Mitra Adiperkasa', 'Consumer Discretionary · Specialty Retail', 3, 0.30, 0.10],
    ['ACES', 'Ace Hardware Indonesia', 'Consumer Discretionary · Home Retail', 3, 0.28, 0.10], ['INTP', 'Indocement Tunggal Prakasa', 'Industrials · Cement', 3, 0.28, 0.09],
    ['INKP', 'Indah Kiat Pulp & Paper', 'Materials · Pulp & Paper', 3, 0.32, 0.10], ['MEDC', 'Medco Energi Internasional', 'Energy · Oil & Gas', 3, 0.30, 0.10],
    ['BYAN', 'Bayan Resources', 'Energy · Coal', 4, 0.38, 0.10], ['ITMG', 'Indo Tambangraya Megah', 'Energy · Coal', 3, 0.32, 0.10],
    ['BSDE', 'Bumi Serpong Damai', 'Real Estate · Township Developer', 3, 0.30, 0.09], ['PANI', 'Pantai Indah Kapuk Dua', 'Real Estate · Large Township', 5, 0.50, 0.10],
    ['BDMN', 'Bank Danamon Indonesia', 'Financials · Banks', 3, 0.27, 0.11], ['BNGA', 'Bank CIMB Niaga', 'Financials · Banks', 3, 0.26, 0.11],
    ['EXCL', 'XLSMART Telecom Sejahtera', 'Communication Services · Telecom', 3, 0.30, 0.10],
    ['BJBR', 'Bank BJB', 'Financials · Regional Banks', 3, 0.30, 0.10], ['BJTM', 'Bank Jatim', 'Financials · Regional Banks', 3, 0.28, 0.10],
    ['BNLI', 'Bank Permata', 'Financials · Banks', 3, 0.28, 0.11], ['NISP', 'Bank OCBC NISP', 'Financials · Banks', 3, 0.26, 0.11],
    ['MEGA', 'Bank Mega', 'Financials · Banks', 3, 0.30, 0.10], ['ARTO', 'Bank Jago', 'Financials · Digital Banks', 4, 0.40, 0.10],
    ['AMAR', 'Bank Amar Indonesia', 'Financials · Digital Banks', 4, 0.42, 0.10], ['TINS', 'Timah', 'Materials · Tin Mining', 3, 0.34, 0.10],
    ['BUMI', 'Bumi Resources', 'Energy · Coal', 4, 0.42, 0.10], ['HRUM', 'Harum Energy', 'Energy · Coal', 3, 0.34, 0.10],
    ['INDY', 'Indika Energy', 'Energy · Diversified Energy', 3, 0.32, 0.10], ['DSSA', 'Dian Swastatika Sentosa', 'Energy · Coal/Utilities', 4, 0.40, 0.10],
    ['MIDI', 'Midi Utama Indonesia (Alfamidi)', 'Consumer Staples · Minimarkets', 3, 0.28, 0.09], ['SCMA', 'Surya Citra Media', 'Communication Services · Media', 3, 0.30, 0.09],
    ['MNCN', 'Media Nusantara Citra', 'Communication Services · Media', 4, 0.38, 0.10], ['BIRD', 'Blue Bird', 'Consumer Discretionary · Transportation/Taxi', 3, 0.26, 0.09],
    ['ASSA', 'Adi Sarana Armada', 'Industrials · Vehicle Rental/Services', 3, 0.30, 0.10], ['KAEF', 'Kimia Farma', 'Healthcare · Pharmaceuticals', 3, 0.32, 0.09],
    ['INAF', 'Indofarma', 'Healthcare · Pharmaceuticals', 4, 0.40, 0.09], ['HEAL', 'Medikaloka Hermina', 'Healthcare · Hospitals', 3, 0.28, 0.09],
    ['HEXA', 'Hexindo Adiperkasa', 'Industrials · Heavy Equipment', 3, 0.30, 0.10], ['GJTL', 'Gajah Tunggal', 'Consumer Discretionary · Tires/Auto Parts', 3, 0.30, 0.09],
    ['JRPT', 'Jaya Real Property', 'Real Estate · Property', 3, 0.28, 0.09], ['MTLA', 'Intiland Development', 'Real Estate · Property', 3, 0.30, 0.09],
    ['SSIA', 'Surya Semesta Internusa', 'Real Estate · Industrial Estates', 3, 0.32, 0.09], ['ADHI', 'Adhi Karya', 'Industrials · Construction', 4, 0.38, 0.09],
    ['PTPP', 'PP (Persero)', 'Industrials · Construction', 4, 0.38, 0.09], ['WIKA', 'Wijaya Karya', 'Industrials · Construction', 4, 0.40, 0.09],
    ['BEST', 'Bekasi Fajar Industrial Estate', 'Real Estate · Industrial Estates', 3, 0.30, 0.09], ['EMTK', 'Elang Mahkota Teknologi', 'Technology · Holdings/Media', 4, 0.40, 0.10],
    ['AGII', 'Aneka Gas Industri', 'Industrials · Industrial Gases', 3, 0.28, 0.09], ['AKRA', 'Akr Corporindo', 'Energy · Fuel Distribution', 3, 0.28, 0.09],
    ['ASGR', 'Astra Graphia', 'Technology · IT Services', 3, 0.30, 0.09], ['BMTR', 'Global Mediacom', 'Communication Services · Media', 4, 0.38, 0.09],
    ['BULL', 'Buana Lintas Samudera', 'Industrials · Shipping', 4, 0.38, 0.09], ['CSAP', 'Catur Sentosa Adiprana', 'Consumer Discretionary · Building Materials', 3, 0.30, 0.09],
    ['DMAS', 'Puradelta Lestari', 'Real Estate · Industrial Estates', 3, 0.30, 0.09], ['ELSA', 'Elnusa', 'Energy · Oilfield Services', 3, 0.30, 0.09],
    ['ENRG', 'Energi Mega Persada', 'Energy · Oil & Gas', 4, 0.38, 0.09], ['ESSA', 'Essa Industries (Surya Esa Perkasa)', 'Materials · Chemicals/LPG', 3, 0.32, 0.09],
    ['FAST', 'Indomarco Prismatama (Fast Food Indonesia)', 'Consumer Discretionary · Restaurants', 3, 0.28, 0.09], ['FILM', 'MD Pictures', 'Communication Services · Film', 4, 0.38, 0.09],
    ['HERO', 'Hero Supermarket', 'Consumer Staples · Supermarkets', 3, 0.26, 0.08], ['KINO', 'Kino Indonesia', 'Consumer Staples · Personal/Home Care', 3, 0.28, 0.09],
    ['KPIG', 'MNC Land', 'Real Estate · Property', 4, 0.36, 0.09], ['LPPF', 'Matahari Department Store', 'Consumer Discretionary · Department Stores', 3, 0.30, 0.09],
    ['MAIN', 'Malindo Feedmill', 'Consumer Staples · Animal Feed/Poultry', 3, 0.30, 0.09], ['MAPA', 'Map Aktif Adiperkasa', 'Consumer Discretionary · Sports Retail', 3, 0.28, 0.09],
    ['MLBI', 'Multi Bintang Indonesia', 'Consumer Staples · Beverages', 3, 0.28, 0.09], ['MSIN', 'MNC Digital Entertainment', 'Communication Services · Media/Digital', 4, 0.40, 0.09],
    ['NFCX', 'M Cash Integrasi', 'Technology · Digital Services', 4, 0.42, 0.09], ['NRCA', 'Nusa Raya Cipta', 'Industrials · Construction', 4, 0.36, 0.09],
    ['PANR', 'Panorama Sentrawisata', 'Consumer Discretionary · Travel', 4, 0.38, 0.09], ['PBID', 'Panca Budi Idaman', 'Materials · Plastic Packaging', 3, 0.28, 0.08],
    ['PLIN', 'Plaza Indonesia Realty', 'Real Estate · Malls/Offices', 3, 0.26, 0.08], ['POWR', 'Cikarang Listrindo', 'Utilities · Power', 3, 0.28, 0.09],
    ['PRAS', 'Prima Alloy Steel', 'Industrials · Metal Components', 3, 0.32, 0.09], ['PSAB', 'J Resources Asia Pasifik', 'Materials · Gold Mining', 4, 0.38, 0.10],
    ['RAJA', 'Rukun Raharja', 'Energy · Gas', 3, 0.30, 0.09], ['RALS', 'Ramayana Lestari Sentosa', 'Consumer Discretionary · Department Stores', 3, 0.28, 0.08],
    ['ROTI', 'Nippon Indosari Corpindo', 'Consumer Staples · Bakery', 3, 0.26, 0.08], ['SDRA', 'Sekar Laut', 'Consumer Staples · Packaged Food', 3, 0.30, 0.09],
    ['SGRO', 'Sampoerna Agro', 'Consumer Staples · Palm Oil', 3, 0.28, 0.09], ['SIMP', 'Salim Ivomas Pratama', 'Consumer Staples · Palm Oil', 3, 0.28, 0.09],
    ['SMAR', 'Smart Tbk', 'Consumer Staples · Palm Oil', 3, 0.28, 0.09], ['SUPR', 'Solusi Tunas Pratama', 'Communication Services · Telecom Towers', 3, 0.26, 0.09],
    ['TCID', 'Mandom Indonesia', 'Consumer Staples · Cosmetics', 3, 0.26, 0.08], ['TKIM', 'Pabrik Kertas Tjiwi Kimia', 'Materials · Pulp & Paper', 3, 0.32, 0.10],
    ['ULTJ', 'Ultra Jaya Milk', 'Consumer Staples · Dairy/Beverages', 3, 0.26, 0.09], ['UNIC', 'Unggul Indah Cahaya Kimia', 'Materials · Chemicals', 3, 0.30, 0.09],
    ['WEGE', 'Wijaya Karya Bangunan Gedung', 'Industrials · Construction', 4, 0.38, 0.09], ['WINS', 'Wintermar Offshore Marine', 'Energy · Offshore Services', 4, 0.40, 0.09],
    ['WOOD', 'Integra Indocabinet', 'Consumer Discretionary · Furniture', 3, 0.30, 0.09], ['WSKT', 'Waskita Karya', 'Industrials · Construction', 5, 0.45, 0.08],
    ['ZINC', 'Kapuas Prima Coal', 'Energy · Coal Mining', 4, 0.40, 0.09]
  ];
  var US_EXTRA = [
    ['AMZN', 'Amazon.com', 'Consumer Discretionary · E-commerce/Cloud', 3, 0.28, 0.10], ['GOOGL', 'Alphabet', 'Technology · Search/Cloud', 3, 0.26, 0.10],
    ['META', 'Meta Platforms', 'Technology · Social Media', 4, 0.32, 0.10], ['TSLA', 'Tesla', 'Consumer Discretionary · EVs', 5, 0.55, 0.10],
    ['AVGO', 'Broadcom', 'Technology · Semiconductors', 4, 0.35, 0.11], ['AMD', 'Advanced Micro Devices', 'Technology · Semiconductors', 4, 0.42, 0.11],
    ['NFLX', 'Netflix', 'Communication Services · Streaming', 3, 0.28, 0.10], ['COST', 'Costco', 'Consumer Staples · Warehouse Retail', 2, 0.18, 0.09],
    ['WMT', 'Walmart', 'Consumer Staples · Retail', 2, 0.17, 0.09], ['V', 'Visa', 'Financials · Payments', 2, 0.18, 0.10],
    ['MA', 'Mastercard', 'Financials · Payments', 2, 0.18, 0.10], ['UNH', 'UnitedHealth Group', 'Healthcare · Managed Care', 3, 0.24, 0.10],
    ['LLY', 'Eli Lilly', 'Healthcare · Pharmaceuticals', 3, 0.26, 0.10], ['HD', 'Home Depot', 'Consumer Discretionary · Home Retail', 3, 0.24, 0.09],
    ['BRK.B', 'Berkshire Hathaway Class B', 'Financials · Conglomerate/Insurance', 2, 0.17, 0.09], ['JNJ', 'Johnson & Johnson', 'Healthcare · Pharmaceuticals', 2, 0.16, 0.08],
    ['PG', 'Procter & Gamble', 'Consumer Staples · Household', 2, 0.15, 0.08], ['XOM', 'Exxon Mobil', 'Energy · Oil & Gas', 3, 0.25, 0.09],
    ['TSM', 'Taiwan Semiconductor (TSMC ADR)', 'Technology · Semiconductors', 4, 0.35, 0.11], ['ASML', 'ASML Holding (ADR)', 'Technology · Semiconductor Equipment', 4, 0.33, 0.11],
    ['AXP', 'American Express', 'Financials · Payments', 2, 0.20, 0.10], ['BAC', 'Bank of America', 'Financials · Banks', 3, 0.24, 0.10],
    ['WFC', 'Wells Fargo', 'Financials · Banks', 3, 0.24, 0.10], ['C', 'Citigroup', 'Financials · Banks', 4, 0.28, 0.10],
    ['GS', 'Goldman Sachs', 'Financials · Investment Banks', 4, 0.26, 0.10], ['MS', 'Morgan Stanley', 'Financials · Investment Banks', 3, 0.24, 0.10],
    ['SCHW', 'Charles Schwab', 'Financials · Brokerage/Wealth', 3, 0.22, 0.10], ['BLK', 'BlackRock', 'Financials · Asset Management', 3, 0.20, 0.10],
    ['PFE', 'Pfizer', 'Healthcare · Pharmaceuticals', 3, 0.22, 0.08], ['ABT', 'Abbott Laboratories', 'Healthcare · Medical Products', 2, 0.17, 0.08],
    ['MRK', 'Merck', 'Healthcare · Pharmaceuticals', 3, 0.20, 0.09], ['AMGN', 'Amgen', 'Healthcare · Biotechnology', 3, 0.22, 0.09],
    ['GILD', 'Gilead Sciences', 'Healthcare · Biotechnology', 3, 0.24, 0.09], ['UNP', 'Union Pacific', 'Industrials · Railroads', 2, 0.18, 0.09],
    ['CAT', 'Caterpillar', 'Industrials · Machinery', 3, 0.24, 0.10], ['DE', 'Deere & Company', 'Industrials · Agricultural Machinery', 3, 0.24, 0.09],
    ['HON', 'Honeywell International', 'Industrials · Conglomerate', 3, 0.20, 0.09], ['RTX', 'RTX Corporation', 'Industrials · Aerospace/Defense', 3, 0.22, 0.09],
    ['LMT', 'Lockheed Martin', 'Industrials · Defense', 3, 0.20, 0.09], ['BA', 'Boeing', 'Industrials · Aerospace', 4, 0.30, 0.09],
    ['GE', 'GE Aerospace', 'Industrials · Aerospace', 3, 0.24, 0.10], ['MMM', '3M', 'Industrials · Conglomerate', 3, 0.20, 0.08],
    ['EMR', 'Emerson Electric', 'Industrials · Automation', 2, 0.18, 0.09], ['ETN', 'Eaton', 'Industrials · Electrical Equipment', 3, 0.20, 0.10],
    ['SHW', 'Sherwin-Williams', 'Consumer Discretionary · Paint & Coatings', 2, 0.17, 0.09], ['LIN', 'Linde', 'Materials · Industrial Gases', 2, 0.16, 0.08],
    ['NEE', 'NextEra Energy', 'Utilities · Renewable Utilities', 3, 0.22, 0.08], ['SO', 'Southern Company', 'Utilities · Electric', 2, 0.15, 0.07],
    ['DUK', 'Duke Energy', 'Utilities · Electric', 2, 0.15, 0.07], ['AEP', 'American Electric Power', 'Utilities · Electric', 2, 0.16, 0.07],
    ['EXC', 'Exelon', 'Utilities · Electric', 3, 0.20, 0.08], ['SBUX', 'Starbucks', 'Consumer Discretionary · Restaurants', 3, 0.22, 0.09],
    ['MCD', "McDonald's", 'Consumer Discretionary · Restaurants', 2, 0.16, 0.08], ['NKE', 'Nike', 'Consumer Discretionary · Apparel', 3, 0.24, 0.08],
    ['BKNG', 'Booking Holdings', 'Consumer Discretionary · Travel', 3, 0.24, 0.10], ['ABNB', 'Airbnb', 'Consumer Discretionary · Travel/Tech', 4, 0.32, 0.10],
    ['UBER', 'Uber Technologies', 'Technology · Ride-hailing/Delivery', 4, 0.34, 0.10], ['DASH', 'DoorDash', 'Consumer Discretionary · Food Delivery', 4, 0.38, 0.10],
    ['SNOW', 'Snowflake', 'Technology · Cloud Data', 4, 0.40, 0.10], ['PLTR', 'Palantir Technologies', 'Technology · AI/Data', 5, 0.50, 0.10],
    ['CRWD', 'CrowdStrike', 'Technology · Cybersecurity', 4, 0.36, 0.10], ['PANW', 'Palo Alto Networks', 'Technology · Cybersecurity', 3, 0.28, 0.10],
    ['NET', 'Cloudflare', 'Technology · Cloud/Edge', 4, 0.38, 0.10], ['DDOG', 'Datadog', 'Technology · Cloud Monitoring', 4, 0.34, 0.10],
    ['CRM', 'Salesforce', 'Technology · Enterprise Software', 3, 0.24, 0.10], ['ADBE', 'Adobe', 'Technology · Creative/AI Software', 3, 0.24, 0.10],
    ['INTU', 'Intuit', 'Technology · Financial Software', 3, 0.22, 0.10], ['ISRG', 'Intuitive Surgical', 'Healthcare · Medical Devices', 3, 0.22, 0.10],
    ['REGN', 'Regeneron Pharmaceuticals', 'Healthcare · Biotechnology', 3, 0.24, 0.09], ['VRTX', 'Vertex Pharmaceuticals', 'Healthcare · Biotechnology', 3, 0.20, 0.09],
    ['BIIB', 'Biogen', 'Healthcare · Biotechnology', 4, 0.28, 0.08], ['MRNA', 'Moderna', 'Healthcare · Biotechnology', 5, 0.45, 0.08],
    ['CVX', 'Chevron', 'Energy · Oil & Gas', 3, 0.24, 0.09], ['COP', 'ConocoPhillips', 'Energy · Oil & Gas E&P', 3, 0.26, 0.09],
    ['SLB', 'SLB (Schlumberger)', 'Energy · Oilfield Services', 3, 0.28, 0.09], ['EOG', 'EOG Resources', 'Energy · Oil & Gas E&P', 3, 0.26, 0.09],
    ['WMB', 'Williams Companies', 'Energy · Midstream Gas', 3, 0.24, 0.08], ['KMI', 'Kinder Morgan', 'Energy · Midstream', 2, 0.18, 0.07],
    ['HAL', 'Halliburton', 'Energy · Oilfield Services', 4, 0.32, 0.09],
    ['KO', 'Coca-Cola', 'Consumer Staples · Beverages', 2, 0.15, 0.08], ['PEP', 'PepsiCo', 'Consumer Staples · Beverages', 2, 0.16, 0.08],
    ['DIS', 'Walt Disney', 'Communication Services · Entertainment', 3, 0.24, 0.09], ['CSCO', 'Cisco Systems', 'Technology · Networking', 3, 0.22, 0.09],
    ['IBM', 'IBM', 'Technology · Enterprise IT', 3, 0.22, 0.09], ['ORCL', 'Oracle', 'Technology · Enterprise Software/Cloud', 3, 0.26, 0.10],
    ['QCOM', 'Qualcomm', 'Technology · Semiconductors', 3, 0.28, 0.10], ['TXN', 'Texas Instruments', 'Technology · Semiconductors', 3, 0.24, 0.10],
    ['AVB', 'AvalonBay Communities', 'Real Estate · Apartments', 3, 0.20, 0.08], ['BAX', 'Baxter International', 'Healthcare · Medical Products', 3, 0.20, 0.08],
    ['BDX', 'Becton Dickinson', 'Healthcare · Medical Products', 2, 0.17, 0.08], ['BK', 'Bank of New York Mellon', 'Financials · Banks/Custody', 3, 0.20, 0.09],
    ['CB', 'Chubb', 'Financials · Insurance', 2, 0.18, 0.09], ['CDNS', 'Cadence Design Systems', 'Technology · Chip Design Software', 3, 0.26, 0.10],
    ['CEG', 'Constellation Energy', 'Utilities · Power', 3, 0.26, 0.09], ['CHRW', 'C.H. Robinson', 'Industrials · Freight/Logistics', 3, 0.24, 0.08],
    ['CHTR', 'Charter Communications', 'Communication Services · Cable', 3, 0.26, 0.09], ['CI', 'Cigna Group', 'Healthcare · Insurance/Pharmacy', 3, 0.20, 0.09],
    ['CLX', 'Clorox', 'Consumer Staples · Household Products', 2, 0.16, 0.07], ['CMS', 'CMS Energy', 'Utilities · Electric/Gas', 2, 0.16, 0.07],
    ['CNC', 'Centene', 'Healthcare · Managed Care', 3, 0.24, 0.09], ['CPRT', 'Copart', 'Industrials · Vehicle Auctions', 3, 0.22, 0.10],
    ['CSX', 'CSX Corporation', 'Industrials · Railroads', 3, 0.20, 0.09], ['CVS', 'CVS Health', 'Healthcare · Pharmacy/Insurance', 3, 0.20, 0.08],
    ['D', 'Dominion Energy', 'Utilities · Electric/Gas', 3, 0.20, 0.07], ['DD', 'DuPont de Nemours', 'Materials · Specialty Chemicals', 3, 0.22, 0.08],
    ['DG', 'Dollar General', 'Consumer Staples · Discount Retail', 3, 0.24, 0.08], ['DHR', 'Danaher', 'Healthcare · Life Sciences/Diagnostics', 3, 0.20, 0.09],
    ['DLTR', 'Dollar Tree', 'Consumer Staples · Discount Retail', 3, 0.24, 0.08], ['DTE', 'DTE Energy', 'Utilities · Electric/Gas', 2, 0.16, 0.07],
    ['DVN', 'Devon Energy', 'Energy · Oil & Gas E&P', 3, 0.28, 0.09], ['EA', 'Electronic Arts', 'Technology · Video Games', 3, 0.24, 0.09],
    ['EBAY', 'eBay', 'Consumer Discretionary · E-commerce', 3, 0.24, 0.09], ['ECL', 'Ecolab', 'Materials · Water/Hygiene Chemicals', 2, 0.17, 0.09],
    ['ED', 'Consolidated Edison', 'Utilities · Electric/Gas', 2, 0.15, 0.07], ['EFX', 'Equifax', 'Industrials · Credit Data', 3, 0.22, 0.09],
    ['EL', 'Estée Lauder', 'Consumer Staples · Cosmetics', 3, 0.22, 0.08], ['F', 'Ford Motor', 'Consumer Discretionary · Autos', 4, 0.30, 0.08],
    ['FAST', 'Fastenal', 'Industrials · Distribution', 3, 0.22, 0.09], ['FDX', 'FedEx', 'Industrials · Logistics', 3, 0.24, 0.09],
    ['FE', 'FirstEnergy', 'Utilities · Electric', 3, 0.20, 0.07], ['GD', 'General Dynamics', 'Industrials · Defense', 3, 0.20, 0.09],
    ['GIS', 'General Mills', 'Consumer Staples · Packaged Food', 2, 0.16, 0.07], ['GM', 'General Motors', 'Consumer Discretionary · Autos', 4, 0.30, 0.09],
    ['HCA', 'HCA Healthcare', 'Healthcare · Hospitals', 3, 0.22, 0.09], ['HLT', 'Hilton Worldwide', 'Consumer Discretionary · Hotels', 3, 0.24, 0.09],
    ['HSY', 'Hershey', 'Consumer Staples · Chocolate/Confectionery', 2, 0.18, 0.08], ['ICE', 'Intercontinental Exchange', 'Financials · Exchanges/Data', 3, 0.20, 0.10],
    ['ITW', 'Illinois Tool Works', 'Industrials · Machinery', 2, 0.18, 0.09], ['JCI', 'Johnson Controls', 'Industrials · Building Equipment', 3, 0.22, 0.09],
    ['KDP', 'Keurig Dr Pepper', 'Consumer Staples · Beverages', 2, 0.17, 0.08], ['KMB', 'Kimberly-Clark', 'Consumer Staples · Household Products', 2, 0.15, 0.07],
    ['KR', 'Kroger', 'Consumer Staples · Supermarkets', 2, 0.17, 0.08], ['LUV', 'Southwest Airlines', 'Industrials · Airlines', 4, 0.30, 0.08],
    ['MAR', 'Marriott International', 'Consumer Discretionary · Hotels', 3, 0.24, 0.09], ['MCK', 'McKesson', 'Healthcare · Drug Distribution', 3, 0.20, 0.09],
    ['MET', 'MetLife', 'Financials · Insurance', 3, 0.22, 0.09], ['MO', 'Altria Group', 'Consumer Staples · Tobacco', 3, 0.20, 0.08],
    ['MPC', 'Marathon Petroleum', 'Energy · Refining', 3, 0.26, 0.09], ['MU', 'Micron Technology', 'Technology · Semiconductors/Memory', 4, 0.36, 0.10],
    ['NOC', 'Northrop Grumman', 'Industrials · Defense', 3, 0.20, 0.09], ['NOW', 'ServiceNow', 'Technology · Enterprise Software', 3, 0.26, 0.10],
    ['NUE', 'Nucor', 'Materials · Steel', 3, 0.24, 0.09], ['PCAR', 'PACCAR', 'Industrials · Trucks', 3, 0.22, 0.09],
    ['PEG', 'Public Service Enterprise Group', 'Utilities · Electric/Gas', 2, 0.17, 0.07], ['PM', 'Philip Morris International', 'Consumer Staples · Tobacco', 2, 0.18, 0.08],
    ['PNC', 'PNC Financial', 'Financials · Banks', 3, 0.22, 0.09], ['PPG', 'PPG Industries', 'Materials · Paints/Chemicals', 3, 0.20, 0.09],
    ['PWR', 'Quanta Services', 'Industrials · Construction Services', 3, 0.24, 0.09], ['REG', 'Regency Centers', 'Real Estate · Shopping Centers', 3, 0.18, 0.08],
    ['ROK', 'Rockwell Automation', 'Industrials · Automation', 3, 0.22, 0.09], ['ROST', 'Ross Stores', 'Consumer Discretionary · Off-price Retail', 3, 0.22, 0.09],
    ['SBAC', 'SBA Communications', 'Real Estate · Telecom Towers', 3, 0.20, 0.08], ['SJM', 'J.M. Smucker', 'Consumer Staples · Packaged Food', 2, 0.16, 0.07],
    ['SPG', 'Simon Property Group', 'Real Estate · Malls', 3, 0.22, 0.08], ['SPGI', 'S&P Global', 'Financials · Data/Ratings', 3, 0.20, 0.10],
    ['STT', 'State Street', 'Financials · Asset Servicing', 3, 0.20, 0.09], ['SYK', 'Stryker', 'Healthcare · Medical Devices', 3, 0.18, 0.09],
    ['T', 'AT&T', 'Communication Services · Telecom', 3, 0.20, 0.07], ['TDG', 'TransDigm Group', 'Industrials · Aerospace Parts', 3, 0.22, 0.10],
    ['TFC', 'Truist Financial', 'Financials · Banks', 3, 0.22, 0.09], ['TGT', 'Target', 'Consumer Staples · Retail', 3, 0.22, 0.08],
    ['TMUS', 'T-Mobile US', 'Communication Services · Telecom', 3, 0.20, 0.09], ['TRV', 'Travelers Companies', 'Financials · Insurance', 2, 0.18, 0.09],
    ['TT', 'Trane Technologies', 'Industrials · HVAC', 3, 0.20, 0.10], ['UAL', 'United Airlines', 'Industrials · Airlines', 4, 0.32, 0.08],
    ['UPS', 'United Parcel Service', 'Industrials · Logistics', 3, 0.22, 0.08], ['VLO', 'Valero Energy', 'Energy · Refining', 3, 0.26, 0.09],
    ['WEC', 'WEC Energy Group', 'Utilities · Electric/Gas', 2, 0.15, 0.07], ['WM', 'Waste Management', 'Industrials · Waste Services', 2, 0.17, 0.08],
    ['XEL', 'Xcel Energy', 'Utilities · Electric/Gas', 2, 0.16, 0.07], ['YUM', 'Yum! Brands', 'Consumer Discretionary · Restaurants', 3, 0.22, 0.09],
    ['ZTS', 'Zoetis', 'Healthcare · Animal Health', 3, 0.20, 0.09]
  ];
  /* Slug-specific analyst lens + watch item: [lens, watch]. Applied to extras at
     build time and to originals after the sources pass. Business-descriptor level
     only — no financial figures or forecasts. */
  var SPECIFIC = {
    aapl: ['Installed-base monetization (Services mix, upgrade cycle)', 'Services growth vs iPhone saturation; China/supply exposure'],
    amzn: ['AWS cloud + high-margin ads subsidizing retail logistics', 'AWS growth deceleration; capex intensity for AI infrastructure'],
    googl: ['Search advertising cash engine funding Cloud/AI bets', 'Antitrust remedies; AI answers compressing search economics'],
    meta: ['Family of Apps ad machine vs Reality Labs spend', 'Capex glidepath for AI; family-app engagement among younger cohorts'],
    tsla: ['EV volume/pricing vs energy/robotaxi optionality', 'Price cuts vs margin; regulatory/liability headlines'],
    avgo: ['Custom AI accelerators + VMware software annuity', 'Customer concentration in AI programs; VMware churn post-acquisition'],
    amd: ['Data-center CPU/GPU share gains vs NVIDIA', 'AI accelerator ramp credibility vs roadmap slips'],
    cost: ['Membership warehouse: renewal rates drive the model', 'Traffic/ticket split; wage and shrink pressure'],
    wmt: ['Grocery scale + Walmart+ / ads / marketplace mix shift', 'Wage inflation; discretionary mix recovery'],
    hd: ['Housing turnover and pro-contractor demand', 'Ticket deflation vs transaction recovery'],
    mcd: ['Royalty/franchise economics, not restaurant margins', 'Value-menu traffic in a pressured consumer'],
    sbux: ['Store expansion (esp. China) vs same-store traffic', 'Premium pricing power; Barista labor costs'],
    nke: ['Brand heat vs On/Hoka rotation in running', 'China demand; inventory/promotion depth'],
    bkng: ['Room-night growth and connected-trip (flights) attach', 'Regulatory scrutiny of platform fees'],
    abnb: ['Supply growth (hosts) vs nights/ticket', 'Regulatory limits in big cities; travel normalization'],
    uber: ['Mobility margins + freight recovery + delivery synergy', 'Autonomous-vehicle disruption risk to driver model'],
    dash: ['Restaurant marketplace take-rate vs DashPass retention', 'New verticals (convenience/grocery) unit economics'],
    snow: ['Consumption-based revenue: usage growth is the product', 'Large-customer concentration; AI product attach'],
    pltr: ['Government contracts converting to commercial AI platform', 'Rule-of-40 durability vs valuation expectations'],
    crwd: ['Platform consolidation (endpoint to cloud security)', 'Incident/outage reputational risk; retention'],
    panw: ['Platformization: consolidating security spend per customer', 'Billings growth vs large-deal lumpiness'],
    net: ['Edge network monetization beyond CDN commodity pricing', 'AI inference at the edge adoption curve'],
    ddog: ['Observability attach: logs/APM/security per customer', 'Consumption slowdowns in tech customer bases'],
    crm: ['Seat growth maturing into Agentforce/AI monetization', 'Large-deal cycle; marketing-cloud competition'],
    adbe: ['Creative Cloud annuity shifting to AI monetization (Firefly)', 'GenAI pricing power vs free tools'],
    intu: ['TurboTax/QuickBooks seasonal cash machine + AI assistants', 'Consumer tax-season variance; small-business credit'],
    isrg: ['da Vinci procedure growth + service annuity', 'Hospital capex cycles; competitor systems'],
    regn: ['Dupixent royalty economics (with Sanofi split)', 'Eylea competition; pipeline concentration'],
    vrtx: ['CF franchise dominance funding pipeline diversification', 'Pain program trial readouts'],
    biib: ['Legacy MS erosion vs Alzheimer franchise (Leqembi partner split)', 'Pipeline execution after patent cliffs'],
    mrna: ['COVID revenue normalization vs platform pipeline (flu/RSV)', 'Trial success rates; manufacturing scale-down costs'],
    lly: ['Incretin (GLP-1) capacity race vs competitors', 'Supply expansion execution; pricing/political risk'],
    unh: ['UHC medical costs vs Optum services growth', 'Medical loss ratio trends; Medicare Advantage policy'],
    pfe: ['Post-COVID revenue cliff vs oncology/immunology pipeline', 'Seagen/manufacturing integration; patent losses late decade'],
    abt: ['Diabetes devices (FreeStyle Libre) + diagnostics recovery', 'Nutrition recalls/quality events history'],
    jnj: ['MedTech recovery + innovative medicine post-Kenvue split', 'Tal­c/litigation overhang legacy disclosures'],
    pg: ['Organic growth via pricing power in household staples', 'Commodity/FX pass-through; emerging-market volume'],
    xom: ['Upstream Permian/Guyana growth + energy products margins', 'Oil price deck; capex discipline vs rivals'],
    cvx: ['Permian + Chevron Phillips chemicals; Hess arbitration overhang', 'Acquisition closing risk; decline rates'],
    cop: ['Pure-play E&P leverage to oil; Marathon Oil assets', 'Breakeven discipline through price troughs'],
    slb: ['Oilfield services pricing + digital (production software)', 'International activity cycles; energy-transition revenue'],
    eog: ['Shale inventory quality (Powder River/Utica depth)', 'Gas/oil mix vs commodity spreads'],
    hal: ['North America frac pricing and international growth', 'Midstream/electrification revenue mix'],
    ko: ['Pricing power + bottler execution in concentrate model', 'Emerging-market FX; sugar/health regulation'],
    pep: ['Snacks/beverage pricing vs volume elasticity', 'Quaker/performance-nutrition softness'],
    dis: ['Parks margin engine subsidizing streaming transition', 'ESPN DTC launch; succession/creative slate'],
    csco: ['Networking refresh + Splunk/security recurring mix', 'Enterprise capex digestion; AI ethernet claims'],
    ibm: ['Watsonx/hybrid cloud consulting vs legacy runoff', 'GenAI consulting bookings conversion'],
    orcl: ['OCI backlog (RPO) from AI training demand', 'Customer concentration in backlog; debt-funded capex'],
    qcom: ['Handset recovery + autos/IoT diversification', 'Apple modem in-sourcing; China exposure'],
    txn: ['Analog leadership through inventory correction cycles', 'China industrial demand; fab capex depreciation'],
    bris: ['Largest Islamic bank: CASA franchise + hajj ecosystem', 'Financing growth vs NPF in consumer segments'],
    bbni: ['Wholesale anchors plus growing retail/digital (wondr)', 'Corporate credit concentration; state-bank policy'],
    isat: ['Indosat+Tri merger synergies and network integration', 'Price competition; capex for 5G/fiber'],
    indf: ['Noodles-to-agri chain: instant noodles cash engine', 'Wheat/FX input costs; Bogasari volume'],
    smgr: ['Cement pricing discipline vs oversupply; export/logistics', 'Energy (coal) cost pass-through; state projects'],
    intp: ['HeidelbergCement parentage; Java/non-Java volume mix', 'Toll/self-build demand; fuel costs'],
    adro: ['Alamtri transition: coal cash funding new energy ventures', 'Coal price normalization; EV/battery investments'],
    ptba: ['Low-cost thermal coal with historically generous payouts', 'Domestic market obligation (DMO) vs export mix'],
    inco: ['/metallurgical nickel supply chain (Vale parent)', 'HPAL project execution; ore reserves'],
    mdka: ['Copper/gold production (Tujuh Bukit) + smelter projects', 'Grade decline; permitting/ESG scrutiny'],
    ammn: ['Batu Hijau copper/gold scale + Elang mine expansion', 'Copper price leverage; capex for smelter/expansion'],
    pwon: ['Surabaya/Jakarta mall + office + residential mix', 'Consumer footfall; recurring income share'],
    jsmr: ['Toll-road traffic growth across Java/Sumatra concessions', 'Rate hikes (tariff) approvals; leverage'],
    tbig: ['Tower tenancy ratio and fiber adjacency', 'Carrier capex cycles (4G→5G densification)'],
    towr: ['Tower leasing with XL/Indosat tenancy concentration', 'Fiber rollout diverting from towers'],
    amrt: ['Indomaret minimarket density: store growth + basket', 'Yomart/competition; wage/minimum-wage pressure'],
    midi: ['Alfamidi mid-size format in lower-density areas', 'Cannibalization vs Alfamart (same group)'],
    scma: ['SCTV/Indosiar ad cyclicality + digital (Vidio) pivot', 'FTA ad market share vs digital platforms'],
    mncn: ['RCTI-led media: FTA ads + pay-TV/digital subs', 'Ad market recovery; content costs'],
    bird: ['Taxi fleet electrification and Bluebird Kirim logistics', 'Ride-hailing competition; driver supply'],
    kaef: ['SOE pharma: generics, vaccines, retail (Kimia Farma Apotek)', 'Government receivables; BPJS payment cycles'],
    heal: ['Hermina hospital occupancy and JKN mix', 'Doctor capacity expansion; BPJS claim delays'],
    hexa: ['Komatsu equipment sales tied to mining capex', 'Used-equipment values; rental utilization'],
    gjtl: ['Tire volumes: OEM vs replacement mix, rubber costs', 'Export demand (US/EU) and trade measures'],
    jrpt: ['Bintaro Jaya township: residential + commercial leasing', 'Mortgage rates; land-bank monetization pace'],
    mtla: ['Intiland mixed-use (offices/residential) in Surabaya/Jakarta', 'Presales collection rates; refinancing'],
    ssia: ['Industrial estate land sales (Surya Cipta) + utilities', 'Tenant capex decisions; land price discipline'],
    adhi: ['State contractor backlog (IKN/infrastructure) receivables', 'Working-capital stretch on government projects'],
    ptpp: ['PP construction backlog incl. toll/energy projects', 'Receivables aging; subsidiary debt'],
    wika: ['Wijaya Karya: EPC backlog vs leverage and divestments', 'Project delays; energy-transition order mix'],
    emtk: ['SCTV group + digital investments (Bukalapak stake history)', 'Investment portfolio mark-to-market swings'],
    agii: ['Industrial gases (Samator): on-site vs merchant mix', 'Energy prices (gas feedstock); anchor customers'],
    akra: ['Fuel distribution + AKR land/industrial estates (JIIPE)', 'Diesel demand; trading margin cyclicality'],
    elsa: ['Elnusa oilfield services + logistics parts', 'Pertamina capex linkage; seismic demand'],
    enrg: ['Energi Mega: oil/gas production + geothermal optionality', 'Field decline; partner/project risks'],
    essa: ['LPG/chemicals (Surya Esa): ammonia/LPG capacity', 'Commodity spreads (LPG-ammonia); plant outages'],
    fast: ['KFC Indonesia franchise: store count vs ticket', 'Chicken/input costs; brand competition'],
    film: ['MD Pictures slate economics: box office vs OTT licensing', 'Hit concentration; production cost inflation'],
    hero: ['Hero Supermarket remaking around Guardian/IKEA formats', 'Grocery share loss to minimarkets/e-commerce'],
    kino: ['Kino consumer brands: personal care + food/drink', 'Distribution reach remains the constraint'],
    lppf: ['Matahari department stores: Lebaran seasonality', 'Mall footfall vs online shift; supplier terms'],
    main: ['Malindo feedmill: poultry integration (feed→broiler)', 'Corn/soymeal costs; livebird prices'],
    mapa: ['MAP retail: brand boutiques and sports (Sports Station)', 'Discretionary wallet share; inventory markdowns'],
    mlbi: ['Multi Bintang (Heineken brands): on-trade recovery', 'Excise regulation; tourism-linked demand'],
    roti: ['Sari Roti bread: modern-trade volume and routing', 'Wheat costs; impulse-channel competition'],
    ultj: ['Ultra Milk UHT: school/mom segment dominance', 'Fresh-milk input prices; distributor execution'],
    smar: ['Sinar Mas palm oil: CPO leverage + refining', 'Export levy/tax policy; BSPO/ESG buyers'],
    simp: ['IndoAgri (Salim): plantations + Bogasari adjacency', 'CPO price; plasma/smallholder dynamics'],
    sgro: ['Sampoerna Agro: oil palm + seeds (Sriwijaya)', 'CPO/weather (El Nino) yields'],
    tkIM: ['Tjiwi Kimia pulp/paper exports: China demand', 'Pulp prices; FX translation on USD debt'],
    powr: ['Cikarang Listrindo: industrial power + steam sales', 'Gas supply pricing; tenant occupancy in estates'],
    raja: ['Rukun Raharja gas trading/network (Samudera Energi)', 'Gas allocation/pricing policy'],
    rals: ['Ramayana department stores: value-segment malls', 'Lebaran seasonality; private-label mix'],
    supr: ['Solusi Tunas Pratama towers/fiber after XL sale history', 'Tenancy churn; refinancing costs'],
    tcid: ['Mandom cosmetics (Gatsby/Pixy): Japan parentage tech', 'Yen/input costs; modern-trade execution'],
    unic: ['Unggul Indah: chemical inputs (pharma/cosmetics grade)', 'FX on imported feedstock; customer concentration'],
    wege: ['Wika Gedung: building construction selectiveness', 'Government project payment cycles'],
    wins: ['Wintermar offshore vessels: charter rates recovery', 'Utilization/day-rate cycle in oil & gas'],
    wood: ['Integra furniture: export (US/EU) housing-linked demand', 'Freight costs; US housing turnover'],
    wskt: ['Waskita: toll-road divestment program vs debt load', 'Project completion/receivables; state support terms']
  };
  var EXTRA_NOTES = {
    excl: ' Note: XLSMART was formed by the XL Axiata–Smartfren merger (ticker EXCL retained) — verify current corporate identity in IDX disclosures.',
    aces: ' Note: Ace Hardware stores have been rebranding to AZKO; the listed issuer remains Ace Hardware Indonesia (ACES) — verify store-banner details in disclosures.',
    ammn: ' Note: Amman\u2019s key asset is the Batu Hijau copper/gold mine with large-scale expansion projects — project execution dominates the equity story.',
    pani: ' Note: PANI is a large-township developer whose valuation has been highly sensitive to land-bank narratives — verify project sales and funding in disclosures.',
    'brk-b': ' Note: Berkshire\u2019s insurance float and wholly-owned businesses make it a conglomerate, not a typical financial stock; B shares are economic equivalents of A shares at 1/1500 size.',
    tsm: ' Note: TSMC ADRs embed Taiwan geopolitical risk and TWD/USD translation layered under semiconductor cyclicality.',
    arto: ' Note: Bank Jago is a digital-bank investment case priced on ecosystem growth (GoTo partnership) rather than current earnings power.'
  };
  function pushExtraStock(row, market, currency, classKey) {
    var tk = row[0], nm = row[1], sector = row[2];
    var isFin = sector.indexOf('Financials') === 0;
    var howText;
    if (isFin) howText = 'What to check in the annual report: loan/deposit growth quality, NPL and coverage, fee-income share, and capital buffers. Bank earnings swing with the credit cycle — compare through-cycle ROTCE, not one good year.';
    else if (sector.indexOf('Energy') === 0 || sector.indexOf('Materials') === 0) howText = 'What to check: commodity price exposure, position on the cost curve, capex/project execution, reserve life, and hedging policy. Earnings follow the commodity cycle, not the calendar — size for the down-cycle.';
    else if (/Telecom|Communication/.test(sector)) howText = 'What to check: subscriber/ARPU trends, capex per incremental user, spectrum and tower costs, and regulatory pricing. Connectivity cash flows look stable until a price war starts.';
    else if (/Healthcare/.test(sector)) howText = 'What to check: product/segment mix (branded vs generic, devices vs services), regulatory pricing exposure, R&D or capex payback, and receivable days. Healthcare demand is steadier, margins are not.';
    else if (/Real Estate/.test(sector)) howText = 'What to check: presales/marketing sales vs recognition, land-bank carrying cost, leverage and refinancing walls, and recurring income share. Property earnings arrive in lumps — cash conversion tells the truth.';
    else if (/Industrials/.test(sector)) howText = 'What to check: order backlog quality, segment cycle exposure, working-capital absorption, and aftermarket/recurring revenue share. Industrial profits follow customers\u2019 capex, with a lag.';
    else if (/Consumer Staples/.test(sector)) howText = 'What to check: volume vs price/mix in growth, input-cost pass-through (commodities, FX), distribution reach, and private-label pressure. Staples fall less — and usually grow less — than cyclicals.';
    else if (/Consumer Discretionary/.test(sector)) howText = 'What to check: same-store/outlet growth, ticket size vs footfall, inventory discipline, and operating leverage. Discretionary spending is the first line cut in weak years.';
    else if (/Technology/.test(sector)) howText = 'What to check: revenue concentration (one product/customer?), gross-margin durability, R&D efficiency, and valuation sensitivity to growth disappointment. Tech multiples compress fast.';
    else if (/Utilities/.test(sector)) howText = 'What to check: regulated tariff/return framework, fuel/pass-through mechanisms, capex programme funding, and dividend coverage from operating cash flow.';
    else howText = 'What to check: revenue segment mix, margin trend vs sector peers, balance-sheet leverage, and governance (controlling shareholder, related-party transactions).';
    var slugKey = tk.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (CORE.some(function (x) { return x.slug === slugKey; })) slugKey += (currency === 'IDR' ? '-idx' : '-us');
    CORE.push(inst({
      slug: slugKey, _specificApplied: true, ticker: tk, name: nm, cat: 'Stocks', classKey: classKey, sector: sector,
      market: market, currency: currency, risk: row[3], expReturn: row[5], vol: row[4],
      summary: nm + ' (' + tk + ') — ' + sector + ' company listed on ' + market + '. Illustrative long-run assumptions; single-stock risk applies in full.',
      lead: nm + ' operates in the ' + sector + ' sector and is listed on ' + market + ' (currency ' + currency + '). This concise core article records its category, indicative risk/volatility archetype, and key single-stock warnings; the annual report and ' + (currency === 'IDR' ? 'IDX disclosures are' : 'SEC filings are') + ' the authoritative documents.' + (EXTRA_NOTES[slugKey] || '') + (SPECIFIC[slugKey] ? ' Analyst lens: ' + SPECIFIC[slugKey][0] + '.' : ''),
      how: howText,
      rationale: isFin
        ? 'Bank/payment economics tied to credit and transaction volumes; earnings swing with the financial cycle.'
        : 'Sector-cycle exposure drives earnings dispersion; position sizing — not name familiarity — controls single-stock risk.',
      keyRisks: ['Single-name concentration', 'Sector cycle swings', 'Earnings disappointment'].concat(currency === 'USD' ? ['USD/IDR moves for IDR-based investors'] : []),
      pros: ['Direct ownership of a listed company', currency === 'IDR' ? 'IDR-denominated, no FX layer' : 'Global large-cap exposure'],
      suitableFor: 'Single-stock sleeves only with deliberate sizing; prefer diversified funds for core exposure.',
      specs: [['Sector', sector], ['Market', market], ['Currency', currency], ['Article type', 'Concise core article'], ['Data policy', 'Illustrative assumptions — verify in filings'], ['Check first', 'Annual report + latest disclosures']].concat(SPECIFIC[slugKey] ? [['Analyst lens', SPECIFIC[slugKey][0]], ['Watch item', SPECIFIC[slugKey][1]]] : [])
    }));
  }
  IDX_EXTRA.forEach(function (r) { pushExtraStock(r, 'IDX', 'IDR', 'equityID'); });
  US_EXTRA.forEach(function (r) { pushExtraStock(r, 'Nasdaq/NYSE', 'USD', 'equityUS'); });

  CORE.forEach(function (c) {
    if (SOURCES[c.slug]) c.sources = SOURCES[c.slug];
    else if (c.market === 'IDX') c.sources = [IDX_SRC];
    else if (c.currency === 'IDR' && (c.cat === 'Bonds' || c.cat === 'Sukuk' || c.cat === 'Mutual Funds & ETFs' || c.cat === 'Deposits & Money Market')) c.sources = [OJK_SRC];
    else c.sources = [];
  });
  CORE.forEach(function (c) {
    var sp = SPECIFIC[c.slug];
    if (sp && !c._specificApplied) {
      c._specificApplied = true;
      c.specs = (c.specs || []).concat([['Analyst lens', sp[0]], ['Watch item', sp[1]]]);
      if (c.lead) c.lead += ' Analyst lens: ' + sp[0] + '.';
    }
  });

  function cloneVariant(family, slug, name, patch, deltaSpecs) {
    var v = {};
    Object.keys(family).forEach(function (k) { v[k] = family[k]; });
    Object.keys(patch || {}).forEach(function (k) { v[k] = patch[k]; });
    v.slug = slug;
    v.name = name;
    v.core = false;
    v.generated = true;
    v.familySlug = family.slug;
    v.specs = (family.specs || []).concat(deltaSpecs || []);
    v.isModelVariant = true;
    var hm;
    if ((hm = slug.match(/^gov-bond-(\d+)m-/))) v.horizon = +hm[1] >= 12 ? Math.round(+hm[1] / 12 * 10) / 10 + 'Y tenor' : hm[1] + ' months';
    else if ((hm = slug.match(/^deposit-(\d+)m-/))) v.horizon = +hm[1] >= 12 ? '1y+ (match the date)' : hm[1] + ' months';
    else if ((hm = slug.match(/^(?:gov-bond|corp-bond-[a-z]+|retail-bond|sukuk-(?:sr|st))-(\d+)y-/))) v.horizon = hm[1] + '-year tenor';
    return v;
  }
  function bySlugOf(list, slug) {
    for (var i = 0; i < list.length; i++) if (list[i].slug === slug) return list[i];
    return null;
  }
  function pctStr(rate) { return (rate * 100).toFixed(2).replace(/\.?0+$/, '') + '%'; }

  function generateCatalog() {
    var out = CORE.slice();
    var fr = bySlugOf(CORE, 'indonesia-government-bond');
    var corp = bySlugOf(CORE, 'corporate-bond');
    var retail = bySlugOf(CORE, 'retail-government-bond');
    var sr = bySlugOf(CORE, 'sukuk-retail-sr');
    var st = bySlugOf(CORE, 'sukuk-retail-st');
    var td = bySlugOf(CORE, 'term-deposit');
    var gold = bySlugOf(CORE, 'physical-gold-bar');

    /* Government bonds (model): tenor x coupon grid (1/8% coupon steps, like real series) */
    var govTenors = [], tnI;
    for (tnI = 12; tnI <= 360; tnI += 2) govTenors.push(tnI); // months, step 2
    var ci, ti;
    for (ti = 0; ti < govTenors.length; ti++) {
      for (ci = 0; ci <= 176; ci++) {
        var cpn = 0.03 + ci * 0.0003125, tnM = govTenors[ti], tn = tnM / 12;
        var cnum = Math.round(cpn * 10000);
        out.push(cloneVariant(fr, 'gov-bond-' + tnM + 'm-' + cnum, 'Government Bond (model) — ' + tn + 'Y · ' + pctStr(cpn) + ' coupon',
          { expReturn: Math.min(0.095, cpn), vol: Math.min(0.12, 0.012 + tn * 0.004), risk: tn >= 10 ? 3 : 2, summary: 'Model FR-style sovereign bond variant: ' + tn + '-year tenor, ' + pctStr(cpn) + ' fixed coupon (semiannual). Parametric illustration — not a specific traded series.' },
          [['Tenor', tnM + ' months'], ['Coupon (model)', pctStr(cpn)], ['Coupon frequency', 'Semiannual'], ['Variant type', 'Model — check live series terms']]));
      }
    }
    /* Corporate bonds (model): rating x tenor x coupon scenario */
    var ratings = [
      { r: 'AAA', adj: 0.008, risk: 2, volBase: 0.030 }, { r: 'AA', adj: 0.014, risk: 2, volBase: 0.040 },
      { r: 'A', adj: 0.022, risk: 3, volBase: 0.050 }, { r: 'BBB+', adj: 0.027, risk: 3, volBase: 0.058 }, { r: 'BBB', adj: 0.032, risk: 3, volBase: 0.065 },
      { r: 'BB', adj: 0.050, risk: 4, volBase: 0.090 }, { r: 'B', adj: 0.070, risk: 5, volBase: 0.120 },
      { r: 'CCC', adj: 0.100, risk: 5, volBase: 0.160 }
    ];
    var corpTenors = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20], scen = (function () { var a = []; for (var si2 = -16; si2 <= 16; si2++) a.push(si2 * 0.000625); return a; })();
    ratings.forEach(function (g) {
      corpTenors.forEach(function (tn2) {
        scen.forEach(function (s, si) {
          var base = 0.05 + Math.min(tn2, 20) * 0.0015 + g.adj + s;
          base = Math.round(base * 1600) / 1600;
          var cn = Math.round(base * 10000);
          var grade = g.r === 'BBB' ? ' — lowest investment grade, near speculative threshold' : (g.r === 'BB' || g.r === 'B' || g.r === 'CCC' ? ' — below investment grade / speculative' : '');
          out.push(cloneVariant(corp, 'corp-bond-' + g.r.toLowerCase().replace('+', 'p') + '-' + tn2 + 'y-' + cn, 'Corporate Bond (model) — ' + g.r + ' · ' + tn2 + 'Y · ' + pctStr(base),
            { expReturn: base, vol: Math.min(0.22, g.volBase + tn2 * 0.004), risk: g.risk, summary: 'Model corporate bond variant rated ' + g.r + grade + ', ' + tn2 + '-year tenor, ' + pctStr(base) + ' coupon. Parametric illustration — credit risk is the lesson, not a recommendation.' },
            [['Rating (model)', g.r], ['Tenor', tn2 + ' years'], ['Coupon (model)', pctStr(base)], ['Variant type', 'Model — read the real prospectus first']]));
        });
      });
    });
    /* Retail government bonds (model) */
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15].forEach(function (tn3) {
      for (var rc = 0; rc <= 112; rc++) {
        var rcpn = 0.0425 + rc * 0.0003125, rn = Math.round(rcpn * 10000);
        out.push(cloneVariant(retail, 'retail-bond-' + tn3 + 'y-' + rn, 'Retail Bond (model) — ' + tn3 + 'Y · ' + pctStr(rcpn),
          { expReturn: rcpn, vol: 0.015, risk: 2, summary: 'Model retail sovereign bond: ' + tn3 + '-year tenor, ' + pctStr(rcpn) + ' fixed coupon. Series terms (tradability, minimum) vary per offering.' },
          [['Tenor', tn3 + ' years'], ['Coupon (model)', pctStr(rcpn)], ['Minimum (typical)', 'Rp1 million']]));
      }
    });
    /* Sukuk SR/ST (model) */
    [{ fam: sr, code: 'sr', label: 'Sukuk SR (model)', vol: 0.025, desc: 'Fixed imbal hasil, tradable' }, { fam: st, code: 'st', label: 'Sukuk ST (model)', vol: 0.010, desc: 'Floating with floor, non-tradable' }].forEach(function (cfg) {
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].forEach(function (tn4) {
        (function () { var a = []; for (var oi = -32; oi <= 32; oi++) a.push(oi * 0.0003125); return a; })().forEach(function (off) {
          var rate = Math.round((0.06 + tn4 * 0.0008 + off) * 20000) / 20000, rn2 = Math.round(rate * 10000);
          out.push(cloneVariant(cfg.fam, 'sukuk-' + cfg.code + '-' + tn4 + 'y-' + rn2, cfg.label + ' — ' + tn4 + 'Y · ' + pctStr(rate),
            { expReturn: rate, vol: cfg.vol, risk: 2, summary: 'Model retail sukuk variant: ' + cfg.desc + ', ' + tn4 + '-year tenor, ' + pctStr(rate) + ' imbal hasil. Check the live series prospectus.' },
            [['Tenor', tn4 + ' years'], ['Imbal hasil (model)', pctStr(rate)], ['Structure', cfg.code === 'sr' ? 'Fixed imbal hasil' : 'Floating + floor']]));
        });
      });
    });
    /* Term deposits (model): tenor x tier x rate scenario */
    var depBase = { 1: 0.0475, 2: 0.0488, 3: 0.05, 4: 0.0513, 5: 0.0519, 6: 0.0525, 7: 0.0531, 8: 0.0538, 9: 0.0538, 10: 0.055, 11: 0.0556, 12: 0.055, 15: 0.0556, 18: 0.0563, 21: 0.0569, 24: 0.0575, 30: 0.0581, 36: 0.0588, 42: 0.0594, 48: 0.06, 54: 0.0606, 60: 0.0613 };
    var tiers = [{ t: 'large-bank', label: 'Large Bank', adj: 0 }, { t: 'private-bank', label: 'Private National Bank', adj: 0.0025 }, { t: 'bpr', label: 'BPR (Rural Bank)', adj: 0.0075 }, { t: 'digital-bank', label: 'Digital Bank', adj: 0.010 }, { t: 'bpd', label: 'Regional Development Bank', adj: 0.005 }];
    var rateOffs = (function () { var a = []; for (var oi2 = -16; oi2 <= 16; oi2++) a.push(oi2 * 0.000625); return a; })();
    Object.keys(depBase).forEach(function (mKey) {
      var monthsNum = parseInt(mKey, 10);
      tiers.forEach(function (tier) {
        rateOffs.forEach(function (off) {
          var rate = depBase[mKey] + tier.adj + off, rn3 = Math.round(rate * 10000);
          out.push(cloneVariant(td, 'deposit-' + mKey + 'm-' + tier.t + '-' + rn3, 'Term Deposit (model) — ' + mKey + 'mo · ' + tier.label + ' · ' + pctStr(rate),
            { expReturn: rate, vol: 0, risk: 1, summary: 'Model term-deposit variant: ' + mKey + '-month tenor at ' + tier.label + '-style pricing (' + pctStr(rate) + '). LPS eligibility depends on recorded rate criteria — verify before relying on coverage.' },
            [['Tenor', mKey + ' months'], ['Rate (model)', pctStr(rate)], ['Bank tier (model)', tier.label], ['Early withdrawal', 'Penalty typical']]));
        });
      });
    });
    /* Gold bars (model): size x form x purity x premium tier */
    var sizes = [0.1, 0.25, 0.5, 1, 2, 2.5, 3, 5, 10, 15, 20, 25, 30, 50, 75, 100, 200, 250, 500, 750, 1000];
    var premTiers = [{ t: 'standard', label: 'Standard Premium' }, { t: 'premium', label: 'Premium' }, { t: 'collector', label: 'Collector' }, { t: 'wholesale', label: 'Wholesale' }, { t: 'gift', label: 'Gift/Carded' }, { t: 'investment', label: 'Investment Grade' }, { t: 'retail', label: 'Retail Pack' }, { t: 'assay', label: 'Assayed Sealed' }];
    sizes.forEach(function (sz) {
      ['bar', 'coin'].forEach(function (form) {
        ['999.9', '999', '916'].forEach(function (purity) {
          premTiers.forEach(function (prem) {
            var szTag = String(sz).replace('.', 'p');
            out.push(cloneVariant(gold, 'gold-' + form + '-' + szTag + 'g-' + purity.replace('.', 'p') + '-' + prem.t, 'Gold ' + (form === 'bar' ? 'Bar' : 'Coin') + ' (model) — ' + sz + 'g · ' + purity + ' · ' + prem.label,
              { expReturn: 0.07, vol: 0.15, risk: 3, summary: 'Model physical gold variant: ' + sz + ' g ' + form + ', purity ' + purity + ', ' + prem.label.toLowerCase() + ' tier. Smaller sizes carry much higher premium per gram and wider buyback spreads in reality.' },
              [['Size', sz + ' g'], ['Form', form === 'bar' ? 'Bar' : 'Coin'], ['Purity (model)', purity], ['Premium tier (model)', prem.label]]));
          });
        });
      });
    });
    /* Fund share-class / minimum-ticket variants (model) */
    var fundFams = [
      { slug: 'money-market-fund', code: 'rdpu' }, { slug: 'id-bond-fund', code: 'rdpt' },
      { slug: 'id-stock-index-fund', code: 'rds' }, { slug: 'global-stock-fund', code: 'rds-g' },
      { slug: 'gold-fund', code: 'rd-emas' }, { slug: 'dividend-equity-fund', code: 'rds-div' }
    ];
    var shareClasses = [{ t: 'acc', label: 'Accumulating' }, { t: 'dist', label: 'Distributing' }];
    var minTickets = [{ t: '10rb', label: 'Rp10rb' }, { t: '50rb', label: 'Rp50rb' }, { t: '100rb', label: 'Rp100rb' }, { t: '250rb', label: 'Rp250rb' }, { t: '1jt', label: 'Rp1jt' }, { t: '5jt', label: 'Rp5jt' }, { t: '10jt', label: 'Rp10jt' }];
    var feeTiers = [{ t: 'regular', label: 'Regular fee', adj: 0 }, { t: 'lowfee', label: 'Low-fee class', adj: -0.003 }, { t: 'app', label: 'App channel class', adj: -0.0015 }];
    fundFams.forEach(function (ff) {
      var fam = bySlugOf(CORE, ff.slug);
      if (!fam) return;
      shareClasses.forEach(function (sc) {
        minTickets.forEach(function (mt) {
          feeTiers.forEach(function (ft) {
            var feeAdj = (sc.t === 'dist' ? -0.001 : 0) + ft.adj;
            out.push(cloneVariant(fam, 'fund-' + ff.code + '-' + sc.t + '-' + mt.t + '-' + ft.t, fam.ticker + ' ' + sc.label + ' · min ' + mt.label + ' · ' + ft.label + ' (model)',
              { expReturn: Math.max(0.005, fam.expReturn + feeAdj), summary: 'Model share-class variant of ' + fam.name + ': ' + sc.label.toLowerCase() + ' class, ' + mt.label + ' minimum ticket, ' + ft.label.toLowerCase() + '. Real funds differ by prospectus — fees, distribution policy, and settlement vary; check the factsheet.' },
              [['Share class (model)', sc.label], ['Minimum ticket (model)', mt.label], ['Fee tier (model)', ft.label], ['Variant type', 'Model — check the fund factsheet']]));
          });
        });
      });
    });
    return out;
  }

  var _catalog = null;
  function catalog() {
    if (!_catalog) _catalog = generateCatalog();
    return _catalog;
  }

  var PRESETS = [
    { id: 'preservation', title: 'Capital Preservation', riskLabel: 'Very Low · 1/5', desc: 'Liquidity and stability first: cash-like instruments plus a small gold diversifier.', holdings: [{ slug: 'money-market-fund', weight: 35 }, { slug: 'term-deposit', weight: 35 }, { slug: 'indonesia-government-bond', weight: 20 }, { slug: 'gold-fund', weight: 10 }] },
    { id: 'conservative-income', title: 'Conservative Income', riskLabel: 'Low · 2/5', desc: 'Bond-heavy income with a modest dividend-equity sleeve.', holdings: [{ slug: 'id-bond-fund', weight: 35 }, { slug: 'retail-government-bond', weight: 20 }, { slug: 'money-market-fund', weight: 20 }, { slug: 'dividend-equity-fund', weight: 15 }, { slug: 'gold-fund', weight: 10 }] },
    { id: 'balanced-core', title: 'Balanced Core', riskLabel: 'Moderate · 3/5', desc: 'The classic starter: diversified equity core, bond ballast, cash buffer, small diversifiers.', holdings: [{ slug: 'idx30-etf', weight: 30 }, { slug: 'id-bond-fund', weight: 25 }, { slug: 'global-stock-fund', weight: 15 }, { slug: 'money-market-fund', weight: 15 }, { slug: 'gold-fund', weight: 10 }, { slug: 'sukuk-retail-sr', weight: 5 }] },
    { id: 'growth-core', title: 'Growth Core', riskLabel: 'Moderate–Growth · 3/5', desc: 'Equity-led compounding with a bond/gold cushion; expects visible swings.', holdings: [{ slug: 'idx30-etf', weight: 35 }, { slug: 'global-stock-fund', weight: 25 }, { slug: 'voo', weight: 15 }, { slug: 'id-bond-fund', weight: 15 }, { slug: 'gold-fund', weight: 10 }] },
    { id: 'global-diversified', title: 'Global Diversified', riskLabel: 'Moderate–High · 4/5', desc: 'US + ex-US + Indonesia equity spread, with bond and gold ballast.', holdings: [{ slug: 'voo', weight: 30 }, { slug: 'vxus', weight: 25 }, { slug: 'idx30-etf', weight: 20 }, { slug: 'indonesia-government-bond', weight: 10 }, { slug: 'gold-fund', weight: 10 }, { slug: 'money-market-fund', weight: 5 }] },
    { id: 'income-real-assets', title: 'Income + Real Assets', riskLabel: 'Moderate · 3/5', desc: 'Dividend equity, sukuk/bonds, REIT and gold — an inflation-aware income mix.', holdings: [{ slug: 'dividend-equity-fund', weight: 25 }, { slug: 'sukuk-retail-sr', weight: 20 }, { slug: 'id-bond-fund', weight: 20 }, { slug: 'gold-fund', weight: 15 }, { slug: 'reit-etf', weight: 10 }, { slug: 'money-market-fund', weight: 10 }] },
    { id: 'aggressive-equity', title: 'Aggressive Equity', riskLabel: 'High · 4/5', desc: 'Equity-led with a growth kicker; drawdowns of 30%+ are part of the design space.', holdings: [{ slug: 'idx30-etf', weight: 25 }, { slug: 'global-stock-fund', weight: 20 }, { slug: 'voo', weight: 25 }, { slug: 'qqq', weight: 15 }, { slug: 'energy-commodity-proxy', weight: 10 }, { slug: 'nvda', weight: 5 }] },
    { id: 'satellite-speculative', title: 'Satellite Speculative', riskLabel: 'Very High · 5/5', desc: 'Experiment-grade: core equity plus explicit crypto/commodity satellites. Unsuitable as a whole plan for most beginners.', holdings: [{ slug: 'global-stock-fund', weight: 35 }, { slug: 'idx30-etf', weight: 20 }, { slug: 'qqq', weight: 15 }, { slug: 'energy-commodity-proxy', weight: 15 }, { slug: 'bitcoin-btc', weight: 10 }, { slug: 'ethereum-eth', weight: 5 }] }
  ];

  /* Shocks are decimals applied instantly per group/classKey. USD-asset gains in an
     IDR-depreciation scenario are FX translation effects for an IDR-based investor. */
  var SCENARIOS = [
    { id: 'crash', label: 'Equity Crash', desc: 'Broad equities fall hard; bonds steady, gold rises (flight to quality).', shocks: { equity: -0.35, bond: 0.03, sukuk: 0.02, money: 0, gold: 0.12, commodity: -0.15, crypto: -0.45, balanced: -0.18 } },
    { id: 'rate-hike', label: 'Rate Hike +150bp', desc: 'Yields jump: bonds lose value (duration), equities de-rate, cash holds nominal value.', shocks: { equity: -0.12, bond: -0.09, sukuk: -0.07, money: 0, gold: -0.03, commodity: 0.02, crypto: -0.20, balanced: -0.08 } },
    { id: 'idr-drop', label: 'IDR −15% vs USD', desc: 'Rupiah weakens: USD assets gain in IDR terms; ID equities/bonds slip.', shocks: { equityID: -0.08, equity: -0.08, bondGov: -0.06, bond: -0.06, sukuk: -0.05, money: 0, deposit: 0, gold: 0.15, commodity: 0.06, crypto: 0.10, balanced: -0.02, equityUS: 0.15, equityGlobal: 0.12 } },
    { id: 'bond-selloff', label: 'Bond Selloff +200bp', desc: 'Long bonds hit hardest; corporate credit extra pain; equities follow rates down.', shocks: { equity: -0.18, bondGov: -0.14, bondCorp: -0.19, bond: -0.14, sukuk: -0.11, money: 0, gold: 0.05, commodity: 0.0, crypto: -0.25, balanced: -0.10 } },
    { id: 'gold-spike', label: 'Gold +30%', desc: 'Gold surges on safe-haven demand; other assets roughly flat.', shocks: { equity: -0.05, bond: 0.02, sukuk: 0.01, money: 0, gold: 0.30, commodity: 0.10, crypto: -0.05, balanced: 0.03 } }
  ];

  var LESSONS = [
    { id: 'inflasi', title: 'Inflation: Why Cash Shrinks', minutes: 4, goal: 'Tell nominal return apart from real (after-inflation) return.', body: 'Cash under the mattress keeps its face value but loses purchasing power every year. At 6% inflation, Rp100 million of cash buys only about Rp55.8 million worth of goods after 10 years.', tool: 'inflation' },
    { id: 'dana-darurat', title: 'Emergency Fund Before Investing', minutes: 5, goal: 'Size a 3–6 month buffer from essential expenses, not salary.', body: 'An emergency fund is liquid cash kept separate from investments. Build roughly 1 month first, then 3–6 months of essential expenses (12 for single-income or freelance households) before taking investment risk.', tool: 'emergency' },
    { id: 'risk-profile', title: 'Your Risk Profile: Tolerance vs Capacity', minutes: 4, goal: 'Separate how a loss *feels* from how much loss you can *afford*.', body: 'Risk tolerance is emotional; risk capacity is mathematical (horizon, income stability, dependents). Your allocation must satisfy both — the lower of the two wins.', tool: 'studio' },
    { id: 'risk-return', title: 'Risk & Return: You Cannot Skip the Trade-off', minutes: 5, goal: 'Read volatility and drawdown as the price of higher expected return.', body: 'Higher expected return requires bearing volatility. A 30% interim fall is normal for equity-heavy portfolios — plan for it instead of discovering it.', tool: 'studio' },
    { id: 'asset-classes', title: 'Asset Classes and Their Jobs', minutes: 6, goal: 'Know what deposits, bonds, funds, stocks, gold, and crypto each do in a portfolio.', body: 'Cash-like assets preserve liquidity, bonds fund steady coupons, equities own businesses, gold diversifies stress, and crypto is speculation — different tools, different jobs.', tool: 'explore' },
    { id: 'defensive', title: 'Defensive Assets: Deposits & Government Bonds', minutes: 5, goal: 'Compare hold-to-maturity certainty vs early-sale price risk.', body: 'A deposit held to maturity has a contractual outcome. A tradable bond sold early does not — its price moves inversely with yields, more so the longer the tenor.', tool: 'compound' },
    { id: 'funds-etf', title: 'Mutual Funds & ETFs: Diversification in One Ticker', minutes: 5, goal: 'Choose funds by goal, benchmark, and expense ratio — and understand NAV vs traded price.', body: 'A fund NAV is calculated after the close; only listed ETFs trade intraday, possibly at a premium/discount to NAV. Fees compound against you exactly like returns compound for you.', tool: 'explore' },
    { id: 'stocks', title: 'Stocks: Ownership, Not a Lottery Ticket', minutes: 5, goal: 'See single-stock risk even in famous "blue-chip" names.', body: 'One company can halve while the index barely moves. That gap is single-stock risk — diversified funds remove most of it automatically.', tool: 'explore' },
    { id: 'fees', title: 'Fees & Taxes: The Silent Second Portfolio', minutes: 4, goal: 'Measure fee drag over 20 years at 0.1% vs 1.5% per year.', body: 'A 1.4 percentage-point fee gap, compounded for 20 years, can consume a quarter or more of terminal wealth. Tax treatment varies by instrument — always check the official source.', tool: 'compound' },
    { id: 'diversification', title: 'Diversification: Correlation Beats Ticker Count', minutes: 6, goal: 'Build a mix whose parts do not all fall together.', body: 'Ten stocks in one sector still fall together. Diversification ratio in Studio shows how much your mix actually reduces volatility versus its weighted average.', tool: 'studio' },
    { id: 'model-portfolio', title: 'Model Portfolios: A One-Page Plan', minutes: 5, goal: 'Turn a goal, horizon, and risk profile into target percentages.', body: 'Presets in Studio are educational starting points, not recommendations. Adjust them, stress-test them, and write down why each sleeve exists.', tool: 'studio' },
    { id: 'rebalancing', title: 'Rebalancing: Restore Your Chosen Risk', minutes: 4, goal: 'Use drift bands (e.g. ±5pp) instead of market timing.', body: 'Winners grow and silently raise your risk. Rebalancing sells some winners into laggards to restore target weights — it controls risk; it does not guarantee higher returns.', tool: 'studio' }
  ];

  var PROJECTS = [
    { id: 'first-portfolio', title: 'First Portfolio', preset: 'balanced-core', difficulty: 1, time: '20 min', desc: 'Load Balanced Core, read every risk label, then change one allocation and watch volatility move.', steps: ['Open Balanced Core in Studio', 'Note expected return and volatility', 'Shift 10% from bonds to equity — what happens to the band?', 'Revert and export the CSV'] },
    { id: 'emergency-fund', title: 'Emergency Fund Builder', preset: 'preservation', difficulty: 1, time: '15 min', desc: 'Use the Emergency Fund calculator, then park the target in the preservation preset (cash-like only).', steps: ['Enter monthly essential expenses', 'Pick 3 / 6 / 12 months cover', 'Set a monthly-saving path to the target', 'Load Capital Preservation preset'] },
    { id: 'kpr-dp', title: 'KPR Down-Payment Saver', preset: 'conservative-income', difficulty: 2, time: '25 min', desc: 'Price a house, compute 20% down payment with the KPR calculator including the monthly payment at 9% over 20 years.', steps: ['Set property price and 20% DP', 'Run the KPR amortization', 'Save the DP in Conservative Income', 'Stress the rate +2pp'] },
    { id: 'retirement-starter', title: 'Retirement Starter', preset: 'growth-core', difficulty: 2, time: '25 min', desc: 'Project 30→65 at three return assumptions and compare real (inflation-adjusted) values.', steps: ['Open the Retirement calculator', 'Try 6% / 7% / 8% return', 'Compare nominal vs real outcomes', 'Load Growth Core and compare its band'] },
    { id: 'debt-first', title: 'Debt Before Investing', preset: 'preservation', difficulty: 2, time: '20 min', desc: 'High-interest debt usually beats expected investment returns. Order payoffs by rate, then invest the freed cash flow.', steps: ['List debts by interest rate', 'Pay minimums on all, extra on the highest rate', 'Keep only the starter buffer invested nowhere', 'Redirect freed payments to the preset'] },
    { id: 'sinking-fund', title: 'Goal Sinking Fund', preset: 'conservative-income', difficulty: 1, time: '15 min', desc: 'Car or education goal in 3 years: match the vehicle (deposit/fund/bond) to the date, not to excitement.', steps: ['Set target amount and deadline', 'Use Required Monthly Saving output', 'Choose Conservative Income sleeves', 'Check the p10 outcome vs target'] },
    { id: 'fee-drag', title: 'Fee Drag Experiment', preset: 'balanced-core', difficulty: 2, time: '20 min', desc: 'Compound the same principal at 7% gross with 0.1% vs 1.5% annual fees for 20 years and measure the gap.', steps: ['Compound tool: 7% return, no fee', 'Repeat at 5.5% net (1.5% fee)', 'Compare terminal values', 'Check expense ratios in Explore'] },
    { id: 'firedrill', title: 'Stress-Test Fire Drill', preset: 'global-diversified', difficulty: 3, time: '30 min', desc: 'Run all five stress scenarios on Global Diversified and write down which sleeve hurts most and why.', steps: ['Load Global Diversified', 'Apply each scenario in turn', 'Record worst contributor per scenario', 'Decide one allocation change; re-run'] }
  ];

  var CATEGORY_META = {
    'Stocks': { icon: 'chart', color: '#4F7CFF', blurb: 'Own pieces of individual companies — highest single-name risk.' },
    'Bonds': { icon: 'scroll', color: '#00C2A8', blurb: 'Loan-like instruments with promised coupons and maturity dates.' },
    'Sukuk': { icon: 'scroll', color: '#B388FF', blurb: 'Asset-backed sharia sovereign instruments paying imbal hasil instead of interest.' },
    'Mutual Funds & ETFs': { icon: 'layers', color: '#FFB020', blurb: 'Pooled, professionally held baskets — diversification in one ticker.' },
    'Deposits & Money Market': { icon: 'vault', color: '#7ED491', blurb: 'Cash-like parking with contractual or near-zero volatility.' },
    'Gold, Commodities & Crypto': { icon: 'gem', color: '#FF9F0A', blurb: 'Real-asset and speculative exposures — powerful diversifiers, dangerous cores.' }
  };

  return {
    CATEGORIES: CATEGORIES,
    CATEGORY_META: CATEGORY_META,
    ASSUMPTIONS_NOTE: ASSUMPTIONS_NOTE,
    CORE: CORE,
    generateCatalog: generateCatalog,
    catalog: catalog,
    PRESETS: PRESETS,
    SCENARIOS: SCENARIOS,
    LESSONS: LESSONS,
    PROJECTS: PROJECTS
  };
});
