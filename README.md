# Trading Tools

A sleek, zero-build **3D dark-mode, mobile-first** suite of precision trading calculators and live market utilities. Includes a clean main landing page (`#/`), an organized workspace hub (`#/tools`), native-style mobile bottom sheets, and safe-area support. Ready to deploy directly on **Vercel**, Netlify, GitHub Pages, or opened straight in any browser.

## Included Tools
1. **Position Size Calculator** — Exact BigInt decimal lot/coin sizing rounded strictly down to step size (`0.01` lots or crypto step), optional cross-currency rate input, custom index point value, and gold `0.01` pip convention toggle.
2. **Pip Value Calculator** — Multi-account currency (`USD`, `EUR`, `GBP`, `JPY`, `AUD`, `CAD`, `CHF`, `NZD`, `INR`) with automatic canonical FX pair multiply/divide prompts.
3. **Risk/Reward Calculator** — Long/short direction toggle, exact price distances, `1:1`/`1:2`/`1:3` ratio chips, break-even win rate, and handoff to Position Size Calculator.
4. **Margin Calculator** — Leverage `1 : 1` to `1 : 3,000`, notional value, margin rate, and automatic base-currency conversion using the instrument price.
5. **Profit/Loss Calculator** — Exact `Exit − Entry` (Buy) / `Entry − Exit` (Sell) math after commission and swap (negative allowed).
6. **Drawdown Recovery Calculator** — Gain needed to recover, optional `Trades to recover` expectancy & trade count estimator, and loss-vs-gain comparison table.
7. **Forex Market Hours** — Live 1-second clock (`12h`/`24h`), DST-aware `Intl.DateTimeFormat` city sessions (Sydney, Tokyo, London, New York), Sun 17:00 → Fri 17:00 NY week rule, timezone switcher, activity curve, draggable scrubber, and Best Times to Trade cards.

## Local Preview
Open `index.html` directly in your browser, or run a local server:

```bash
python -m http.server 8765
```

## Deploy to Vercel
- **Framework Preset:** Other (Static Site)
- **Build Command:** *(leave empty)*
- **Output Directory:** `.`
