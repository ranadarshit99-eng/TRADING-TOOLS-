/* ============================================================================
   js/instruments.js — Instruments Catalog, Currencies & Crisp Inline SVG Icons
   ============================================================================ */
(function () {
  window.TT = window.TT || {};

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
  };

  // Exact instruments grouped like the reference UI
  const CATEGORIES = [
    { id: 'popular', label: 'Popular' },
    { id: 'majors', label: 'Forex majors' },
    { id: 'crosses', label: 'Forex crosses' },
    { id: 'metals', label: 'Metals' },
    { id: 'indices', label: 'Indices' },
    { id: 'crypto', label: 'Crypto' },
  ];

  const INSTRUMENTS = [
    // Popular
    {
      symbol: 'XAUUSD', name: 'Gold / US Dollar', category: 'popular', assetClass: 'metal',
      base: 'XAU', quote: 'USD', unitLabel: 'oz', unitsPerLot: 100, pipSize: 0.10, altPipSize: 0.01,
      priceDecimals: 2, exampleEntry: '2650.00', exampleStop: '2640.00', exampleTarget: '2670.00',
      lotStep: 0.01, defaultStopPips: '20',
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

    // Forex majors
    {
      symbol: 'EURUSD', name: 'Euro / US Dollar', category: 'majors', assetClass: 'forex',
      base: 'EUR', quote: 'USD', unitLabel: 'EUR', unitsPerLot: 100000, pipSize: 0.0001,
      priceDecimals: 5, exampleEntry: '1.08500', exampleStop: '1.08300', exampleTarget: '1.08900',
      lotStep: 0.01, defaultStopPips: '20',
    },
    {
      symbol: 'GBPUSD', name: 'British Pound / US Dollar', category: 'majors', assetClass: 'forex',
      base: 'GBP', quote: 'USD', unitLabel: 'GBP', unitsPerLot: 100000, pipSize: 0.0001,
      priceDecimals: 5, exampleEntry: '1.27000', exampleStop: '1.26800', exampleTarget: '1.27400',
      lotStep: 0.01, defaultStopPips: '20',
    },
    {
      symbol: 'USDJPY', name: 'US Dollar / Japanese Yen', category: 'majors', assetClass: 'forex',
      base: 'USD', quote: 'JPY', unitLabel: 'USD', unitsPerLot: 100000, pipSize: 0.01,
      priceDecimals: 3, exampleEntry: '153.500', exampleStop: '153.200', exampleTarget: '154.100',
      lotStep: 0.01, defaultStopPips: '20',
    },
    {
      symbol: 'USDCHF', name: 'US Dollar / Swiss Franc', category: 'majors', assetClass: 'forex',
      base: 'USD', quote: 'CHF', unitLabel: 'USD', unitsPerLot: 100000, pipSize: 0.0001,
      priceDecimals: 5, exampleEntry: '0.88500', exampleStop: '0.88300', exampleTarget: '0.88900',
      lotStep: 0.01, defaultStopPips: '20',
    },
    {
      symbol: 'USDCAD', name: 'US Dollar / Canadian Dollar', category: 'majors', assetClass: 'forex',
      base: 'USD', quote: 'CAD', unitLabel: 'USD', unitsPerLot: 100000, pipSize: 0.0001,
      priceDecimals: 5, exampleEntry: '1.40000', exampleStop: '1.39800', exampleTarget: '1.40400',
      lotStep: 0.01, defaultStopPips: '20',
    },
    {
      symbol: 'AUDUSD', name: 'Australian Dollar / US Dollar', category: 'majors', assetClass: 'forex',
      base: 'AUD', quote: 'USD', unitLabel: 'AUD', unitsPerLot: 100000, pipSize: 0.0001,
      priceDecimals: 5, exampleEntry: '0.65000', exampleStop: '0.64800', exampleTarget: '0.65400',
      lotStep: 0.01, defaultStopPips: '20',
    },
    {
      symbol: 'NZDUSD', name: 'New Zealand Dollar / US Dollar', category: 'majors', assetClass: 'forex',
      base: 'NZD', quote: 'USD', unitLabel: 'NZD', unitsPerLot: 100000, pipSize: 0.0001,
      priceDecimals: 5, exampleEntry: '0.59000', exampleStop: '0.58800', exampleTarget: '0.59400',
      lotStep: 0.01, defaultStopPips: '20',
    },

    // Forex crosses
    {
      symbol: 'EURGBP', name: 'Euro / British Pound', category: 'crosses', assetClass: 'forex',
      base: 'EUR', quote: 'GBP', unitLabel: 'EUR', unitsPerLot: 100000, pipSize: 0.0001,
      priceDecimals: 5, exampleEntry: '0.85400', exampleStop: '0.85200', exampleTarget: '0.85800',
      lotStep: 0.01, defaultStopPips: '20',
    },
    {
      symbol: 'EURJPY', name: 'Euro / Japanese Yen', category: 'crosses', assetClass: 'forex',
      base: 'EUR', quote: 'JPY', unitLabel: 'EUR', unitsPerLot: 100000, pipSize: 0.01,
      priceDecimals: 3, exampleEntry: '166.500', exampleStop: '166.200', exampleTarget: '167.100',
      lotStep: 0.01, defaultStopPips: '20',
    },
    {
      symbol: 'GBPJPY', name: 'British Pound / Japanese Yen', category: 'crosses', assetClass: 'forex',
      base: 'GBP', quote: 'JPY', unitLabel: 'GBP', unitsPerLot: 100000, pipSize: 0.01,
      priceDecimals: 3, exampleEntry: '195.000', exampleStop: '194.600', exampleTarget: '195.800',
      lotStep: 0.01, defaultStopPips: '30',
    },
    {
      symbol: 'EURAUD', name: 'Euro / Australian Dollar', category: 'crosses', assetClass: 'forex',
      base: 'EUR', quote: 'AUD', unitLabel: 'EUR', unitsPerLot: 100000, pipSize: 0.0001,
      priceDecimals: 5, exampleEntry: '1.66900', exampleStop: '1.66600', exampleTarget: '1.67500',
      lotStep: 0.01, defaultStopPips: '25',
    },
    {
      symbol: 'GBPAUD', name: 'British Pound / Australian Dollar', category: 'crosses', assetClass: 'forex',
      base: 'GBP', quote: 'AUD', unitLabel: 'GBP', unitsPerLot: 100000, pipSize: 0.0001,
      priceDecimals: 5, exampleEntry: '1.95400', exampleStop: '1.95000', exampleTarget: '1.96200',
      lotStep: 0.01, defaultStopPips: '30',
    },
    {
      symbol: 'AUDJPY', name: 'Australian Dollar / Japanese Yen', category: 'crosses', assetClass: 'forex',
      base: 'AUD', quote: 'JPY', unitLabel: 'AUD', unitsPerLot: 100000, pipSize: 0.01,
      priceDecimals: 3, exampleEntry: '99.800', exampleStop: '99.500', exampleTarget: '100.400',
      lotStep: 0.01, defaultStopPips: '20',
    },

    // Metals
    {
      symbol: 'XAGUSD', name: 'Silver / US Dollar', category: 'metals', assetClass: 'metal',
      base: 'XAG', quote: 'USD', unitLabel: 'oz', unitsPerLot: 5000, pipSize: 0.01,
      priceDecimals: 3, exampleEntry: '30.500', exampleStop: '30.300', exampleTarget: '30.900',
      lotStep: 0.01, defaultStopPips: '20',
    },

    // Indices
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
      lotStep: 0.01, defaultStopPips: '80', badge: { bg: '#1e3a8a', text: 'GE' },
    },
    {
      symbol: 'UK100', name: 'FTSE 100 UK', category: 'indices', assetClass: 'index',
      base: 'UK100', quote: 'USD', unitLabel: 'pts', unitsPerLot: 1, pipSize: 1,
      priceDecimals: 1, exampleEntry: '8250.0', exampleStop: '8220.0', exampleTarget: '8310.0',
      lotStep: 0.01, defaultStopPips: '30', badge: { bg: '#1d4ed8', text: 'UK' },
    },

    // Crypto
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
      lotStep: 0.01, defaultStopPips: '250', cryptoIcon: { bg: '#2563eb', fg: '#fef08a', text: 'BN' },
    },
    {
      symbol: 'ADAUSD', name: 'Cardano / US Dollar', category: 'crypto', assetClass: 'crypto',
      base: 'ADA', quote: 'USD', unitLabel: 'ADA', unitsPerLot: 1, pipSize: 0.0001,
      priceDecimals: 4, exampleEntry: '0.8500', exampleStop: '0.8000', exampleTarget: '0.9500',
      lotStep: 1, defaultStopPips: '500', cryptoIcon: { bg: '#1e40af', fg: '#93c5fd', text: 'AD' },
    },
  ];

  const INSTRUMENT_MAP = Object.fromEntries(INSTRUMENTS.map((i) => [i.symbol, i]));

  function getInstrument(symbol) {
    return INSTRUMENT_MAP[symbol] || INSTRUMENT_MAP.EURUSD;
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
    if (inst.symbol === 'XAGUSD') {
      const gid = nextUid('ag');
      return `
        <span class="sym-icon" style="width:${size}px;height:${size}px;flex:0 0 ${size}px;">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <defs>
              <linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#f1f5f9"/>
                <stop offset="50%" stop-color="#94a3b8"/>
                <stop offset="100%" stop-color="#475569"/>
              </linearGradient>
            </defs>
            <circle cx="12" cy="12" r="11.4" fill="url(#${gid})" stroke="rgba(255,255,255,0.35)" stroke-width="0.9"/>
            <path d="M7.5 14.5l3-5h3l3 5h-9z" fill="rgba(255,255,255,0.92)"/>
          </svg>
        </span>
      `;
    }
    if (inst.assetClass === 'crypto' && inst.cryptoIcon) {
      const fs = inst.cryptoIcon.text.length > 1 ? '8.5' : '13';
      return `
        <span class="sym-icon" style="width:${size}px;height:${size}px;flex:0 0 ${size}px;">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="11.4" fill="${inst.cryptoIcon.bg}" stroke="rgba(255,255,255,0.28)" stroke-width="0.9"/>
            <text x="12" y="12.6" text-anchor="middle" dominant-baseline="central" fill="${inst.cryptoIcon.fg}" font-family="Inter,system-ui,sans-serif" font-weight="800" font-size="${fs}">${inst.cryptoIcon.text}</text>
          </svg>
        </span>
      `;
    }
    if (inst.assetClass === 'index' && inst.badge) {
      return `
        <span class="sym-icon" style="width:${size}px;height:${size}px;flex:0 0 ${size}px;">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="11.4" fill="${inst.badge.bg}" stroke="rgba(147,197,253,0.45)" stroke-width="0.9"/>
            <text x="12" y="12.4" text-anchor="middle" dominant-baseline="central" fill="#eff6ff" font-family="Inter,system-ui,sans-serif" font-weight="800" font-size="8.6" letter-spacing="0.2">${inst.badge.text}</text>
          </svg>
        </span>
      `;
    }
    // Forex pair: overlapping circular flags (base front-bottom-left, quote back-top-right)
    const baseFlag = CURRENCIES[inst.base] ? CURRENCIES[inst.base].flag : 'EU';
    const quoteFlag = CURRENCIES[inst.quote] ? CURRENCIES[inst.quote].flag : 'US';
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
  window.TT.renderFlagCircle = renderFlagCircle;
  window.TT.renderInstrumentIcon = renderInstrumentIcon;
})();
