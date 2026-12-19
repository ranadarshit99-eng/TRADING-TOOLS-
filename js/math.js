/* ============================================================================
   js/math.js — Exact Decimal Arithmetic (BigInt-backed, zero float drift)
   ============================================================================ */
(function () {
  window.TT = window.TT || {};

  function sanitizeNumericString(raw) {
    if (raw === null || raw === undefined) return '';
    return String(raw).trim().replace(/,/g, '').replace(/\s+/g, '');
  }

  // Convert number or string (including scientific notation like 1e-7) to plain decimal string
  function toPlainString(value) {
    if (typeof value === 'bigint') return value.toString();
    let str = sanitizeNumericString(value);
    if (!str) return '';
    if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(str)) return '';

    const match = str.match(/^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/);
    if (!match) return '';
    const sign = match[1] === '-' ? '-' : '';
    let intPart = match[2] || '0';
    let fracPart = match[3] || '';
    const exp = match[4] ? parseInt(match[4], 10) : 0;

    if (exp === 0) {
      const normalized = `${intPart}${fracPart ? '.' + fracPart : ''}`;
      return (sign && /[1-9]/.test(normalized) ? '-' : '') + normalized;
    }

    let digits = intPart + fracPart;
    const decPos = intPart.length + exp;

    if (decPos <= 0) {
      digits = '0.' + '0'.repeat(-decPos) + digits;
    } else if (decPos >= digits.length) {
      digits = digits + '0'.repeat(decPos - digits.length);
    } else {
      digits = digits.slice(0, decPos) + '.' + digits.slice(decPos);
    }

    digits = digits.replace(/^0+(?=\d)/, '');
    if (digits.includes('.')) {
      digits = digits.replace(/0+$/, '').replace(/\.$/, '');
    }
    if (!digits || /^0$/.test(digits)) return '0';
    return sign + digits;
  }

  // Parse plain string into { coef: BigInt, scale: number } representing coef * 10^(-scale)
  function parseDec(value) {
    const plain = toPlainString(value);
    if (!plain) return null;
    const neg = plain.startsWith('-');
    const unsigned = neg ? plain.slice(1) : plain;
    const dotIdx = unsigned.indexOf('.');
    let digits, scale;
    if (dotIdx === -1) {
      digits = unsigned;
      scale = 0;
    } else {
      digits = unsigned.slice(0, dotIdx) + unsigned.slice(dotIdx + 1);
      scale = unsigned.length - dotIdx - 1;
    }
    digits = digits.replace(/^0+/, '') || '0';
    let coef = BigInt(digits);
    if (neg && coef !== 0n) coef = -coef;
    return { coef, scale };
  }

  function pow10(n) {
    return 10n ** BigInt(n);
  }

  function decToString(d, trimTrailing = true) {
    if (!d) return '0';
    const neg = d.coef < 0n;
    const absStr = (neg ? -d.coef : d.coef).toString();
    let out;
    if (d.scale <= 0) {
      out = absStr + '0'.repeat(-d.scale);
    } else if (absStr.length <= d.scale) {
      out = '0.' + '0'.repeat(d.scale - absStr.length) + absStr;
    } else {
      const split = absStr.length - d.scale;
      out = absStr.slice(0, split) + '.' + absStr.slice(split);
    }
    if (trimTrailing && out.includes('.')) {
      out = out.replace(/0+$/, '').replace(/\.$/, '');
    }
    if (out === '' || out === '0') return '0';
    return (neg ? '-' : '') + out;
  }

  function addDec(a, b) {
    const da = parseDec(a);
    const db = parseDec(b);
    if (!da || !db) return null;
    const scale = Math.max(da.scale, db.scale);
    const ca = da.coef * pow10(scale - da.scale);
    const cb = db.coef * pow10(scale - db.scale);
    return { coef: ca + cb, scale };
  }

  function subDec(a, b) {
    const da = parseDec(a);
    const db = parseDec(b);
    if (!da || !db) return null;
    const scale = Math.max(da.scale, db.scale);
    const ca = da.coef * pow10(scale - da.scale);
    const cb = db.coef * pow10(scale - db.scale);
    return { coef: ca - cb, scale };
  }

  function mulDec(a, b) {
    const da = parseDec(a);
    const db = parseDec(b);
    if (!da || !db) return null;
    return { coef: da.coef * db.coef, scale: da.scale + db.scale };
  }

  // Exact string helpers
  function exactSub(a, b) {
    const r = subDec(a, b);
    return r ? decToString(r, true) : '';
  }

  function exactAbsSub(a, b) {
    const r = subDec(a, b);
    if (!r) return '';
    return decToString({ coef: r.coef < 0n ? -r.coef : r.coef, scale: r.scale }, true);
  }

  function exactAdd(a, b) {
    const r = addDec(a, b);
    return r ? decToString(r, true) : '';
  }

  function exactMul(a, b) {
    const r = mulDec(a, b);
    return r ? decToString(r, true) : '';
  }

  function exactDivNumber(a, b) {
    const da = parseDec(a);
    const db = parseDec(b);
    if (!da || !db || db.coef === 0n) return NaN;
    // Scale to 18 extra digits for crisp conversion to JS Number
    const precision = 18;
    const shift = precision + db.scale - da.scale;
    const num = shift >= 0 ? da.coef * pow10(shift) : da.coef;
    const den = shift >= 0 ? db.coef : db.coef * pow10(-shift);
    const q = num / den;
    return Number(decToString({ coef: q, scale: precision }, true));
  }

  /**
   * Floor exact non-negative ratio (numerator / denominator) to a multiple of `step`.
   * Zero floating-point error: uses exact BigInt rational division.
   * Returns { value: number, text: string, steps: bigint }
   */
  function floorRatioToStep(numerator, denominator, step) {
    const dn = parseDec(numerator);
    const dd = parseDec(denominator);
    const ds = parseDec(step);
    if (!dn || !dd || !ds || dd.coef <= 0n || ds.coef <= 0n || dn.coef <= 0n) {
      return { value: 0, text: formatStep(0, step), steps: 0n };
    }
    // Want floor( (dn.coef * 10^-dn.scale) / ((dd.coef * 10^-dd.scale) * (ds.coef * 10^-ds.scale)) )
    // = floor( dn.coef * 10^(dd.scale + ds.scale - dn.scale) / (dd.coef * ds.coef) )
    const shift = dd.scale + ds.scale - dn.scale;
    const num = shift >= 0 ? dn.coef * pow10(shift) : dn.coef;
    const den = shift >= 0 ? dd.coef * ds.coef : dd.coef * ds.coef * pow10(-shift);
    const steps = num / den; // BigInt truncates toward zero (positive => floor)
    const valDec = { coef: steps * ds.coef, scale: ds.scale };
    const value = Number(decToString(valDec, true));
    return {
      value,
      steps,
      text: formatStep(decToString(valDec, false), step),
    };
  }

  /**
   * Exact BigInt rational division rounded UP (ceil) — e.g., recovery trade count.
   */
  function ceilRatio(numerator, denominator) {
    const dn = parseDec(numerator);
    const dd = parseDec(denominator);
    if (!dn || !dd || dd.coef <= 0n) return null;
    if (dn.coef <= 0n) return 0;
    const shift = dd.scale - dn.scale;
    const num = shift >= 0 ? dn.coef * pow10(shift) : dn.coef;
    const den = shift >= 0 ? dd.coef : dd.coef * pow10(-shift);
    const q = (num + den - 1n) / den;
    return Number(q);
  }

  function stepDecimals(step) {
    const plain = toPlainString(step);
    const dot = plain.indexOf('.');
    return dot === -1 ? 0 : plain.length - dot - 1;
  }

  function formatStep(value, step) {
    const decimals = stepDecimals(step);
    const num = typeof value === 'string' ? Number(value) : value;
    if (!Number.isFinite(num)) return '0';
    return num.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }

  function parseInputNum(raw) {
    const cleaned = sanitizeNumericString(raw);
    if (!cleaned) return NaN;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : NaN;
  }

  function countDecimals(raw) {
    const plain = toPlainString(raw);
    if (!plain) return 0;
    const dot = plain.indexOf('.');
    return dot === -1 ? 0 : plain.length - dot - 1;
  }

  function formatNumber(n, maxDecimals = 2, minDecimals = 0) {
    if (!Number.isFinite(n)) return '—';
    const fixed = Math.abs(n) < 1e-12 ? 0 : n;
    return fixed.toLocaleString('en-US', {
      minimumFractionDigits: minDecimals,
      maximumFractionDigits: maxDecimals,
    });
  }

  // Format crisp ratio like "1 : 2", "1 : 1.5", "1 : 2.33"
  function formatRatioNumber(n) {
    if (!Number.isFinite(n) || n <= 0) return '—';
    if (Math.abs(n - Math.round(n)) < 1e-9) {
      return String(Math.round(n));
    }
    return n.toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
  }

  // Format money cleanly with symbol on negative values as "-$100.00" or "+$100.00"
  function formatMoney(amount, currencyCode = 'USD', opts = {}) {
    if (!Number.isFinite(amount)) return '—';
    const { showPlus = false, decimals = null } = opts;
    const cur = (window.TT.CURRENCIES && window.TT.CURRENCIES[currencyCode]) || { symbol: '$', decimals: 2 };
    const dec = decimals !== null ? decimals : cur.decimals;
    const zeroSafe = Math.abs(amount) < Math.pow(10, -(dec + 2)) ? 0 : amount;
    const sign = zeroSafe < 0 ? '−' : (showPlus && zeroSafe > 0 ? '+' : '');
    const formatted = Math.abs(zeroSafe).toLocaleString('en-US', {
      minimumFractionDigits: dec,
      maximumFractionDigits: dec,
    });
    return `${sign}${cur.symbol}${formatted}`;
  }

  // Exact string trimming for display of price deltas like "0.002"
  function trimDecimalString(str) {
    const plain = toPlainString(str);
    if (!plain) return '0';
    if (!plain.includes('.')) return plain;
    return plain.replace(/0+$/, '').replace(/\.$/, '') || '0';
  }

  // Format a number without floating point noise up to maxDecimals
  function formatClean(n, maxDecimals = 4) {
    if (!Number.isFinite(n)) return '—';
    const rounded = Math.abs(n) < 1e-12 ? 0 : n;
    return rounded.toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: maxDecimals,
    });
  }

  window.TT.math = {
    sanitizeNumericString,
    toPlainString,
    parseDec,
    exactSub,
    exactAbsSub,
    exactAdd,
    exactMul,
    exactDivNumber,
    floorRatioToStep,
    ceilRatio,
    stepDecimals,
    formatStep,
    parseInputNum,
    countDecimals,
    formatNumber,
    formatRatioNumber,
    formatMoney,
    trimDecimalString,
    formatClean,
  };
})();
