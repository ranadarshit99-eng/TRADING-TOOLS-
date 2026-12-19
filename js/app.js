/* ============================================================================
   js/app.js — Trading Tools Hub, Hash Router & Lifecycle Coordinator
   ============================================================================ */
(function () {
  window.TT = window.TT || {};

  const { TOOLS, ICONS, ui } = window.TT;
  const PREFS_KEY = 'tt_prefs_v1';

  let activeToolId = null;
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
    if (activeToolId && window.TT.calculators[activeToolId] && window.TT.calculators[activeToolId].destroy) {
      window.TT.calculators[activeToolId].destroy();
    }
  }

  function updateHubLiveStatus(mount) {
    const pill = mount.querySelector('#hub-market-status');
    if (!pill || !window.TT.marketHoursUtil) return;
    const now = Date.now();
    const isOpen = window.TT.marketHoursUtil.isForexMarketOpen(now);
    const activeSessions = window.TT.marketHoursUtil.SESSIONS
      .filter((s) => window.TT.marketHoursUtil.isSessionOpenAt(s, now, isOpen))
      .map((s) => s.city);

    const dot = isOpen ? `<span class="dot-pulse"></span>` : `<span class="dot-static dot-red"></span>`;
    const label = isOpen
      ? (activeSessions.length ? `Market Open · ${activeSessions.join(' + ')}` : 'Market Open')
      : 'Market Closed · Weekend';
    pill.innerHTML = `${dot}<span>${ui.escapeHtml(label)}</span>`;
  }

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
      <div class="hub-header">
        <div>
          <h1 class="hub-title">Trading Tools</h1>
          <p class="hub-subtitle">Calculators and utilities for planning trades and managing risk.</p>
        </div>
        <button type="button" class="hub-status-pill" id="hub-market-status" data-open-tool="market-hours" aria-label="View live forex market hours"></button>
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

    mount.querySelectorAll('[data-open-tool]').forEach((btn) => {
      btn.addEventListener('click', () => {
        navigate(btn.getAttribute('data-open-tool'));
      });
    });

    ui.attachCardTilt(mount);
    updateHubLiveStatus(mount);
    hubTimer = setInterval(() => updateHubLiveStatus(mount), 10000);
  }

  function renderSwitchMenu(currentId) {
    const menu = document.getElementById('switch-tool-menu');
    menu.innerHTML = TOOLS.map((t) => {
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

  function renderRoute(toolId) {
    ui.closePopovers();
    destroyCurrentView();

    const mount = document.getElementById('app-view');
    const shell = document.querySelector('.app-shell');
    const topbar = document.getElementById('tool-topbar');

    // Re-trigger smooth 3D view entrance
    mount.classList.remove('view-enter');
    void mount.offsetWidth;
    mount.classList.add('view-enter');

    const tool = getToolById(toolId);
    if (!tool || !window.TT.calculators[tool.id]) {
      activeToolId = null;
      topbar.hidden = true;
      shell.classList.remove('wide-mode');
      document.title = 'Trading Tools — Risk, Position Sizing & Market Hours Suite';
      renderHub(mount);
    } else {
      activeToolId = tool.id;
      topbar.hidden = false;
      shell.classList.toggle('wide-mode', tool.id === 'market-hours');
      document.title = `${tool.title} — Trading Tools`;
      window.TT.calculators[tool.id].render(mount);
    }

    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function navigate(toolId) {
    const nextHash = toolId ? `#/${toolId}` : '#/';
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      renderRoute(toolId);
    }
  }

  window.TT.navigate = navigate;

  function parseHash() {
    const h = (window.location.hash || '').replace(/^#\/?/, '').trim();
    return h && getToolById(h) ? h : null;
  }

  function init() {
    ui.initGlobalInteractions();
    ui.initStarfield();

    document.getElementById('btn-all-tools').addEventListener('click', () => navigate(null));

    const switchBtn = document.getElementById('btn-switch-tool');
    const switchMenu = document.getElementById('switch-tool-menu');
    switchBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = switchMenu.hidden;
      ui.closePopovers();
      if (willOpen) {
        renderSwitchMenu(activeToolId);
        ui.positionPopover(switchMenu, switchBtn, 'right');
        switchBtn.setAttribute('aria-expanded', 'true');
        // Wire close behavior cleanly via shared popover state
        switchMenu.hidden = false;
        // Register in ui click-outside handler by re-checking document click:
      }
    });

    // Ensure Switch Tool menu closes on outside click or Escape
    document.addEventListener('click', (e) => {
      if (!switchMenu.hidden && !switchMenu.contains(e.target) && !switchBtn.contains(e.target)) {
        switchMenu.hidden = true;
        switchBtn.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !switchMenu.hidden) {
        switchMenu.hidden = true;
        switchBtn.setAttribute('aria-expanded', 'false');
      }
    });

    window.addEventListener('hashchange', () => {
      switchMenu.hidden = true;
      switchBtn.setAttribute('aria-expanded', 'false');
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
