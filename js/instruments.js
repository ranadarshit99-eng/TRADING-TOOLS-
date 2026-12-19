/* ============================================================================
   js/instruments.js — Complete Global Instruments Catalog (64 Instruments)
   ALL 28 G8 Forex pairs + 10 Exotics + 5 Metals + 2 Oil + 7 Indices + 12 Crypto
   Single source of truth: getPipConfig(inst, opts)
   ============================================================================ */
(function () {
  window.TT = window.TT || {};

  // Account currencies available in dropdowns
  const CURRENCIES = {
    USD: { code: 'USD', name: 'US Dollar', symbol: '$', decimals: 2, flag: 'US' },
    EUR: { code: 'EUR', name: 'Euro', symbol: '€', decimals: 2, flag: 'EU' },
    GBP: { code: 'GBP', name: 'British Pound', symbol: '£', decimals: 2, flag: 'GB' },
    JPY: { code: 'JPY', name: 'Japanese Yen', symbol: '¥', decimals: 0, flag: 'JP' },
    AUD: { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', decimals: 2, flag: 'AU' },
    CAD: { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$', decimals: 2, flag: 'CA' },
    CHF: { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF ', decimals: 2, flag: 'CH' },
    NZD: { code: 'NZD', name: 'New Zealand Dollar', symbol: 'NZ$', decimals: 2, flag: 'NZ' },
    INR: { code: 'INR', name: 'Indian Rupee', symbol: '₹', decimals: 2, flag: 'IN' },
    SGD: { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$', decimals: 2, flag: 'SG' },
  };

  // Extra quote-currency flags for exotics
  const EXTRA_FLAGS = {
    MXN: 'MX',
    ZAR: 'ZA',
    HKD: 'HK',
    TRY: 'TR',
    SEK: 'SE',
    NOK: 'NO',
    CNH: 'CN',
    XAU: 'XAU',
    XAG: 'XAG',
  };

  const CATEGORIES = [
    { id: 'popular', label: 'Popular' },
    { id: 'majors', label: 'Forex majors (7)' },
    { id: 'crosses', label: 'Forex crosses (21)' },
    { id: 'exotics', label: 'Forex exotics (10)' },
    { id: 'metals', label: 'Metals' },
    { id: 'commodities', label: 'Commodities' },
    { id: 'indices', label: 'Indices' },
    { id: 'crypto', label: 'Crypto' },
  ];

  // Compact FX helper ensuring exact standard specs across all 38 FX pairs
  function fxPair(symbol, name, category, exampleEntry, stopDist, defaultStopPips = '20') {
    const base = symbol.slice(0, 3);
    const quote = symbol.slice(3);
    const isJpy = quote === 'JPY';
    const isHighQuote = quote === 'MXN' || quote === 'ZAR' || quote === 'TRY' || quote === 'SEK' || quote === 'NOK' || quote === 'INR' || quote === 'CNH' || quote === 'HKD';
    const pipSize = isJpy ? 0.01 : 0.0001;
    const priceDecimals = isJpy ? 3 : (isHighQuote ? 4 : 5);
    const entryNum = Number(exampleEntry);
    const stopNum = entryNum - stopDist;
    const targetNum = entryNum + stopDist * 2;
    return {
      symbol, name, category, assetClass: 'forex',
      base, quote, unitLabel: base, unitsPerLot: 100000, pipSize,
      priceDecimals,
      exampleEntry: entryNum.toFixed(priceDecimals),
      exampleStop: stopNum.toFixed(priceDecimals),
      exampleTarget: targetNum.toFixed(priceDecimals),
      lotStep: 0.01,
      defaultStopPips,
    };
  }

  const INSTRUMENTS = [
    // ---- Popular ----
    {
      symbol: 'XAUUSD', name: 'Gold / US Dollar', category: 'popular', assetClass: 'metal',
      base: 'XAU', quote: 'USD', unitLabel: 'oz', unitsPerLot: 100, pipSize: 0.10,
      pipOptions: [
        { value: '0.10', label: '0.10', sub: 'std · $10/lot' },
        { value: '0.01', label: '0.01', sub: '$1/lot' },
        { value: '1', label: '1.00', sub: '$100/lot' },
      ],
      priceDecimals: 2, exampleEntry: '2650.00', exampleStop: '2640.00', exampleTarget: '2670.00',
      lotStep: 0.01, defaultStopPips: '20', metalTheme: 'gold',
    },
    {
      symbol: 'BTCUSD', name: 'Bitcoin / US Dollar', category: 'popular', assetClass: 'crypto',
      base: 'BTC', quote: 'USD', unitLabel: 'BTC', unitsPerLot: 1, pipSize: 1,
      priceDecimals: 2, exampleEntry: '95000.00', exampleStop: '93500.00', exampleTarget: '98000.00',
      lotStep: 0.001, defaultStopPips: '1500', cryptoIcon: { bg: '#f59e0b', fg: '#ffffff', text: '₿' },
    },
    {
      symbol: 'ETHUSD', name: 'Ethereum / US Dollar', category: 'popular', assetClass: 'crypto',
      base: 'ETH', quote: 'USD', unitLabel: 'ETH', unitsPerLot: 1, pipSize: 0.1,
      priceDecimals: 2, exampleEntry: '3400.00', exampleStop: '3320.00', exampleTarget: '3560.00',
      lotStep: 0.01, defaultStopPips: '800', cryptoIcon: { bg: '#3b4a7a', fg: '#e2e8f0', text: 'Ξ' },
    },

    // ---- ALL 7 Forex Majors ----
    fxPair('EURUSD', 'Euro / US Dollar', 'majors', 1.08500, 0.00200, '20'),
    fxPair('GBPUSD', 'British Pound / US Dollar', 'majors', 1.27000, 0.00200, '20'),
    fxPair('USDJPY', 'US Dollar / Japanese Yen', 'majors', 153.500, 0.200, '20'),
    fxPair('USDCHF', 'US Dollar / Swiss Franc', 'majors', 0.88500, 0.00200, '20'),
    fxPair('USDCAD', 'US Dollar / Canadian Dollar', 'majors', 1.40000, 0.00200, '20'),
    fxPair('AUDUSD', 'Australian Dollar / US Dollar', 'majors', 0.65000, 0.00200, '20'),
    fxPair('NZDUSD', 'New Zealand Dollar / US Dollar', 'majors', 0.59000, 0.00200, '20'),

    // ---- ALL 21 G8 Forex Crosses (7 majors + 21 crosses = all 28 standard pairs!) ----
    fxPair('EURGBP', 'Euro / British Pound', 'crosses', 0.85430, 0.00200, '20'),
    fxPair('EURJPY', 'Euro / Japanese Yen', 'crosses', 166.550, 0.250, '25'),
    fxPair('EURCHF', 'Euro / Swiss Franc', 'crosses', 0.96020, 0.00200, '20'),
    fxPair('EURCAD', 'Euro / Canadian Dollar', 'crosses', 1.51900, 0.00250, '25'),
    fxPair('EURAUD', 'Euro / Australian Dollar', 'crosses', 1.66920, 0.00250, '25'),
    fxPair('EURNZD', 'Euro / New Zealand Dollar', 'crosses', 1.83900, 0.00300, '30'),

    fxPair('GBPJPY', 'British Pound / Japanese Yen', 'crosses', 194.950, 0.300, '30'),
    fxPair('GBPCHF', 'British Pound / Swiss Franc', 'crosses', 1.12400, 0.00250, '25'),
    fxPair('GBPCAD', 'British Pound / Canadian Dollar', 'crosses', 1.77800, 0.00300, '30'),
    fxPair('GBPAUD', 'British Pound / Australian Dollar', 'crosses', 1.95380, 0.00300, '30'),
    fxPair('GBPNZD', 'British Pound / New Zealand Dollar', 'crosses', 2.15250, 0.00350, '35'),

    fxPair('AUDJPY', 'Australian Dollar / Japanese Yen', 'crosses', 99.780, 0.200, '20'),
    fxPair('AUDCHF', 'Australian Dollar / Swiss Franc', 'crosses', 0.57530, 0.00200, '20'),
    fxPair('AUDCAD', 'Australian Dollar / Canadian Dollar', 'crosses', 0.91000, 0.00200, '20'),
    fxPair('AUDNZD', 'Australian Dollar / New Zealand Dollar', 'crosses', 1.10170, 0.00200, '20'),

    fxPair('NZDJPY', 'New Zealand Dollar / Japanese Yen', 'crosses', 90.570, 0.200, '20'),
    fxPair('NZDCHF', 'New Zealand Dollar / Swiss Franc', 'crosses', 0.52220, 0.00200, '20'),
    fxPair('NZDCAD', 'New Zealand Dollar / Canadian Dollar', 'crosses', 0.82600, 0.00200, '20'),

    fxPair('CADJPY', 'Canadian Dollar / Japanese Yen', 'crosses', 109.640, 0.200, '20'),
    fxPair('CADCHF', 'Canadian Dollar / Swiss Franc', 'crosses', 0.63210, 0.00200, '20'),

    fxPair('CHFJPY', 'Swiss Franc / Japanese Yen', 'crosses', 173.450, 0.250, '25'),

    // ---- 10 Popular Forex Exotics ----
    fxPair('USDMXN', 'US Dollar / Mexican Peso', 'exotics', 20.3500, 0.0500, '500'),
    fxPair('USDZAR', 'US Dollar / South African Rand', 'exotics', 18.1200, 0.0500, '500'),
    fxPair('USDSGD', 'US Dollar / Singapore Dollar', 'exotics', 1.3420, 0.0025, '25'),
    fxPair('USDHKD', 'US Dollar / Hong Kong Dollar', 'exotics', 7.7750, 0.0050, '50'),
    fxPair('USDTRY', 'US Dollar / Turkish Lira', 'exotics', 34.8500, 0.1000, '1000'),
    fxPair('USDSEK', 'US Dollar / Swedish Krona', 'exotics', 10.9200, 0.0300, '300'),
    fxPair('USDNOK', 'US Dollar / Norwegian Krone', 'exotics', 11.0800, 0.0300, '300'),
    fxPair('USDINR', 'US Dollar / Indian Rupee', 'exotics', 84.5000, 0.1000, '1000'),
    fxPair('USDCNH', 'US Dollar / Offshore Chinese Yuan', 'exotics', 7.2550, 0.0100, '100'),
    fxPair('EURTRY', 'Euro / Turkish Lira', 'exotics', 37.8100, 0.1000, '1000'),

    // ---- Metals ----
    {
      symbol: 'XAGUSD', name: 'Silver / US Dollar', category: 'metals', assetClass: 'metal',
      base: 'XAG', quote: 'USD', unitLabel: 'oz', unitsPerLot: 5000, pipSize: 0.01,
      pipOptions: [
        { value: '0.01', label: '0.01', sub: 'std · $50/lot' },
        { value: '0.001', label: '0.001', sub: '$5/lot' },
      ],
      priceDecimals: 3, exampleEntry: '30.500', exampleStop: '30.300', exampleTarget: '30.900',
      lotStep: 0.01, defaultStopPips: '20', metalTheme: 'silver',
    },
    {
      symbol: 'XAUEUR', name: 'Gold / Euro', category: 'metals', assetClass: 'metal',
      base: 'XAU', quote: 'EUR', unitLabel: 'oz', unitsPerLot: 100, pipSize: 0.10,
      pipOptions: [
        { value: '0.10', label: '0.10', sub: 'std · €10/lot' },
        { value: '0.01', label: '0.01', sub: '€1/lot' },
        { value: '1', label: '1.00', sub: '€100/lot' },
      ],
      priceDecimals: 2, exampleEntry: '2442.00', exampleStop: '2432.00', exampleTarget: '2462.00',
      lotStep: 0.01, defaultStopPips: '20', metalTheme: 'gold',
    },
    {
      symbol: 'XPTUSD', name: 'Platinum / US Dollar', category: 'metals', assetClass: 'metal',
      base: 'XPT', quote: 'USD', unitLabel: 'oz', unitsPerLot: 100, pipSize: 0.10,
      priceDecimals: 2, exampleEntry: '945.00', exampleStop: '935.00', exampleTarget: '965.00',
      lotStep: 0.01, defaultStopPips: '50', metalTheme: 'platinum',
    },
    {
      symbol: 'XPDUSD', name: 'Palladium / US Dollar', category: 'metals', assetClass: 'metal',
      base: 'XPD', quote: 'USD', unitLabel: 'oz', unitsPerLot: 100, pipSize: 0.10,
      priceDecimals: 2, exampleEntry: '980.00', exampleStop: '965.00', exampleTarget: '1010.00',
      lotStep: 0.01, defaultStopPips: '50', metalTheme: 'silver',
    },

    // ---- Commodities (Crude Oil) ----
    {
      symbol: 'WTIUSD', name: 'WTI Crude Oil / USD', category: 'commodities', assetClass: 'commodity',
      base: 'WTI', quote: 'USD', unitLabel: 'bbl', unitsPerLot: 1000, pipSize: 0.01,
      priceDecimals: 2, exampleEntry: '70.50', exampleStop: '69.80', exampleTarget: '71.90',
      lotStep: 0.01, defaultStopPips: '50', badge: { bg: '#0f172a', text: 'OIL', stroke: '#f59e0b' },
    },
    {
      symbol: 'UKOUSD', name: 'Brent Crude Oil / USD', category: 'commodities', assetClass: 'commodity',
      base: 'UKO', quote: 'USD', unitLabel: 'bbl', unitsPerLot: 1000, pipSize: 0.01,
      priceDecimals: 2, exampleEntry: '74.20', exampleStop: '73.50', exampleTarget: '75.60',
      lotStep: 0.01, defaultStopPips: '50', badge: { bg: '#1e293b', text: 'BRN', stroke: '#38bdf8' },
    },

    // ---- Indices ($1 per point per lot default; toggle custom broker point value) ----
    {
      symbol: 'US30', name: 'Dow Jones 30', category: 'indices', assetClass: 'index',
      base: 'US30', quote: 'USD', unitLabel: 'pts', unitsPerLot: 1, pipSize: 1,
      priceDecimals: 1, exampleEntry: '43500.0', exampleStop: '43400.0', exampleTarget: '43700.0',
      lotStep: 0.01, defaultStopPips: '100', badge: { bg: '#1d4ed8', text: 'US' },
    },
    {
      symbol: 'US100', name: 'Nasdaq 100', category: 'indices', assetClass: 'index',
      base: 'US100', quote: 'USD', unitLabel: 'pts', unitsPerLot: 1, pipSize: 1,
      priceDecimals: 1, exampleEntry: '20800.0', exampleStop: '20720.0', exampleTarget: '20960.0',
      lotStep: 0.01, defaultStopPips: '80', badge: { bg: '#2563eb', text: 'US' },
    },
    {
      symbol: 'US500', name: 'S&P 500', category: 'indices', assetClass: 'index',
      base: 'US500', quote: 'USD', unitLabel: 'pts', unitsPerLot: 1, pipSize: 1,
      priceDecimals: 1, exampleEntry: '5950.0', exampleStop: '5925.0', exampleTarget: '6000.0',
      lotStep: 0.01, defaultStopPips: '25', badge: { bg: '#1e40af', text: 'US' },
    },
    {
      symbol: 'GER40', name: 'DAX 40 Germany', category: 'indices', assetClass: 'index',
      base: 'GER40', quote: 'USD', unitLabel: 'pts', unitsPerLot: 1, pipSize: 1,
      priceDecimals: 1, exampleEntry: '19400.0', exampleStop: '19320.0', exampleTarget: '19560.0',
      lotStep: 0.01, defaultStopPips: '80', badge: { bg: '#1e3a8a', text: 'DE' },
    },
    {
      symbol: 'UK100', name: 'FTSE 100 UK', category: 'indices', assetClass: 'index',
      base: 'UK100', quote: 'USD', unitLabel: 'pts', unitsPerLot: 1, pipSize: 1,
      priceDecimals: 1, exampleEntry: '8250.0', exampleStop: '8220.0', exampleTarget: '8310.0',
      lotStep: 0.01, defaultStopPips: '30', badge: { bg: '#1d4ed8', text: 'UK' },
    },
    {
      symbol: 'JP225', name: 'Nikkei 225 Japan', category: 'indices', assetClass: 'index',
      base: 'JP225', quote: 'USD', unitLabel: 'pts', unitsPerLot: 1, pipSize: 1,
      priceDecimals: 0, exampleEntry: '39200', exampleStop: '39050', exampleTarget: '39500',
      lotStep: 0.01, defaultStopPips: '150', badge: { bg: '#991b1b', text: 'JP' },
    },
    {
      symbol: 'AUS200', name: 'ASX 200 Australia', category: 'indices', assetClass: 'index',
      base: 'AUS200', quote: 'USD', unitLabel: 'pts', unitsPerLot: 1, pipSize: 1,
      priceDecimals: 1, exampleEntry: '8280.0', exampleStop: '8250.0', exampleTarget: '8340.0',
      lotStep: 0.01, defaultStopPips: '30', badge: { bg: '#0f766e', text: 'AU' },
    },

    // ---- Crypto (12 major coins with accurate tick sizes & coin rounding steps!) ----
    {
      symbol: 'SOLUSD', name: 'Solana / US Dollar', category: 'crypto', assetClass: 'crypto',
      base: 'SOL', quote: 'USD', unitLabel: 'SOL', unitsPerLot: 1, pipSize: 0.01,
      priceDecimals: 2, exampleEntry: '215.00', exampleStop: '205.00', exampleTarget: '235.00',
      lotStep: 0.1, defaultStopPips: '1000', cryptoIcon: { bg: '#0f172a', fg: '#2dd4bf', text: '≡' },
    },
    {
      symbol: 'XRPUSD', name: 'Ripple / US Dollar', category: 'crypto', assetClass: 'crypto',
      base: 'XRP', quote: 'USD', unitLabel: 'XRP', unitsPerLot: 1, pipSize: 0.0001,
      priceDecimals: 4, exampleEntry: '1.4500', exampleStop: '1.3800', exampleTarget: '1.5900',
      lotStep: 1, defaultStopPips: '700', cryptoIcon: { bg: '#1d4ed8', fg: '#ffffff', text: 'XR' },
    },
    {
      symbol: 'BNBUSD', name: 'BNB / US Dollar', category: 'crypto', assetClass: 'crypto',
      base: 'BNB', quote: 'USD', unitLabel: 'BNB', unitsPerLot: 1, pipSize: 0.1,
      priceDecimals: 2, exampleEntry: '640.00', exampleStop: '615.00', exampleTarget: '690.00',
      lotStep: 0.01, defaultStopPips: '250', cryptoIcon: { bg: '#ca8a04', fg: '#fef9c3', text: 'BN' },
    },
    {
      symbol: 'ADAUSD', name: 'Cardano / US Dollar', category: 'crypto', assetClass: 'crypto',
      base: 'ADA', quote: 'USD', unitLabel: 'ADA', unitsPerLot: 1, pipSize: 0.0001,
      priceDecimals: 4, exampleEntry: '0.8500', exampleStop: '0.8000', exampleTarget: '0.9500',
      lotStep: 1, defaultStopPips: '500', cryptoIcon: { bg: '#1e40af', fg: '#93c5fd', text: 'AD' },
    },
    {
      symbol: 'DOGEUSD', name: 'Dogecoin / US Dollar', category: 'crypto', assetClass: 'crypto',
      base: 'DOGE', quote: 'USD', unitLabel: 'DOGE', unitsPerLot: 1, pipSize: 0.00001,
      priceDecimals: 5, exampleEntry: '0.32000', exampleStop: '0.30000', exampleTarget: '0.36000',
      lotStep: 1, defaultStopPips: '2000', cryptoIcon: { bg: '#a16207', fg: '#fef08a', text: 'Ð' },
    },
    {
      symbol: 'AVAXUSD', name: 'Avalanche / US Dollar', category: 'crypto', assetClass: 'crypto',
      base: 'AVAX', quote: 'USD', unitLabel: 'AVAX', unitsPerLot: 1, pipSize: 0.01,
      priceDecimals: 2, exampleEntry: '42.00', exampleStop: '39.50', exampleTarget: '47.00',
      lotStep: 0.1, defaultStopPips: '250', cryptoIcon: { bg: '#b91c1c', fg: '#ffffff', text: 'AV' },
    },
    {
      symbol: 'LINKUSD', name: 'Chainlink / US Dollar', category: 'crypto', assetClass: 'crypto',
      base: 'LINK', quote: 'USD', unitLabel: 'LINK', unitsPerLot: 1, pipSize: 0.001,
      priceDecimals: 3, exampleEntry: '21.500', exampleStop: '20.200', exampleTarget: '24.100',
      lotStep: 0.1, defaultStopPips: '1300', cryptoIcon: { bg: '#2563eb', fg: '#ffffff', text: 'LN' },
    },
    {
      symbol: 'LTCUSD', name: 'Litecoin / US Dollar', category: 'crypto', assetClass: 'crypto',
      base: 'LTC', quote: 'USD', unitLabel: 'LTC', unitsPerLot: 1, pipSize: 0.01,
      priceDecimals: 2, exampleEntry: '105.00', exampleStop: '100.00', exampleTarget: '115.00',
      lotStep: 0.01, defaultStopPips: '500', cryptoIcon: { bg: '#475569', fg: '#f8fafc', text: 'Ł' },
    },
    {
      symbol: 'DOTUSD', name: 'Polkadot / US Dollar', category: 'crypto', assetClass: 'crypto',
      base: 'DOT', quote: 'USD', unitLabel: 'DOT', unitsPerLot: 1, pipSize: 0.001,
      priceDecimals: 3, exampleEntry: '7.500', exampleStop: '7.000', exampleTarget: '8.500',
      lotStep: 0.1, defaultStopPips: '500', cryptoIcon: { bg: '#be185d', fg: '#ffffff', text: 'DT' },
    },
    {
      symbol: 'SHIBUSD', name: 'Shiba Inu / US Dollar', category: 'crypto', assetClass: 'crypto',
      base: 'SHIB', quote: 'USD', unitLabel: 'SHIB', unitsPerLot: 1, pipSize: 0.000001,
      priceDecimals: 6, exampleEntry: '0.000025', exampleStop: '0.000022', exampleTarget: '0.000031',
      lotStep: 1000, defaultStopPips: '3', cryptoIcon: { bg: '#c2410c', fg: '#fef3c7', text: 'SH' },
    },
  ];

  const INSTRUMENT_MAP = Object.fromEntries(INSTRUMENTS.map((i) => [i.symbol, i]));

  function getInstrument(symbol) {
    return INSTRUMENT_MAP[symbol] || INSTRUMENT_MAP.EURUSD;
  }

  /**
   * Single source of truth for pip size, contract size, and labels across ALL tools.
   * Respects optional per-asset overrides (`pipSizeOverride`, `pointValueOverride`, `unitsPerLotOverride`).
   */
  function getPipConfig(inst, opts = {}) {
    const isCrypto = inst.assetClass === 'crypto';
    const isIndex = inst.assetClass === 'index';
    const isMetal = inst.assetClass === 'metal';
    const isCommodity = inst.assetClass === 'commodity';

    let pipSize = inst.pipSize;
    if (opts.pipSizeOverride !== undefined && Number(opts.pipSizeOverride) > 0) {
      pipSize = Number(opts.pipSizeOverride);
    }

    let unitsPerLot = inst.unitsPerLot;
    if (opts.unitsPerLotOverride !== undefined && Number(opts.unitsPerLotOverride) > 0) {
      unitsPerLot = Number(opts.unitsPerLotOverride);
    } else if (isIndex && opts.pointValueOverride !== undefined && Number(opts.pointValueOverride) > 0) {
      // On indices, point value per lot acts identically to unitsPerLot * 1 point
      unitsPerLot = Number(opts.pointValueOverride);
    }

    let pipNoun = 'pips';
    let pipSingular = 'pip';
    let sizeNoun = 'lots';
    let sizeSingular = 'lot';
    if (isIndex) {
      pipNoun = 'points'; pipSingular = 'point';
    } else if (isCrypto) {
      pipNoun = 'ticks'; pipSingular = 'tick';
      sizeNoun = inst.base; sizeSingular = inst.base;
    } else if (isCommodity) {
      pipNoun = 'pips'; pipSingular = 'pip';
    }

    return {
      pipSize,
      unitsPerLot,
      pipNoun,
      pipSingular,
      sizeNoun,
      sizeSingular,
      isCrypto,
      isIndex,
      isMetal,
      isCommodity,
      quote: inst.quote,
      base: inst.base,
      lotStep: inst.lotStep,
      priceDecimals: inst.priceDecimals,
    };
  }

  // ---- Crisp inline SVG circular flag / icon badges (zero external deps) ----
  let svgUid = 0;
  function nextUid(prefix) {
    svgUid += 1;
    return `${prefix}_${svgUid}`;
  }

  function flagArtwork(code) {
    switch (code) {
      case 'US':
        return `
          <rect width="24" height="24" fill="#b91c1c"/>
          <rect y="3.4" width="24" height="3.2" fill="#f8fafc"/>
          <rect y="9.8" width="24" height="3.2" fill="#f8fafc"/>
          <rect y="16.2" width="24" height="3.2" fill="#f8fafc"/>
          <rect width="12.5" height="12.5" fill="#1e3a8a"/>
          <circle cx="3.5" cy="3.5" r="0.9" fill="#f8fafc"/>
          <circle cx="7" cy="3.5" r="0.9" fill="#f8fafc"/>
          <circle cx="10" cy="3.5" r="0.9" fill="#f8fafc"/>
          <circle cx="5.2" cy="6.6" r="0.9" fill="#f8fafc"/>
          <circle cx="8.7" cy="6.6" r="0.9" fill="#f8fafc"/>
          <circle cx="3.5" cy="9.6" r="0.9" fill="#f8fafc"/>
          <circle cx="7" cy="9.6" r="0.9" fill="#f8fafc"/>
          <circle cx="10" cy="9.6" r="0.9" fill="#f8fafc"/>
        `;
      case 'EU':
        return `
          <rect width="24" height="24" fill="#1d4ed8"/>
          <circle cx="12" cy="12" r="6.8" fill="none" stroke="#facc15" stroke-width="1.6" stroke-dasharray="1.3 2.26"/>
        `;
      case 'GB':
        return `
          <rect width="24" height="24" fill="#1e3a8a"/>
          <path d="M0 0L24 24M24 0L0 24" stroke="#f8fafc" stroke-width="4.5"/>
          <path d="M0 0L24 24M24 0L0 24" stroke="#dc2626" stroke-width="2.1"/>
          <path d="M12 0V24M0 12H24" stroke="#f8fafc" stroke-width="6.4"/>
          <path d="M12 0V24M0 12H24" stroke="#dc2626" stroke-width="3.6"/>
        `;
      case 'JP':
        return `
          <rect width="24" height="24" fill="#f8fafc"/>
          <circle cx="12" cy="12" r="5.6" fill="#dc2626"/>
        `;
      case 'CH':
        return `
          <rect width="24" height="24" fill="#dc2626"/>
          <rect x="10" y="5" width="4" height="14" rx="0.6" fill="#f8fafc"/>
          <rect x="5" y="10" width="14" height="4" rx="0.6" fill="#f8fafc"/>
        `;
      case 'CA':
        return `
          <rect width="24" height="24" fill="#f8fafc"/>
          <rect width="6.2" height="24" fill="#dc2626"/>
          <rect x="17.8" height="24" width="6.2" fill="#dc2626"/>
          <path d="M12 6.5l1.3 3.2 2.9-.7-1.4 2.6 1.7 1.2-2.7.5-.3 2.3-1-.5v2.4h-1v-2.4l-1 .5-.3-2.3-2.7-.5 1.7-1.2-1.4-2.6 2.9.7z" fill="#dc2626"/>
        `;
      case 'AU':
        return `
          <rect width="24" height="24" fill="#1e3a8a"/>
          <path d="M0 0L12 12M12 0L0 12" stroke="#f8fafc" stroke-width="2.4"/>
          <path d="M0 0L12 12M12 0L0 12" stroke="#dc2626" stroke-width="1.1"/>
          <path d="M6 0V12M0 6H12" stroke="#f8fafc" stroke-width="3.2"/>
          <path d="M6 0V12M0 6H12" stroke="#dc2626" stroke-width="1.6"/>
          <circle cx="17.5" cy="7" r="1.2" fill="#f8fafc"/>
          <circle cx="19.8" cy="11.5" r="1.1" fill="#f8fafc"/>
          <circle cx="16.5" cy="14.5" r="1.2" fill="#f8fafc"/>
          <circle cx="18.2" cy="18.5" r="1" fill="#f8fafc"/>
          <circle cx="6.2" cy="18" r="1.6" fill="#f8fafc"/>
        `;
      case 'NZ':
        return `
          <rect width="24" height="24" fill="#1e3a8a"/>
          <path d="M0 0L12 12M12 0L0 12" stroke="#f8fafc" stroke-width="2.4"/>
          <path d="M0 0L12 12M12 0L0 12" stroke="#dc2626" stroke-width="1.1"/>
          <path d="M6 0V12M0 6H12" stroke="#f8fafc" stroke-width="3.2"/>
          <path d="M6 0V12M0 6H12" stroke="#dc2626" stroke-width="1.6"/>
          <circle cx="18" cy="6.8" r="1.3" fill="#ef4444" stroke="#f8fafc" stroke-width="0.6"/>
          <circle cx="20.2" cy="11.4" r="1.1" fill="#ef4444" stroke="#f8fafc" stroke-width="0.6"/>
          <circle cx="16.2" cy="13" r="1.1" fill="#ef4444" stroke="#f8fafc" stroke-width="0.6"/>
          <circle cx="18.2" cy="17.6" r="1.3" fill="#ef4444" stroke="#f8fafc" stroke-width="0.6"/>
        `;
      case 'IN':
        return `
          <rect width="24" height="8" fill="#f97316"/>
          <rect y="8" width="24" height="8" fill="#f8fafc"/>
          <rect y="16" width="24" height="8" fill="#16a34a"/>
          <circle cx="12" cy="12" r="2.7" fill="none" stroke="#1e3a8a" stroke-width="1.1"/>
        `;
      case 'SG':
        return `
          <rect width="24" height="12" fill="#dc2626"/>
          <rect y="12" width="24" height="12" fill="#f8fafc"/>
          <circle cx="7.5" cy="6.2" r="3.4" fill="#f8fafc"/>
          <circle cx="8.9" cy="6.2" r="2.9" fill="#dc2626"/>
        `;
      case 'MX':
        return `
          <rect width="8" height="24" fill="#15803d"/>
          <rect x="8" width="8" height="24" fill="#f8fafc"/>
          <rect x="16" width="8" height="24" fill="#dc2626"/>
          <circle cx="12" cy="12" r="2.2" fill="#92400e"/>
        `;
      case 'ZA':
        return `
          <rect width="24" height="12" fill="#dc2626"/>
          <rect y="12" width="24" height="12" fill="#1d4ed8"/>
          <path d="M0 0L11 12L0 24H5L14 14H24V10H14L5 0Z" fill="#15803d"/>
          <path d="M0 4L8 12L0 20Z" fill="#0f172a"/>
        `;
      case 'HK':
        return `
          <rect width="24" height="24" fill="#dc2626"/>
          <circle cx="12" cy="12" r="4.8" fill="none" stroke="#f8fafc" stroke-width="2" stroke-dasharray="2.4 2.1"/>
        `;
      case 'TR':
        return `
          <rect width="24" height="24" fill="#dc2626"/>
          <circle cx="10.2" cy="12" r="4.8" fill="#f8fafc"/>
          <circle cx="11.6" cy="12" r="3.9" fill="#dc2626"/>
          <circle cx="16.4" cy="12" r="1.5" fill="#f8fafc"/>
        `;
      case 'SE':
        return `
          <rect width="24" height="24" fill="#1d4ed8"/>
          <rect x="7" width="3.8" height="24" fill="#facc15"/>
          <rect y="10.1" width="24" height="3.8" fill="#facc15"/>
        `;
      case 'NO':
        return `
          <rect width="24" height="24" fill="#dc2626"/>
          <rect x="6.2" width="5.6" height="24" fill="#f8fafc"/>
          <rect y="9.2" width="24" height="5.6" fill="#f8fafc"/>
          <rect x="7.5" width="3" height="24" fill="#1e3a8a"/>
          <rect y="10.5" width="24" height="3" fill="#1e3a8a"/>
        `;
      case 'CN':
        return `
          <rect width="24" height="24" fill="#dc2626"/>
          <circle cx="7.2" cy="7.8" r="2.6" fill="#facc15"/>
          <circle cx="12.4" cy="5.2" r="1" fill="#facc15"/>
          <circle cx="13.8" cy="8.2" r="1" fill="#facc15"/>
          <circle cx="13.2" cy="11.2" r="1" fill="#facc15"/>
        `;
      case 'XAU':
        return `
          <rect width="24" height="24" fill="#f59e0b"/>
          <path d="M6.5 15l3.2-6h4.6l3.2 6z" fill="#fef08a"/>
        `;
      default:
        return `<rect width="24" height="24" fill="#334155"/>`;
    }
  }

  function renderFlagCircle(countryCode, size = 24) {
    const cid = nextUid('fc');
    return `
      <span class="sym-icon" style="width:${size}px;height:${size}px;flex:0 0 ${size}px;">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <defs><clipPath id="${cid}"><circle cx="12" cy="12" r="11.5"/></clipPath></defs>
          <g clip-path="url(#${cid})">${flagArtwork(countryCode)}</g>
          <circle cx="12" cy="12" r="11.4" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="0.9"/>
        </svg>
      </span>
    `;
  }

  function getFlagCode(currency) {
    if (CURRENCIES[currency]) return CURRENCIES[currency].flag;
    return EXTRA_FLAGS[currency] || 'EU';
  }

  function renderInstrumentIcon(symbol, size = 24) {
    const inst = getInstrument(symbol);
    if (inst.symbol === 'XAUUSD') {
      const gid = nextUid('au');
      return `
        <span class="sym-icon" style="width:${size}px;height:${size}px;flex:0 0 ${size}px;">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <defs>
              <linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#fde047"/>
                <stop offset="55%" stop-color="#f59e0b"/>
                <stop offset="100%" stop-color="#b45309"/>
              </linearGradient>
            </defs>
            <circle cx="12" cy="12" r="11.4" fill="url(#${gid})" stroke="rgba(255,255,255,0.35)" stroke-width="0.9"/>
            <path d="M7.5 14.5l3-5h3l3 5h-9z" fill="rgba(255,255,255,0.9)" opacity="0.95"/>
            <path d="M9.5 14.5l1.5-2.6h2l1.5 2.6" fill="none" stroke="#92400e" stroke-width="0.9"/>
          </svg>
        </span>
      `;
    }
    if (inst.assetClass === 'metal' && inst.symbol !== 'XAUEUR') {
      const gid = nextUid('mt');
      const stops = inst.metalTheme === 'platinum'
        ? ['#e0f2fe', '#94a3b8', '#334155']
        : ['#f1f5f9', '#94a3b8', '#475569'];
      return `
        <span class="sym-icon" style="width:${size}px;height:${size}px;flex:0 0 ${size}px;">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <defs>
              <linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="${stops[0]}"/>
                <stop offset="50%" stop-color="${stops[1]}"/>
                <stop offset="100%" stop-color="${stops[2]}"/>
              </linearGradient>
            </defs>
            <circle cx="12" cy="12" r="11.4" fill="url(#${gid})" stroke="rgba(255,255,255,0.35)" stroke-width="0.9"/>
            <path d="M7.5 14.5l3-5h3l3 5h-9z" fill="rgba(255,255,255,0.92)"/>
          </svg>
        </span>
      `;
    }
    if (inst.assetClass === 'crypto' && inst.cryptoIcon) {
      const fs = inst.cryptoIcon.text.length > 1 ? '8.2' : '13';
      return `
        <span class="sym-icon" style="width:${size}px;height:${size}px;flex:0 0 ${size}px;">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="11.4" fill="${inst.cryptoIcon.bg}" stroke="rgba(255,255,255,0.28)" stroke-width="0.9"/>
            <text x="12" y="12.6" text-anchor="middle" dominant-baseline="central" fill="${inst.cryptoIcon.fg}" font-family="Inter,system-ui,sans-serif" font-weight="800" font-size="${fs}">${inst.cryptoIcon.text}</text>
          </svg>
        </span>
      `;
    }
    if ((inst.assetClass === 'index' || inst.assetClass === 'commodity') && inst.badge) {
      const stroke = inst.badge.stroke || 'rgba(147,197,253,0.45)';
      const fs = inst.badge.text.length > 2 ? '7.2' : '8.6';
      return `
        <span class="sym-icon" style="width:${size}px;height:${size}px;flex:0 0 ${size}px;">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="11.4" fill="${inst.badge.bg}" stroke="${stroke}" stroke-width="1"/>
            <text x="12" y="12.4" text-anchor="middle" dominant-baseline="central" fill="#eff6ff" font-family="Inter,system-ui,sans-serif" font-weight="800" font-size="${fs}" letter-spacing="0.2">${inst.badge.text}</text>
          </svg>
        </span>
      `;
    }
    // Forex pair or XAUEUR: overlapping circular flags
    const baseFlag = getFlagCode(inst.base);
    const quoteFlag = getFlagCode(inst.quote);
    const cid1 = nextUid('fpb');
    const cid2 = nextUid('fpq');
    const w = Math.round(size * 1.15);
    return `
      <span class="sym-icon sym-icon-pair" style="width:${w}px;height:${size}px;flex:0 0 ${w}px;">
        <svg viewBox="0 0 28 24" aria-hidden="true">
          <defs>
            <clipPath id="${cid2}"><circle cx="19" cy="8.5" r="7.4"/></clipPath>
            <clipPath id="${cid1}"><circle cx="9.8" cy="14.5" r="8"/></clipPath>
          </defs>
          <g transform="translate(11.6, 1.1) scale(0.62)" clip-path="url(#${cid2})">
            <g transform="translate(0,0)">${flagArtwork(quoteFlag)}</g>
          </g>
          <circle cx="19" cy="8.5" r="7.4" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="0.9"/>
          <g clip-path="url(#${cid1})">
            <g transform="translate(1.8, 6.5) scale(0.67)">${flagArtwork(baseFlag)}</g>
          </g>
          <circle cx="9.8" cy="14.5" r="8" fill="none" stroke="#0b0f17" stroke-width="1.35"/>
          <circle cx="9.8" cy="14.5" r="8" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="0.7"/>
        </svg>
      </span>
    `;
  }

  window.TT.CURRENCIES = CURRENCIES;
  window.TT.CATEGORIES = CATEGORIES;
  window.TT.INSTRUMENTS = INSTRUMENTS;
  window.TT.getInstrument = getInstrument;
  window.TT.getPipConfig = getPipConfig;
  window.TT.renderFlagCircle = renderFlagCircle;
  window.TT.renderInstrumentIcon = renderInstrumentIcon;
})();
