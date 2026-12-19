/* ============================================================================
   js/fx.js — Canonical Currency Conversion Pair Resolver & Reference Estimates
   ============================================================================ */
(function () {
  window.TT = window.TT || {};

  // Approximate USD reference rates ONLY used as fallback estimates when a user
  // leaves a required conversion rate blank (Position Size Calculator) or as
  // labeled "Example rate" placeholders (always visibly tagged as estimate/example!).
  const APPROX_USD_PER_UNIT = {
    USD: 1,
    EUR: 1.085,
    GBP: 1.27,
    AUD: 0.65,
    NZD: 0.59,
    CAD: 1 / 1.40,
    CHF: 1 / 0.885,
    JPY: 1 / 153.5,
    INR: 1 / 84.5,
  };

  // Canonical market quoting order (base first) so we ask users for the familiar pair name
  const PAIR_PRIORITY = [
    'EURUSD', 'GBPUSD', 'AUDUSD', 'NZDUSD',
    'USDJPY', 'USDCHF', 'USDCAD', 'USDINR',
    'EURGBP', 'EURJPY', 'EURCHF', 'EURCAD', 'EURAUD', 'EURNZD', 'EURINR',
    'GBPJPY', 'GBPCHF', 'GBPCAD', 'GBPAUD', 'GBPNZD', 'GBPINR',
    'AUDJPY', 'AUDCHF', 'AUDCAD', 'AUDNZD', 'AUDINR',
    'NZDJPY', 'NZDCHF', 'NZDCAD',
    'CADJPY', 'CADCHF',
    'CHFJPY',
  ];

  function getApproxPairRate(base, quote) {
    const uBase = APPROX_USD_PER_UNIT[base] || 1;
    const uQuote = APPROX_USD_PER_UNIT[quote] || 1;
    const raw = uBase / uQuote;
    if (quote === 'JPY' || quote === 'INR') return Number(raw.toFixed(3));
    return Number(raw.toFixed(5));
  }

  function formatPairSlash(pair) {
    return `${pair.slice(0, 3)}/${pair.slice(3)}`;
  }

  /**
   * Resolve how to convert 1 unit of `fromCurrency` into `toCurrency` (account currency).
   * Returns:
   *   { mode: 'identity' }
   *   { mode: 'instrument', pair: instrument.symbol, op: 'div', label: '...' }
   *   { mode: 'external', pair: 'EURUSD', slash: 'EUR/USD', op: 'mul' | 'div', estimateRate: number, decimals: number }
   */
  function resolveConversion(fromCurrency, toCurrency, instrument, allowInstrumentPrice = false) {
    if (fromCurrency === toCurrency) {
      return { mode: 'identity', op: 'mul', pair: null, rate: 1, estimateRate: 1 };
    }

    // In Margin & Profit/Loss calculators, when account is in the instrument's BASE currency,
    // dividing by the instrument's own price converts quote -> base directly!
    if (allowInstrumentPrice && instrument && instrument.assetClass === 'forex' && instrument.base === toCurrency && instrument.quote === fromCurrency) {
      return {
        mode: 'instrument',
        pair: instrument.symbol,
        slash: `${instrument.base}/${instrument.quote}`,
        op: 'div',
        estimateRate: Number(instrument.exampleEntry) || getApproxPairRate(instrument.base, instrument.quote),
      };
    }

    const direct = fromCurrency + toCurrency;
    const inverse = toCurrency + fromCurrency;

    let pair, op, pairBase, pairQuote;
    if (PAIR_PRIORITY.includes(direct)) {
      pair = direct; op = 'mul'; pairBase = fromCurrency; pairQuote = toCurrency;
    } else if (PAIR_PRIORITY.includes(inverse)) {
      pair = inverse; op = 'div'; pairBase = toCurrency; pairQuote = fromCurrency;
    } else {
      // Fallback: prefer direct
      pair = direct; op = 'mul'; pairBase = fromCurrency; pairQuote = toCurrency;
    }

    const estimateRate = getApproxPairRate(pairBase, pairQuote);
    const decimals = pairQuote === 'JPY' || pairQuote === 'INR' ? 3 : 5;

    return {
      mode: 'external',
      pair,
      slash: formatPairSlash(pair),
      pairBase,
      pairQuote,
      op,
      estimateRate,
      decimals,
    };
  }

  function applyConversion(amountInQuote, convSpec, rateValue) {
    if (!convSpec || convSpec.mode === 'identity') return amountInQuote;
    if (!Number.isFinite(rateValue) || rateValue <= 0) return NaN;
    return convSpec.op === 'div' ? amountInQuote / rateValue : amountInQuote * rateValue;
  }

  function conversionFactor(convSpec, rateValue) {
    if (!convSpec || convSpec.mode === 'identity') return 1;
    if (!Number.isFinite(rateValue) || rateValue <= 0) return NaN;
    return convSpec.op === 'div' ? 1 / rateValue : rateValue;
  }

  window.TT.fx = {
    APPROX_USD_PER_UNIT,
    getApproxPairRate,
    resolveConversion,
    applyConversion,
    conversionFactor,
    formatPairSlash,
  };
})();
