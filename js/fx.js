/* ============================================================================
   js/fx.js — Canonical Currency Conversion Pair Resolver & Reference Estimates
   Covers ALL 28 G8 pairs + exotic & account currencies (zero silent || 1 bugs)
   ============================================================================ */
(function () {
  window.TT = window.TT || {};

  // Approximate USD value per 1 unit of currency — ONLY used as fallback rough
  // estimate when user leaves a required conversion rate blank (always tagged!).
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
    SGD: 1 / 1.342,
    HKD: 1 / 7.775,
    MXN: 1 / 20.35,
    ZAR: 1 / 18.12,
    TRY: 1 / 34.85,
    SEK: 1 / 10.92,
    NOK: 1 / 11.08,
    CNH: 1 / 7.255,
  };

  // Canonical market quoting order (base first) so we ask users for the familiar pair
  const PAIR_PRIORITY = [
    'EURUSD', 'GBPUSD', 'AUDUSD', 'NZDUSD',
    'USDJPY', 'USDCHF', 'USDCAD', 'USDINR', 'USDSGD', 'USDHKD', 'USDMXN', 'USDZAR', 'USDTRY', 'USDSEK', 'USDNOK', 'USDCNH',
    'EURGBP', 'EURJPY', 'EURCHF', 'EURCAD', 'EURAUD', 'EURNZD', 'EURINR', 'EURSGD', 'EURTRY', 'EURSEK', 'EURNOK', 'EURMXN', 'EURZAR',
    'GBPJPY', 'GBPCHF', 'GBPCAD', 'GBPAUD', 'GBPNZD', 'GBPINR', 'GBPSGD', 'GBPTRY',
    'AUDJPY', 'AUDCHF', 'AUDCAD', 'AUDNZD', 'AUDINR', 'AUDSGD',
    'NZDJPY', 'NZDCHF', 'NZDCAD', 'NZDINR', 'NZDSGD',
    'CADJPY', 'CADCHF', 'CADINR', 'CADSGD',
    'CHFJPY', 'CHFINR', 'CHFSGD',
    'SGDJPY', 'SGDINR',
  ];

  function rateDecimalsForQuote(quote) {
    if (quote === 'JPY') return 3;
    if (quote === 'MXN' || quote === 'ZAR' || quote === 'TRY' || quote === 'SEK' || quote === 'NOK' || quote === 'INR' || quote === 'CNH' || quote === 'HKD') {
      return 4;
    }
    return 5;
  }

  function getApproxPairRate(base, quote) {
    const uBase = APPROX_USD_PER_UNIT[base];
    const uQuote = APPROX_USD_PER_UNIT[quote];
    if (uBase === undefined || uQuote === undefined) return NaN;
    const raw = uBase / uQuote;
    const dec = rateDecimalsForQuote(quote);
    return Number(raw.toFixed(dec));
  }

  function formatPairSlash(pair) {
    return `${pair.slice(0, 3)}/${pair.slice(3)}`;
  }

  /**
   * Resolve how to convert 1 unit of `fromCurrency` into `toCurrency` (account currency).
   * - If `from === to`: mode 'identity' (rate = 1)
   * - If `allowInstrumentPrice` & FX pair's base === accountCurrency: mode 'instrument' (divides by instrument price!)
   * - Otherwise: mode 'external', naming the canonical pair and whether to multiply or divide!
   */
  function resolveConversion(fromCurrency, toCurrency, instrument, allowInstrumentPrice = false) {
    if (fromCurrency === toCurrency) {
      return { mode: 'identity', op: 'mul', pair: null, rate: 1, estimateRate: 1, decimals: 5 };
    }

    if (
      allowInstrumentPrice &&
      instrument &&
      instrument.assetClass === 'forex' &&
      instrument.base === toCurrency &&
      instrument.quote === fromCurrency
    ) {
      const approx = Number(instrument.exampleEntry) || getApproxPairRate(instrument.base, instrument.quote);
      return {
        mode: 'instrument',
        pair: instrument.symbol,
        slash: `${instrument.base}/${instrument.quote}`,
        op: 'div',
        estimateRate: approx,
        decimals: instrument.priceDecimals || rateDecimalsForQuote(instrument.quote),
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
      pair = direct; op = 'mul'; pairBase = fromCurrency; pairQuote = toCurrency;
    }

    const estimateRate = getApproxPairRate(pairBase, pairQuote);
    const decimals = rateDecimalsForQuote(pairQuote);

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
