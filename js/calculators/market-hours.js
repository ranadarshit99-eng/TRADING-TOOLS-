/* ============================================================================
   js/calculators/market-hours.js — Tool 7: Live Forex Market Hours
   DST-aware via native Intl.DateTimeFormat, smooth 60fps draggable scrubber
   ============================================================================ */
(function () {
  window.TT = window.TT || {};
  window.TT.calculators = window.TT.calculators || {};

  const { ui, renderFlagCircle } = window.TT;

  const SESSIONS = [
    {
      id: 'sydney',
      city: 'Sydney',
      flag: 'AU',
      tz: 'Australia/Sydney',
      openHour: 7,
      closeHour: 16,
      barClass: 'bar-sydney',
      weight: 0.9,
    },
    {
      id: 'tokyo',
      city: 'Tokyo',
      flag: 'JP',
      tz: 'Asia/Tokyo',
      openHour: 9,
      closeHour: 18,
      barClass: 'bar-tokyo',
      weight: 1.6,
    },
    {
      id: 'london',
      city: 'London',
      flag: 'GB',
      tz: 'Europe/London',
      openHour: 8,
      closeHour: 17,
      barClass: 'bar-london',
      weight: 2.5,
    },
    {
      id: 'newyork',
      city: 'New York',
      flag: 'US',
      tz: 'America/New_York',
      openHour: 8,
      closeHour: 17,
      barClass: 'bar-newyork',
      weight: 2.5,
    },
  ];

  const DEVICE_TZ = (() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      return tz === 'Asia/Calcutta' ? 'Asia/Kolkata' : tz;
    } catch {
      return 'UTC';
    }
  })();

  const TZ_OPTIONS = [
    { tz: DEVICE_TZ, label: 'Local time', sub: DEVICE_TZ === 'Asia/Kolkata' ? 'IST (UTC +5:30)' : shortCityFromTz(DEVICE_TZ) },
    { tz: 'Asia/Kolkata', label: 'India (IST)', sub: 'UTC +5:30' },
    { tz: 'UTC', label: 'UTC', sub: 'UTC +0' },
    { tz: 'Europe/London', label: 'London', sub: 'GMT / BST' },
    { tz: 'America/New_York', label: 'New York', sub: 'EST / EDT' },
    { tz: 'Asia/Tokyo', label: 'Tokyo', sub: 'JST' },
    { tz: 'Australia/Sydney', label: 'Sydney', sub: 'AEST / AEDT' },
    { tz: 'Asia/Dubai', label: 'Dubai', sub: 'GST' },
    { tz: 'Asia/Singapore', label: 'Singapore', sub: 'SGT' },
  ].filter((item, idx, arr) => arr.findIndex((x) => x.tz === item.tz) === idx);

  const WEEKDAYS = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const AXIS_START_HOUR = 6; // Matches reference timeline (6am -> 5am)

  let displayTz = DEVICE_TZ;
  let use24h = false;
  let scrubOffsetMin = null; // null = live mode; 0..1440 = scrubbed offset from windowStartMs
  let tickTimer = null;
  let activeMount = null;
  let cachedWindowKey = '';

  function shortCityFromTz(tz) {
    const parts = String(tz).split('/');
    return parts[parts.length - 1].replace(/_/g, ' ');
  }

  // ---- Timezone & DST Helpers ----
  const dtfCache = new Map();
  function getDtf(tz, opts) {
    const key = `${tz}|${JSON.stringify(opts)}`;
    if (!dtfCache.has(key)) {
      dtfCache.set(key, new Intl.DateTimeFormat('en-US', { timeZone: tz, ...opts }));
    }
    return dtfCache.get(key);
  }

  function getTzParts(ms, tz) {
    const dtf = getDtf(tz, {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
      timeZoneName: 'short',
    });
    const parts = dtf.formatToParts(new Date(ms));
    const out = {};
    for (const p of parts) {
      if (p.type !== 'literal') out[p.type] = p.value;
    }
    const year = parseInt(out.year, 10);
    const month = parseInt(out.month, 10);
    const day = parseInt(out.day, 10);
    let hour = parseInt(out.hour, 10);
    if (hour === 24) hour = 0;
    const minute = parseInt(out.minute, 10);
    const second = parseInt(out.second, 10);
    const weekdayStr = out.weekday || 'Mon';
    const weekday = WEEKDAYS[weekdayStr] ?? 1;
    const shortName = out.timeZoneName || tz;

    // Exact offset in minutes = (local as UTC) - (actual UTC)
    const asUtc = Date.UTC(year, month - 1, day, hour, minute, second);
    const offsetMinutes = Math.round((asUtc - Math.floor(ms / 1000) * 1000) / 60000);

    return {
      year,
      month,
      day,
      weekday,
      weekdayStr,
      hour,
      minute,
      second,
      shortName,
      offsetMinutes,
    };
  }

  function formatOffsetLabel(offsetMin) {
    const sign = offsetMin >= 0 ? '+' : '−';
    const abs = Math.abs(offsetMin);
    const hh = Math.floor(abs / 60);
    const mm = abs % 60;
    return mm ? `UTC ${sign}${hh}:${String(mm).padStart(2, '0')}` : `UTC ${sign}${hh}`;
  }

  function formatShortTzName(parts) {
    // Some browsers emit "GMT+5:30" or "IST" — keep clean human-readable output
    if (parts.shortName && !parts.shortName.startsWith('GMT+') && !parts.shortName.startsWith('GMT-')) {
      return `${parts.shortName} (${formatOffsetLabel(parts.offsetMinutes)})`;
    }
    return formatOffsetLabel(parts.offsetMinutes);
  }

  function formatDateLine(ms, tz) {
    const p = getTzParts(ms, tz);
    const mon = getDtf(tz, { month: 'short' }).format(new Date(ms));
    return `${p.weekdayStr} ${mon} ${p.day} ${formatShortTzName(p)}`;
  }

  // Two-pass exact conversion from local wall-clock time in `tz` to UTC ms
  function zonedLocalToUtc(year, month, day, hour, minute, tz) {
    const guessUtc = Date.UTC(year, month - 1, day, hour, minute, 0);
    const p1 = getTzParts(guessUtc, tz);
    const pass1 = guessUtc - p1.offsetMinutes * 60000;
    const p2 = getTzParts(pass1, tz);
    return guessUtc - p2.offsetMinutes * 60000;
  }

  // Add calendar days safely
  function shiftCalendarDate(year, month, day, deltaDays) {
    const d = new Date(Date.UTC(year, month - 1, day + deltaDays));
    return {
      year: d.getUTCFullYear(),
      month: d.getUTCMonth() + 1,
      day: d.getUTCDate(),
    };
  }

  function formatClock(hour24, minute, is24h) {
    if (is24h) {
      return `${String(hour24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    }
    const suffix = hour24 >= 12 ? 'pm' : 'am';
    const h12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
    return `${h12}:${String(minute).padStart(2, '0')} ${suffix}`;
  }

  function formatAxisHour(hour24, is24h) {
    if (is24h) return `${String(hour24).padStart(2, '0')}:00`;
    const suffix = hour24 >= 12 ? 'pm' : 'am';
    const h12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
    return `${h12}${suffix}`;
  }

  function formatClockFromMs(ms, tz, is24h) {
    const p = getTzParts(ms, tz);
    return formatClock(p.hour, p.minute, is24h);
  }

  // ---- Global Market Open/Closed Rule ----
  // Sunday 17:00 New York time -> Friday 17:00 New York time
  function isForexMarketOpen(ms) {
    const ny = getTzParts(ms, 'America/New_York');
    const mins = ny.hour * 60 + ny.minute;
    if (ny.weekday === 6) return false; // Saturday
    if (ny.weekday === 0 && mins < 17 * 60) return false; // Sunday before 5pm NY
    if (ny.weekday === 5 && mins >= 17 * 60) return false; // Friday from 5pm NY
    return true;
  }

  function isSessionOpenAt(session, ms, marketOpen = isForexMarketOpen(ms)) {
    if (!marketOpen) return false;
    const lp = getTzParts(ms, session.tz);
    if (lp.weekday === 0 || lp.weekday === 6) return false;
    const mins = lp.hour * 60 + lp.minute;
    return mins >= session.openHour * 60 && mins < session.closeHour * 60;
  }

  // Compute the 24h timeline anchor (6:00 am in displayTz containing `refMs`)
  function getTimelineWindow(refMs, tz) {
    const p = getTzParts(refMs, tz);
    const anchorDate = p.hour < AXIS_START_HOUR
      ? shiftCalendarDate(p.year, p.month, p.day, -1)
      : { year: p.year, month: p.month, day: p.day };
    const startMs = zonedLocalToUtc(anchorDate.year, anchorDate.month, anchorDate.day, AXIS_START_HOUR, 0, tz);
    const endMs = startMs + 24 * 3600000;
    return { startMs, endMs, anchorDate };
  }

  // Map a city's typical [openHour, closeHour] on the reference day onto [0, 1440] minute offsets inside the display window
  function getSessionDisplaySegments(session, refMs, windowStartMs) {
    const cp = getTzParts(refMs, session.tz);
    const openUtc = zonedLocalToUtc(cp.year, cp.month, cp.day, session.openHour, 0, session.tz);
    const closeUtc = zonedLocalToUtc(cp.year, cp.month, cp.day, session.closeHour, 0, session.tz);
    const durMin = Math.round((closeUtc - openUtc) / 60000);
    const startMod = (((Math.round((openUtc - windowStartMs) / 60000)) % 1440) + 1440) % 1440;
    const endMod = startMod + durMin;

    const segments = [];
    if (endMod <= 1440) {
      segments.push({ startMin: startMod, endMin: endMod });
    } else {
      segments.push({ startMin: startMod, endMin: 1440 });
      segments.push({ startMin: 0, endMin: endMod - 1440 });
    }
    return { segments, startMod, endMod: endMod % 1440, openUtc, closeUtc, durMin };
  }

  // Typical-day activity score (0..100) for a given offset minute (ignoring weekend)
  function getTypicalActivityAtMinute(offsetMin, sessionRanges) {
    let score = 0.4;
    let londonOn = false;
    let nyOn = false;

    for (const s of SESSIONS) {
      const r = sessionRanges[s.id];
      const inRange = r.segments.some((seg) => offsetMin >= seg.startMin && offsetMin < seg.endMin);
      if (!inRange) continue;
      score += s.weight;
      if (s.id === 'london') {
        londonOn = true;
        const elapsed = ((offsetMin - r.startMod) + 1440) % 1440;
        if (elapsed >= 0 && elapsed < 120) score += 0.9; // First 2h London open
      }
      if (s.id === 'newyork') {
        nyOn = true;
      }
      if (s.id === 'tokyo') {
        const elapsed = ((offsetMin - r.startMod) + 1440) % 1440;
        if (elapsed >= 0 && elapsed < 180) score += 0.55; // First 3h Tokyo open
      }
    }

    if (londonOn && nyOn) score += 2.3; // London + NY overlap peak
    return score;
  }

  function classifyActivity(ms, sessionRanges, windowStartMs) {
    const marketOpen = isForexMarketOpen(ms);
    if (!marketOpen) {
      return {
        label: 'Closed',
        dotClass: 'dot-muted',
        sentence: 'Trading Volume is usually closed at this time.',
      };
    }
    const openIds = SESSIONS.filter((s) => isSessionOpenAt(s, ms, true)).map((s) => s.id);
    if (openIds.includes('london') && openIds.includes('newyork')) {
      return {
        label: 'Peak Volume',
        dotClass: 'dot-green',
        sentence: 'Trading Volume is usually at its highest (London + NY overlap).',
      };
    }
    if (openIds.includes('london') || openIds.includes('newyork')) {
      return {
        label: 'High',
        dotClass: 'dot-blue',
        sentence: 'Trading Volume is usually high during this session.',
      };
    }
    if (openIds.includes('tokyo')) {
      return {
        label: 'Moderate',
        dotClass: 'dot-amber',
        sentence: 'Trading Volume is usually moderate during Asian hours.',
      };
    }
    return {
      label: 'Low',
      dotClass: 'dot-muted',
      sentence: 'Trading Volume is usually low at this time of day.',
    };
  }

  // Smooth box-filter convolution for graceful SVG activity curve
  function buildActivitySvg(sessionRanges) {
    const samples = 96; // every 15 min
    const raw = [];
    for (let i = 0; i < samples; i++) {
      raw.push(getTypicalActivityAtMinute((i / samples) * 1440, sessionRanges));
    }

    // Wrap-aware smoothing
    const smooth = raw.map((_, i) => {
      const a = raw[(i - 2 + samples) % samples];
      const b = raw[(i - 1 + samples) % samples];
      const c = raw[i];
      const d = raw[(i + 1) % samples];
      const e = raw[(i + 2) % samples];
      return a * 0.1 + b * 0.22 + c * 0.36 + d * 0.22 + e * 0.1;
    });

    const maxVal = Math.max(...smooth, 1);
    const minVal = 0;
    const W = 1000;
    const H = 60;
    const topPad = 6;
    const botPad = 4;

    const pts = [];
    for (let i = 0; i <= samples; i++) {
      const val = smooth[i % samples];
      const x = (i / samples) * W;
      const y = H - botPad - ((val - minVal) / (maxVal - minVal)) * (H - topPad - botPad);
      pts.push({ x, y });
    }

    let linePath = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const cx = (prev.x + curr.x) / 2;
      linePath += ` C ${cx.toFixed(1)} ${prev.y.toFixed(1)}, ${cx.toFixed(1)} ${curr.y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
    }
    const areaPath = `${linePath} L ${W} ${H} L 0 ${H} Z`;

    return `
      <svg class="mh-volume-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="mh-vol-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.34"/>
            <stop offset="65%" stop-color="#1d4ed8" stop-opacity="0.12"/>
            <stop offset="100%" stop-color="#0a162e" stop-opacity="0.02"/>
          </linearGradient>
          <filter id="mh-vol-glow" x="-2%" y="-20%" width="104%" height="140%">
            <feGaussianBlur stdDeviation="2.2" result="blur"/>
            <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>
        <path d="${areaPath}" fill="url(#mh-vol-fill)"/>
        <path d="${linePath}" fill="none" stroke="#3b82f6" stroke-width="2.2" filter="url(#mh-vol-glow)"/>
      </svg>
    `;
  }

  function formatRangeFromMinutes(startMin, endMin, windowStartMs, tz, is24h) {
    const sMs = windowStartMs + startMin * 60000;
    const eMs = windowStartMs + endMin * 60000;
    return `${formatClockFromMs(sMs, tz, is24h)} – ${formatClockFromMs(eMs, tz, is24h)}`;
  }

  function computeBestTimes(sessionRanges, windowStartMs, tz, is24h) {
    // 1. London + New York overlap: find intersection of minute sets
    const lon = sessionRanges.london;
    const ny = sessionRanges.newyork;
    let ovStart = null;
    let ovEnd = null;
    let inOv = false;
    for (let m = 0; m < 1440; m++) {
      const lOn = lon.segments.some((sg) => m >= sg.startMin && m < sg.endMin);
      const nOn = ny.segments.some((sg) => m >= sg.startMin && m < sg.endMin);
      if (lOn && nOn && !inOv) {
        ovStart = m;
        inOv = true;
      } else if (!(lOn && nOn) && inOv) {
        ovEnd = m;
        break;
      }
    }
    if (inOv && ovEnd === null) ovEnd = 1440;

    // 2. First 2 hours of London
    const lonOpenStart = lon.startMod;
    const lonOpenEnd = (lon.startMod + 120) % 1440;

    // 3. First 3 hours of Tokyo
    const tok = sessionRanges.tokyo;
    const tokOpenStart = tok.startMod;
    const tokOpenEnd = (tok.startMod + 180) % 1440;

    return [
      {
        id: 'overlap',
        tag: 'Highest Volume',
        tagStyle: 'background:rgba(16,185,129,0.16);color:#4ade80;border:1px solid rgba(52,211,153,0.34);',
        label: 'London + New York Overlap',
        jumpMin: ovStart !== null ? ovStart : lon.startMod,
        hours: ovStart !== null
          ? formatRangeFromMinutes(ovStart, ovEnd, windowStartMs, tz, is24h)
          : 'Varies by DST',
        desc: 'Maximum liquidity, tightest spreads. Best for EUR/USD, GBP/USD, USD/JPY.',
      },
      {
        id: 'london-open',
        tag: 'London Open',
        tagStyle: 'background:rgba(59,130,246,0.16);color:#60a5fa;border:1px solid rgba(96,165,250,0.34);',
        label: 'High Volatility Window',
        jumpMin: lonOpenStart,
        hours: formatRangeFromMinutes(lonOpenStart, lonOpenEnd, windowStartMs, tz, is24h),
        desc: "Day's first major expansion in volatility. Sets directional bias for EUR/GBP crosses.",
      },
      {
        id: 'tokyo-open',
        tag: 'Tokyo Open',
        tagStyle: 'background:rgba(236,72,153,0.14);color:#f472b6;border:1px solid rgba(244,114,182,0.32);',
        label: 'Best Asia Window',
        jumpMin: tokOpenStart,
        hours: formatRangeFromMinutes(tokOpenStart, tokOpenEnd, windowStartMs, tz, is24h),
        desc: 'Strongest Asian session activity. Best for USD/JPY, EUR/JPY, AUD/USD, NZD/USD pairs.',
      },
    ];
  }

  function renderFull(mount) {
    const nowMs = Date.now();
    const win = getTimelineWindow(nowMs, displayTz);
    const sessionRanges = {};
    for (const s of SESSIONS) {
      sessionRanges[s.id] = getSessionDisplaySegments(s, nowMs, win.startMs);
    }
    cachedWindowKey = `${displayTz}|${use24h}|${win.anchorDate.year}-${win.anchorDate.month}-${win.anchorDate.day}`;

    // Build 24 hour axis ticks
    const tickLabelsHtml = Array.from({ length: 24 }, (_, i) => {
      const h = (AXIS_START_HOUR + i) % 24;
      const leftPct = (i / 24) * 100;
      const label = formatAxisHour(h, use24h);
      const boldStyle = h === 12 || h === 0 ? 'color:var(--text-secondary);font-weight:700;' : '';
      return `<span class="mh-tick-label" style="left:${leftPct.toFixed(3)}%;${boldStyle}">${label}</span>`;
    }).join('');

    // Day/night indicator strip (sun at 6am, moon at 6pm local)
    const dayNightHtml = `
      <div class="mh-daynight-strip" aria-hidden="true">
        <div class="mh-daynight-seg" style="left:0%;width:50%;">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="#fbbf24" stroke="#fbbf24" stroke-width="1.6"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>
        </div>
        <div class="mh-daynight-seg" style="left:50%;width:50%;">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="#818cf8" stroke="#818cf8" stroke-width="1.6"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
        </div>
      </div>
    `;

    // Session rows
    const rowsHtml = SESSIONS.map((s) => {
      const r = sessionRanges[s.id];
      const bars = r.segments.map((seg) => {
        const left = (seg.startMin / 1440) * 100;
        const width = ((seg.endMin - seg.startMin) / 1440) * 100;
        return `<div class="mh-session-bar ${s.barClass}" data-bar-session="${s.id}" style="left:${left.toFixed(3)}%;width:${width.toFixed(3)}%;"></div>`;
      }).join('');
      const localHours = formatRangeFromMinutes(r.startMod, r.endMod, win.startMs, displayTz, use24h);

      return `
        <div class="mh-session-row">
          <div class="mh-city-meta">
            ${renderFlagCircle(s.flag, 26)}
            <div style="min-width:0;">
              <div class="mh-city-name">${s.city}</div>
              <div class="mh-city-time" data-city-time="${s.id}">—</div>
              <div class="mh-city-tz" data-city-tz="${s.id}">—</div>
            </div>
          </div>

          <div class="mh-bar-col">
            <div class="mh-session-status-line" data-session-line="${s.id}">
              <span data-session-status="${s.id}">${s.city.toUpperCase()} SESSION</span>
              <span class="mh-session-hours-local">${localHours}</span>
            </div>
            <div class="mh-bar-track">${bars}</div>
          </div>
        </div>
      `;
    }).join('');

    const bestCards = computeBestTimes(sessionRanges, win.startMs, displayTz, use24h);
    const curTzOpt = TZ_OPTIONS.find((o) => o.tz === displayTz) || { label: shortCityFromTz(displayTz) };

    mount.innerHTML = `
      <div class="tool-header">
        <div class="tool-header-left">
          <div class="tool-hero-icon" aria-hidden="true">${window.TT.ICONS['market-hours']}</div>
          <div>
            <div class="tool-title-row">
              <h1 class="tool-title">Forex Market Hours</h1>
              <button type="button" class="how-it-works-btn" data-open-docs="market-hours">
                ${ui.INFO_SVG}
                <span>How it works</span>
              </button>
            </div>
            <p class="tool-subtitle">Track trading sessions across the globe in real-time</p>
          </div>
        </div>

        <div class="mh-header-controls">
          <button type="button" class="format-toggle" id="mh-fmt-toggle" aria-label="Toggle 12-hour or 24-hour clock">
            <span class="${!use24h ? 'is-active' : ''}">12h</span>
            <span class="switch-track${use24h ? ' is-on' : ''}"><span class="switch-thumb"></span></span>
            <span class="${use24h ? 'is-active' : ''}">24h</span>
          </button>

          <div class="live-clock-pill" id="mh-live-clock" aria-label="Current time in selected timezone">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.9)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><polyline points="12 6.5 12 12 16 14"/></svg>
            <div>
              <div class="live-clock-time" id="mh-clock-time">—</div>
              <div class="live-clock-day" id="mh-clock-day">—</div>
            </div>
          </div>
        </div>
      </div>

      <section class="mh-card surface-3d">
        <div class="mh-toolbar-row">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <span class="mh-market-pill is-closed" id="mh-market-pill">
              <span class="dot-static dot-red" id="mh-market-dot"></span>
              <span id="mh-market-text">Market Closed</span>
            </span>
            <button type="button" class="cta-link-btn" id="mh-live-reset" hidden>↺ Reset to live</button>
          </div>

          <div class="mh-toolbar-right">
            <span style="font-size:12px;color:var(--text-muted);" id="mh-scrub-hint">Drag marker to inspect any hour</span>
            <button type="button" class="picker-trigger" id="mh-tz-btn" style="min-height:34px;padding:5px 11px;font-size:12.5px;" aria-haspopup="listbox" aria-expanded="false">
              <span class="picker-muted-label">Zone</span>
              <span>${ui.escapeHtml(curTzOpt.label)}</span>
              ${ui.CHEVRON_SVG}
            </button>
          </div>
        </div>

        <div class="mh-swipe-hint" aria-hidden="true">← Swipe timeline to view all 24 hours →</div>
        <div class="mh-scroll-wrap">
          <div class="mh-timeline-board">
            <div class="mh-axis-row">
              <div></div>
              <div class="mh-axis-track-wrap">
                ${dayNightHtml}
                <div class="mh-axis-ticks">${tickLabelsHtml}</div>
              </div>
            </div>

            <div class="mh-rows-stage">
              ${rowsHtml}

              <div class="mh-volume-row">
                <div>
                  <div class="mh-volume-caption" id="mh-vol-sentence">Trading Volume is usually closed at this time.</div>
                  <div class="mh-volume-badge" id="mh-vol-badge">
                    <span class="dot-static dot-muted" id="mh-vol-dot"></span>
                    <span id="mh-vol-label">Closed</span>
                  </div>
                </div>
                <div class="mh-volume-chart-wrap">
                  ${buildActivitySvg(sessionRanges)}
                </div>
              </div>

              <!-- Draggable vertical laser marker -->
              <div class="mh-scrubber-layer" id="mh-scrubber-layer">
                <div class="mh-scrubber-hitarea" id="mh-scrubber-hit" title="Click or drag to inspect any time today"></div>
                <div class="mh-scrubber-line" id="mh-scrubber-line"></div>
                <div class="mh-scrubber-node" id="mh-scrubber-node"></div>
                <button type="button" class="mh-scrubber-handle" id="mh-scrubber-handle" role="slider" aria-label="Checked time of day" aria-valuemin="0" aria-valuemax="1440" aria-valuenow="0">—</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div class="best-times-head">
        <h2 class="best-times-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
          <span>Best Times to Trade</span>
        </h2>
        <span style="font-size:12.5px;color:var(--text-muted);" id="mh-best-tz-note">Shown in ${ui.escapeHtml(formatOffsetLabel(getTzParts(nowMs, displayTz).offsetMinutes))} · tap a window to inspect</span>
      </div>

      <div class="best-times-grid">
        ${bestCards.map((c) => `
          <button type="button" class="best-card" data-jump-min="${c.jumpMin}">
            <div class="best-card-top">
              <span class="best-card-tag" style="${c.tagStyle}">${ui.escapeHtml(c.tag)}</span>
              <span class="best-card-label">${ui.escapeHtml(c.label)}</span>
            </div>
            <div class="best-card-hours">${ui.escapeHtml(c.hours)}</div>
            <p class="best-card-desc">${ui.escapeHtml(c.desc)}</p>
            <span class="best-card-hint">Jump marker →</span>
          </button>
        `).join('')}
      </div>
    `;

    // Bind interactive controls
    mount.querySelector('#mh-fmt-toggle').addEventListener('click', () => {
      use24h = !use24h;
      if (window.TT.savePref) window.TT.savePref('use24h', use24h);
      renderFull(mount);
    });

    mount.querySelector('#mh-tz-btn').addEventListener('click', (e) => {
      ui.openTimezonePicker(e.currentTarget, TZ_OPTIONS, displayTz, (nextTz) => {
        displayTz = nextTz;
        if (window.TT.savePref) window.TT.savePref('displayTz', nextTz);
        scrubOffsetMin = null;
        renderFull(mount);
      });
    });

    mount.querySelector('#mh-live-reset').addEventListener('click', () => {
      scrubOffsetMin = null;
      updateLive(mount);
    });

    mount.querySelectorAll('[data-jump-min]').forEach((card) => {
      card.addEventListener('click', () => {
        scrubOffsetMin = Number(card.getAttribute('data-jump-min'));
        updateLive(mount);
      });
    });

    // Smooth pointer dragging for scrubber
    const layer = mount.querySelector('#mh-scrubber-layer');
    const hit = mount.querySelector('#mh-scrubber-hit');
    const handle = mount.querySelector('#mh-scrubber-handle');
    let dragging = false;

    function offsetFromClientX(clientX) {
      const rect = layer.getBoundingClientRect();
      const frac = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      return Math.round(frac * 1440);
    }

    function onPointerDown(e) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      dragging = true;
      scrubOffsetMin = offsetFromClientX(e.clientX);
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
      updateLive(mount);
    }

    function onPointerMove(e) {
      if (!dragging) return;
      scrubOffsetMin = offsetFromClientX(e.clientX);
      updateLive(mount);
    }

    function onPointerUp(e) {
      if (!dragging) return;
      dragging = false;
      try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
    }

    hit.addEventListener('pointerdown', onPointerDown);
    hit.addEventListener('pointermove', onPointerMove);
    hit.addEventListener('pointerup', onPointerUp);
    hit.addEventListener('pointercancel', onPointerUp);

    handle.addEventListener('pointerdown', onPointerDown);
    handle.addEventListener('pointermove', onPointerMove);
    handle.addEventListener('pointerup', onPointerUp);
    handle.addEventListener('pointercancel', onPointerUp);

    // Keyboard accessibility for scrubber handle
    handle.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 60 : 15;
      const nowOffset = scrubOffsetMin !== null
        ? scrubOffsetMin
        : Math.max(0, Math.min(1440, Math.round((Date.now() - win.startMs) / 60000)));
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        scrubOffsetMin = Math.max(0, nowOffset - step);
        updateLive(mount);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        scrubOffsetMin = Math.min(1440, nowOffset + step);
        updateLive(mount);
      } else if (e.key === 'Home') {
        e.preventDefault();
        scrubOffsetMin = 0;
        updateLive(mount);
      } else if (e.key === 'End') {
        e.preventDefault();
        scrubOffsetMin = 1440;
        updateLive(mount);
      } else if (e.key === 'Escape') {
        scrubOffsetMin = null;
        updateLive(mount);
      }
    });

    updateLive(mount);
  }

  function updateLive(mount) {
    if (!mount || !mount.querySelector('#mh-clock-time')) return;
    const nowMs = Date.now();
    const win = getTimelineWindow(nowMs, displayTz);
    const expectedKey = `${displayTz}|${use24h}|${win.anchorDate.year}-${win.anchorDate.month}-${win.anchorDate.day}`;
    if (expectedKey !== cachedWindowKey) {
      renderFull(mount);
      return;
    }

    const isScrubbing = scrubOffsetMin !== null;
    const checkedMs = isScrubbing ? win.startMs + scrubOffsetMin * 60000 : nowMs;
    const offsetMin = isScrubbing
      ? scrubOffsetMin
      : Math.max(0, Math.min(1440, (nowMs - win.startMs) / 60000));
    const pct = (offsetMin / 1440) * 100;

    // Live blue header clock ALWAYS tracks actual live device time in selected zone
    const liveParts = getTzParts(nowMs, displayTz);
    mount.querySelector('#mh-clock-time').textContent = formatClock(liveParts.hour, liveParts.minute, use24h);
    mount.querySelector('#mh-clock-day').textContent = liveParts.weekdayStr;

    // Market status pill reflects checked time (live or scrubbed!)
    const marketOpen = isForexMarketOpen(checkedMs);
    const pill = mount.querySelector('#mh-market-pill');
    const dot = mount.querySelector('#mh-market-dot');
    const mText = mount.querySelector('#mh-market-text');
    pill.classList.toggle('is-open', marketOpen);
    pill.classList.toggle('is-closed', !marketOpen);
    dot.className = marketOpen ? 'dot-pulse' : 'dot-static dot-red';
    mText.textContent = marketOpen
      ? (isScrubbing ? 'Market Open at Checked Time' : 'Market Open')
      : (isScrubbing ? 'Market Closed at Checked Time' : 'Market Closed');

    // Show reset button when scrubbed
    mount.querySelector('#mh-live-reset').hidden = !isScrubbing;
    mount.querySelector('#mh-scrub-hint').textContent = isScrubbing
      ? 'Inspecting selected time'
      : 'Drag marker to inspect any hour';

    // Update scrubber line & handle
    const lineEl = mount.querySelector('#mh-scrubber-line');
    const nodeEl = mount.querySelector('#mh-scrubber-node');
    const handleEl = mount.querySelector('#mh-scrubber-handle');
    lineEl.style.left = `${pct.toFixed(3)}%`;
    nodeEl.style.left = `${pct.toFixed(3)}%`;
    handleEl.style.left = `${pct.toFixed(3)}%`;
    lineEl.classList.toggle('is-scrubbing', isScrubbing);
    handleEl.classList.toggle('is-scrubbing', isScrubbing);
    const checkedParts = getTzParts(checkedMs, displayTz);
    handleEl.textContent = formatClock(checkedParts.hour, checkedParts.minute, use24h);
    handleEl.setAttribute('aria-valuenow', String(Math.round(offsetMin)));
    handleEl.setAttribute('aria-valuetext', `${checkedParts.weekdayStr} ${handleEl.textContent}`);

    // Update each city's clock + open/closed status
    const sessionRanges = {};
    for (const s of SESSIONS) {
      sessionRanges[s.id] = getSessionDisplaySegments(s, checkedMs, win.startMs);
      const cp = getTzParts(checkedMs, s.tz);
      const timeEl = mount.querySelector(`[data-city-time="${s.id}"]`);
      const tzEl = mount.querySelector(`[data-city-tz="${s.id}"]`);
      const lineS = mount.querySelector(`[data-session-line="${s.id}"]`);
      const statEl = mount.querySelector(`[data-session-status="${s.id}"]`);
      const open = isSessionOpenAt(s, checkedMs, marketOpen);

      if (timeEl) timeEl.textContent = formatClock(cp.hour, cp.minute, use24h);
      if (tzEl) tzEl.textContent = formatDateLine(checkedMs, s.tz);
      if (lineS) lineS.classList.toggle('is-open', open);
      if (statEl) statEl.textContent = `${s.city.toUpperCase()} SESSION ${open ? 'OPEN' : 'CLOSED'}`;

      mount.querySelectorAll(`[data-bar-session="${s.id}"]`).forEach((b) => {
        b.classList.toggle('is-dim', !open);
      });
    }

    // Activity summary
    const act = classifyActivity(checkedMs, sessionRanges, win.startMs);
    mount.querySelector('#mh-vol-sentence').textContent = act.sentence;
    mount.querySelector('#mh-vol-dot').className = `dot-static ${act.dotClass}`;
    mount.querySelector('#mh-vol-label').textContent = act.label;
  }

  function render(mount) {
    destroy();
    activeMount = mount;
    // Load persisted prefs once
    if (window.TT.getPref) {
      const saved24 = window.TT.getPref('use24h');
      if (typeof saved24 === 'boolean') use24h = saved24;
      const savedTz = window.TT.getPref('displayTz');
      if (savedTz) displayTz = savedTz;
    }
    renderFull(mount);
    tickTimer = setInterval(() => {
      if (activeMount === mount) updateLive(mount);
    }, 1000);
  }

  function destroy() {
    if (tickTimer) {
      clearInterval(tickTimer);
      tickTimer = null;
    }
    activeMount = null;
  }

  // Expose helper for Hub live badge and automated verification tests
  window.TT.marketHoursUtil = {
    SESSIONS,
    isForexMarketOpen,
    isSessionOpenAt,
    getTzParts,
    zonedLocalToUtc,
    getTimelineWindow,
    getSessionDisplaySegments,
    computeBestTimes,
    formatClockFromMs,
  };

  window.TT.calculators['market-hours'] = { render, destroy };
})();
