# Trading Tools

A sleek, zero-build **3D dark-mode, mobile-first** suite of precision trading calculators and live market utilities. Includes a clean main landing page (`#/`), an organized workspace hub (`#/tools`), native-style mobile bottom sheets, and safe-area support. Ready to deploy directly on **Vercel**, Netlify, GitHub Pages, or opened straight in any browser.

## Included Tools (64 Global Instruments · 10 Account Currencies)
Covers **all 28 G8 Forex pairs** (7 majors + 21 crosses), **10 Forex exotics**, **5 metals** (`XAUUSD`, `XAUEUR`, `XAGUSD`, `XPTUSD`, `XPDUSD`), **2 oil benchmarks** (`WTIUSD`, `UKOUSD`), **7 global indices**, and **12 cryptocurrencies** — powered by one unified `getPipConfig` spec engine and BigInt exact decimal arithmetic.

1. **Position Size Calculator** — `By pips` or `By price` stop mode, multi-currency accounts (`USD`, `EUR`, `GBP`, `JPY`, `AUD`, `CAD`, `CHF`, `NZD`, `INR`, `SGD`), strict floor rounding (`0.01` lots or coin step), 3-way Gold pip convention (`0.10` / `0.01` / `1.00`), Silver `0.01` / `0.001` toggle, and custom index point value.
2. **Pip Value Calculator** — Smart micro-lot decimal precision (e.g. `$0.0651` on `0.01` `USDJPY`), canonical FX pair multiply/divide prompts across all 640 currency pairs, Gold/Silver pip conventions, custom index point values, and crypto tick values.
3. **Risk/Reward Calculator** — Long/short toggle, exact decimal subtraction preserving typed precision, `1:1`/`1:2`/`1:3` ratio chips, Gold/Silver pip conventions, break-even win rate, and zero-loss handoff straight to Position Size Calculator.
4. **Margin Calculator** — Leverage `1 : 1` to `1 : 3,000`, notional value, margin rate, custom index point values, crypto coin sizing, and automatic base-currency conversion via instrument price.
5. **Profit/Loss Calculator** — Exact `Exit − Entry` (Buy) / `Entry − Exit` (Sell) math across all asset classes after commission and swap, commission-sign warning tip, Gold/Silver pip conventions, and exit-price conversion when account matches base currency.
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
