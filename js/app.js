/* ============================================================================
   js/app.js — Landing Page (#/), Tools Hub (#/tools) & Hash Router
   ============================================================================ */
(function () {
  window.TT = window.TT || {};

  const { TOOLS, ICONS, ui } = window.TT;
  const PREFS_KEY = 'tt_prefs_v1';

  let activeView = null;
  let hubTimer = null;

  function loadPrefs() {
    try {
      return JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') || {};
    } catch {
      return {};
    }
  }

  function getPref(key) {
    return loadPrefs()[key];
  }

  function savePref(key, value) {
    try {
      const prefs = loadPrefs();
      prefs[key] = value;
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  window.TT.getPref = getPref;
  window.TT.savePref = savePref;

  function getToolById(id) {
    return TOOLS.find((t) => t.id === id) || null;
  }

  function destroyCurrentView() {
    if (hubTimer) {
      clearInterval(hubTimer);
      hubTimer = null;
    }
    if (activeView && window.TT.calculators[activeView] && window.TT.calculators[activeView].destroy) {
      window.TT.calculators[activeView].destroy();
    }
  }

  function updateMarketStatusPill(el, compact = false) {
    if (!el || !window.TT.marketHoursUtil) return;
    const now = Date.now();
    const isOpen = window.TT.marketHoursUtil.isForexMarketOpen(now);
    const activeSessions = window.TT.marketHoursUtil.SESSIONS
      .filter((s) => window.TT.marketHoursUtil.isSessionOpenAt(s, now, isOpen))
      .map((s) => s.city);

    const dot = isOpen ? `<span class="dot-pulse"></span>` : `<span class="dot-static dot-red"></span>`;
    let label;
    if (isOpen) {
      label = compact
        ? 'Markets Open'
        : (activeSessions.length ? `Market Open · ${activeSessions.join(' + ')}` : 'Market Open');
    } else {
      label = compact ? 'Weekend Closed' : 'Market Closed · Weekend';
    }
    el.innerHTML = `${dot}<span>${ui.escapeHtml(label)}</span>`;
  }

  /* ---- Main Landing Page (#/) — NO direct list of tool names ---- */
  function renderLanding(mount) {
    mount.innerHTML = `
      <div class="landing-page">
        <!-- Clean Landing Header -->
        <nav class="landing-nav" aria-label="Main navigation">
          <button type="button" class="brand-lockup" id="landing-brand-btn" aria-label="Trading Desk home">
            <span class="brand-gem" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 2 3 7v10l9 5 9-5V7l-9-5z"/>
                <path d="m3 7 9 5 9-5"/>
                <path d="M12 22V12"/>
              </svg>
            </span>
            <span class="brand-name">Trading Desk</span>
          </button>

          <button type="button" class="hub-status-pill landing-status-pill" id="landing-market-status" data-go-tools aria-label="Open workspace"></button>
        </nav>

        <!-- Hero Section -->
        <section class="hero-grid">
          <div class="hero-copy">
            <span class="hero-eyebrow">
              <span class="dot-pulse"></span>
              <span>Precision Dark-Mode Workspace</span>
            </span>

            <h1 class="hero-title">
              Plan Every Trade.<br/>
              <span class="hero-title-accent">Control Every Risk.</span>
            </h1>

            <p class="hero-subtitle">
              Fast, exact calculations and live global session clarity built for disciplined execution — zero clutter, zero guesswork, tuned for both thumb and desktop.
            </p>

            <div class="hero-actions">
              <button type="button" class="btn-primary-3d" data-go-tools>
                <span>Open Workspace</span>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
              </button>
              <button type="button" class="btn-glass-3d" id="btn-scroll-highlights">
                <span>See Highlights</span>
              </button>
            </div>

            <div class="hero-trust-row">
              <div class="trust-stat">
                <strong>Exact</strong>
                <span>Decimal engine</span>
              </div>
              <div class="trust-divider" aria-hidden="true"></div>
              <div class="trust-stat">
                <strong>DST-Aware</strong>
                <span>Live global sync</span>
              </div>
              <div class="trust-divider" aria-hidden="true"></div>
              <div class="trust-stat">
                <strong>Instant</strong>
                <span>Mobile-first UX</span>
              </div>
            </div>
          </div>

          <!-- Abstract 3D Cockpit Preview (no tool names listed) -->
          <div class="hero-stage-wrap" aria-hidden="true">
            <div class="hero-stage-glow"></div>
            <div class="hero-preview-card surface-3d" data-tilt-card>
              <div class="preview-topbar">
                <span class="preview-dot-row">
                  <span class="p-dot p-red"></span>
                  <span class="p-dot p-amber"></span>
                  <span class="p-dot p-green"></span>
                </span>
                <span class="preview-badge mono">PRECISION ENGINE</span>
              </div>

              <div class="preview-hero-stat">
                <span class="preview-label">Risk Symmetry</span>
                <div class="preview-big mono">1 : 2.00</div>
                <div class="rr-bar-track preview-bar">
                  <div class="rr-bar-risk" style="width:33.3%;"></div>
                  <div class="rr-bar-reward" style="width:66.7%;"></div>
                </div>
              </div>

              <div class="preview-tiles">
                <div class="preview-tile">
                  <span class="preview-tile-label">Disciplined Size</span>
                  <span class="preview-tile-val mono">0.50</span>
                  <span class="preview-tile-sub">Rounded strictly down</span>
                </div>
                <div class="preview-tile">
                  <span class="preview-tile-label">Break-even</span>
                  <span class="preview-tile-val mono is-blue">33.3%</span>
                  <span class="preview-tile-sub">Exact probability floor</span>
                </div>
              </div>

              <div class="preview-wave-box">
                <div class="preview-wave-meta">
                  <span>Typical Activity Profile</span>
                  <span class="preview-wave-pill"><span class="dot-pulse"></span>Synced</span>
                </div>
                <svg class="preview-wave-svg" viewBox="0 0 360 64" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="pv-grad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.38"/>
                      <stop offset="100%" stop-color="#1d4ed8" stop-opacity="0.02"/>
                    </linearGradient>
                  </defs>
                  <path d="M0 50 C 40 48, 60 36, 90 38 C 120 40, 145 46, 170 30 C 195 14, 215 16, 245 14 C 275 12, 290 34, 320 40 C 338 44, 350 42, 360 44 L360 64 L0 64 Z" fill="url(#pv-grad)"/>
                  <path d="M0 50 C 40 48, 60 36, 90 38 C 120 40, 145 46, 170 30 C 195 14, 215 16, 245 14 C 275 12, 290 34, 320 40 C 338 44, 350 42, 360 44" fill="none" stroke="#60a5fa" stroke-width="2.2"/>
                  <line x1="230" y1="4" x2="230" y2="62" stroke="#34d399" stroke-width="1.6" stroke-dasharray="3 3" opacity="0.9"/>
                  <circle cx="230" cy="14" r="4" fill="#34d399"/>
                </svg>
              </div>
            </div>
          </div>
        </section>

        <!-- Clean Capability Pillars (no tool names listed) -->
        <section class="pillars-section" id="highlights" aria-label="Platform highlights">
          <div class="pillars-grid">
            <article class="pillar-card surface-3d" data-tilt-card>
              <div class="pillar-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
              </div>
              <h2 class="pillar-title">Precision Without Drift</h2>
              <p class="pillar-desc">Exact decimal math avoids rounding surprises and keeps downside calculations strictly disciplined before you place a single order.</p>
            </article>

            <article class="pillar-card surface-3d" data-tilt-card>
              <div class="pillar-icon is-emerald">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><polyline points="12 6.5 12 12 16 14"/></svg>
              </div>
              <h2 class="pillar-title">Live Global Timing</h2>
              <p class="pillar-desc">Follow major market windows in your local timezone with automatic daylight-saving adjustments and interactive time scrubbing.</p>
            </article>

            <article class="pillar-card surface-3d" data-tilt-card>
              <div class="pillar-icon is-indigo">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="2.5"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>
              </div>
              <h2 class="pillar-title">Built for Every Screen</h2>
              <p class="pillar-desc">Full touch targets, smooth bottom-sheet controls, zero account friction, and instant calculations across phone, tablet, and desktop.</p>
            </article>
          </div>
        </section>

        <!-- Bottom CTA Banner -->
        <section class="landing-cta-card surface-3d">
          <div>
            <h2 class="landing-cta-title">Ready to step inside?</h2>
            <p class="landing-cta-desc">Open the complete workspace and plan your next setup with clarity.</p>
          </div>
          <button type="button" class="btn-primary-3d" data-go-tools>
            <span>Enter Workspace</span>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
          </button>
        </section>
      </div>
    `;

    mount.querySelectorAll('[data-go-tools]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.playMoneyBlast(btn, () => navigate('tools'));
      });
    });

    const brandBtn = mount.querySelector('#landing-brand-btn');
    if (brandBtn) {
      brandBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    }

    const scrollBtn = mount.querySelector('#btn-scroll-highlights');
    if (scrollBtn) {
      scrollBtn.addEventListener('click', () => {
        const el = mount.querySelector('#highlights');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    const statusEl = mount.querySelector('#landing-market-status');
    updateMarketStatusPill(statusEl, true);
    hubTimer = setInterval(() => updateMarketStatusPill(statusEl, true), 15000);
    ui.attachCardTilt(mount);
  }

  /* ---- Tools Hub (#/tools) ---- */
  function renderHub(mount) {
    const planTools = TOOLS.filter((t) => t.group === 'plan');
    const riskTools = TOOLS.filter((t) => t.group === 'risk');
    const marketTools = TOOLS.filter((t) => t.group === 'market');

    const renderGroupCard = (tool) => `
      <button type="button" class="hub-card" data-open-tool="${ui.escapeHtml(tool.id)}" data-tilt-card>
        <div class="hub-card-icon${tool.isLive ? ' is-green' : ''}" aria-hidden="true">${ICONS[tool.id]}</div>
        <div class="hub-card-body">
          <div class="hub-card-title-row">
            <span class="hub-card-title">${ui.escapeHtml(tool.title)}</span>
            ${tool.isLive ? `<span class="badge-live"><span class="dot-pulse"></span>Live</span>` : ''}
          </div>
          <div class="hub-card-desc">${ui.escapeHtml(tool.hubDesc)}</div>
        </div>
        <span class="hub-card-arrow" aria-hidden="true">${ui.ARROW_RIGHT_SVG}</span>
      </button>
    `;

    mount.innerHTML = `
      <div class="hub-nav-row">
        <button type="button" class="nav-pill" id="hub-back-home" aria-label="Back to home">
          <span aria-hidden="true">←</span>
          <span>Home</span>
        </button>
        <button type="button" class="hub-status-pill" id="hub-market-status" data-open-tool="market-hours" aria-label="View live forex market hours"></button>
      </div>

      <div class="hub-header">
        <div>
          <h1 class="hub-title">Trading Tools</h1>
          <p class="hub-subtitle">Calculators and utilities for planning trades and managing risk.</p>
        </div>
      </div>

      <div class="hub-columns">
        <div class="hub-column">
          <section aria-labelledby="grp-plan">
            <h2 class="hub-group-label" id="grp-plan">Plan a trade</h2>
            <div class="hub-group-stack">
              ${planTools.map(renderGroupCard).join('')}
            </div>
          </section>
        </div>

        <div class="hub-column">
          <section aria-labelledby="grp-risk">
            <h2 class="hub-group-label" id="grp-risk">Risk and growth</h2>
            <div class="hub-group-stack">
              ${riskTools.map(renderGroupCard).join('')}
            </div>
          </section>

          <section aria-labelledby="grp-market">
            <h2 class="hub-group-label" id="grp-market">Market</h2>
            <div class="hub-group-stack">
              ${marketTools.map(renderGroupCard).join('')}
            </div>
          </section>
        </div>
      </div>
    `;

    mount.querySelector('#hub-back-home').addEventListener('click', () => navigate(null));
    mount.querySelectorAll('[data-open-tool]').forEach((btn) => {
      btn.addEventListener('click', () => {
        navigate(btn.getAttribute('data-open-tool'));
      });
    });

    ui.attachCardTilt(mount);
    const statusEl = mount.querySelector('#hub-market-status');
    updateMarketStatusPill(statusEl, false);
    hubTimer = setInterval(() => updateMarketStatusPill(statusEl, false), 10000);
  }

  function renderSwitchMenu(currentId) {
    const menu = document.getElementById('switch-tool-menu');
    menu.innerHTML = `<div class="sheet-handle" aria-hidden="true"></div><div class="sheet-title">Switch tool</div>` + TOOLS.map((t) => {
      const cur = t.id === currentId ? ' is-current' : '';
      return `
        <button type="button" class="switch-item${cur}" data-switch-to="${ui.escapeHtml(t.id)}" role="option" aria-selected="${t.id === currentId ? 'true' : 'false'}">
          <span class="switch-item-icon">${ICONS[t.id]}</span>
          <span class="switch-item-text">${ui.escapeHtml(t.title)}</span>
          ${t.isLive ? `<span class="badge-live" style="margin-left:auto;">Live</span>` : ''}
        </button>
      `;
    }).join('');
    menu.querySelectorAll('[data-switch-to]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextId = btn.getAttribute('data-switch-to');
        ui.closePopovers();
        navigate(nextId);
      });
    });
  }

  function renderRoute(route) {
    ui.closePopovers();
    destroyCurrentView();

    const mount = document.getElementById('app-view');
    const shell = document.querySelector('.app-shell');
    const topbar = document.getElementById('tool-topbar');

    // Re-trigger smooth 3D view entrance
    mount.classList.remove('view-enter');
    void mount.offsetWidth;
    mount.classList.add('view-enter');

    if (route === 'tools') {
      activeView = 'tools';
      topbar.hidden = true;
      shell.classList.remove('wide-mode');
      document.title = 'Trading Tools — Workspace';
      renderHub(mount);
    } else if (route && getToolById(route) && window.TT.calculators[route]) {
      const tool = getToolById(route);
      activeView = tool.id;
      topbar.hidden = false;
      shell.classList.toggle('wide-mode', tool.id === 'market-hours');
      document.title = `${tool.title} — Trading Desk`;
      window.TT.calculators[tool.id].render(mount);
    } else {
      activeView = null;
      topbar.hidden = true;
      shell.classList.remove('wide-mode');
      document.title = 'Trading Desk — Precision Risk & Session Utility Suite';
      renderLanding(mount);
    }

    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function navigate(route) {
    const nextHash = route ? `#/${route}` : '#/';
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      renderRoute(route);
    }
  }

  window.TT.navigate = navigate;

  function parseHash() {
    const h = (window.location.hash || '').replace(/^#\/?/, '').trim();
    if (h === 'tools') return 'tools';
    return h && getToolById(h) ? h : null;
  }

  function init() {
    ui.initGlobalInteractions();
    ui.initStarfield();

    document.getElementById('btn-all-tools').addEventListener('click', () => navigate('tools'));

    const switchBtn = document.getElementById('btn-switch-tool');
    const switchMenu = document.getElementById('switch-tool-menu');
    switchBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = switchMenu.hidden;
      ui.closePopovers();
      if (willOpen) {
        renderSwitchMenu(activeView);
        ui.positionPopover(switchMenu, switchBtn, 'right');
        switchBtn.setAttribute('aria-expanded', 'true');
        switchMenu.hidden = false;
      }
    });

    document.addEventListener('click', (e) => {
      if (!switchMenu.hidden && !switchMenu.contains(e.target) && !switchBtn.contains(e.target)) {
        ui.closePopovers();
      }
    });

    window.addEventListener('hashchange', () => {
      ui.closePopovers();
      renderRoute(parseHash());
    });

    renderRoute(parseHash());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
