/* ============================================================================
   js/ui.js — Reusable 3D UI Components, Popovers, Modals, Tilt & Starfield
   ============================================================================ */
(function () {
  window.TT = window.TT || {};

  let openPopover = null;
  let openTrigger = null;
  let activeTooltipTarget = null;
  let toastTimer = null;

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg, duration = 2400) {
    const el = document.getElementById('toast-bar');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, duration);
  }

  // Shared SVG glyphs
  const CHEVRON_SVG = `<svg class="chevron-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;
  const RESET_SVG = `<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`;
  const INFO_SVG = `<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;
  const ARROW_RIGHT_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>`;

  function infoTipHtml(text) {
    return `<button type="button" class="info-icon-btn" data-tooltip="${escapeHtml(text)}" aria-label="${escapeHtml(text)}">${INFO_SVG}</button>`;
  }

  function renderToolHeader(tool) {
    return `
      <div class="tool-header">
        <div class="tool-header-left">
          <div>
            <div class="tool-title-row">
              <h1 class="tool-title">${escapeHtml(tool.title)}</h1>
              <button type="button" class="how-it-works-btn" data-open-docs="${escapeHtml(tool.id)}">
                ${INFO_SVG}
                <span>How it works</span>
              </button>
            </div>
            <p class="tool-subtitle">${escapeHtml(tool.subtitle)}</p>
          </div>
        </div>
      </div>
    `;
  }

  function renderAccordion(id, title, bodyHtml, isOpen = false) {
    return `
      <div class="accordion${isOpen ? ' is-open' : ''}" data-accordion="${escapeHtml(id)}">
        <button type="button" class="accordion-trigger" aria-expanded="${isOpen ? 'true' : 'false'}">
          <span>${escapeHtml(title)}</span>
          ${CHEVRON_SVG}
        </button>
        <div class="accordion-panel">
          <div class="accordion-inner">
            <div class="accordion-content" data-accordion-body="${escapeHtml(id)}">
              ${bodyHtml}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function bindAccordions(root) {
    root.querySelectorAll('.accordion-trigger').forEach((btn) => {
      btn.addEventListener('click', () => {
        const acc = btn.closest('.accordion');
        const nextOpen = !acc.classList.contains('is-open');
        acc.classList.toggle('is-open', nextOpen);
        btn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
      });
    });
  }

  // ---- Positioning Popovers (desktop floating / mobile bottom sheet) ----
  function isMobileSheet() {
    return window.innerWidth <= 640;
  }

  function showSheetBackdrop() {
    const bd = document.getElementById('sheet-backdrop');
    if (bd && isMobileSheet()) {
      bd.hidden = false;
      document.body.style.overflow = 'hidden';
    }
  }

  function hideSheetBackdrop() {
    const bd = document.getElementById('sheet-backdrop');
    if (bd) bd.hidden = true;
    const modalBd = document.getElementById('docs-modal-backdrop');
    if (!modalBd || modalBd.hidden) {
      document.body.style.overflow = '';
    }
  }

  function positionPopover(popover, trigger, align = 'left') {
    popover.hidden = false;

    if (isMobileSheet()) {
      // Bottom-sheet layout controlled purely by CSS media query
      popover.style.left = '';
      popover.style.top = '';
      showSheetBackdrop();
      return;
    }

    hideSheetBackdrop();
    const tRect = trigger.getBoundingClientRect();
    const pRect = popover.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let left = align === 'right' ? tRect.right - pRect.width : tRect.left;
    left = Math.max(12, Math.min(left, vw - pRect.width - 12));

    let top = tRect.bottom + 8;
    if (top + pRect.height > vh - 12 && tRect.top - pRect.height - 8 > 12) {
      top = tRect.top - pRect.height - 8;
    } else if (top + pRect.height > vh - 12) {
      top = Math.max(12, vh - pRect.height - 12);
    }

    popover.style.left = `${Math.round(left)}px`;
    popover.style.top = `${Math.round(top)}px`;
  }

  function closePopovers() {
    if (openPopover) {
      openPopover.hidden = true;
      openPopover = null;
    }
    if (openTrigger) {
      openTrigger.setAttribute('aria-expanded', 'false');
      openTrigger = null;
    }
    const sm = document.getElementById('switch-tool-menu');
    const sb = document.getElementById('btn-switch-tool');
    if (sm && !sm.hidden) sm.hidden = true;
    if (sb) sb.setAttribute('aria-expanded', 'false');
    hideSheetBackdrop();
  }

  // ---- Searchable Instrument Picker ----
  function openInstrumentPicker(trigger, currentSymbol, onSelect) {
    const pop = document.getElementById('instrument-popover');
    const input = document.getElementById('instrument-search-input');
    const list = document.getElementById('instrument-list');
    if (openPopover === pop && openTrigger === trigger) {
      closePopovers();
      return;
    }
    closePopovers();
    openPopover = pop;
    openTrigger = trigger;
    trigger.setAttribute('aria-expanded', 'true');

    function renderList(query) {
      const q = (query || '').trim().toLowerCase();
      let html = '';
      let matches = 0;

      for (const cat of window.TT.CATEGORIES) {
        const items = window.TT.INSTRUMENTS.filter((inst) => {
          if (inst.category !== cat.id) return false;
          if (!q) return true;
          return (
            inst.symbol.toLowerCase().includes(q) ||
            inst.name.toLowerCase().includes(q) ||
            cat.label.toLowerCase().includes(q)
          );
        });
        if (!items.length) continue;
        matches += items.length;
        html += `<div class="inst-cat-label">${escapeHtml(cat.label)}</div>`;
        html += `<div class="inst-grid">`;
        for (const inst of items) {
          const sel = inst.symbol === currentSymbol ? ' is-selected' : '';
          html += `
            <button type="button" class="inst-option${sel}" data-pick-symbol="${escapeHtml(inst.symbol)}" role="option" aria-selected="${inst.symbol === currentSymbol ? 'true' : 'false'}">
              ${window.TT.renderInstrumentIcon(inst.symbol, 22)}
              <span>${escapeHtml(inst.symbol)}</span>
            </button>
          `;
        }
        html += `</div>`;
      }

      if (!matches) {
        html = `<div class="inst-empty">No instruments match “${escapeHtml(query)}”</div>`;
      }

      list.innerHTML = html;
      list.querySelectorAll('[data-pick-symbol]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const sym = btn.getAttribute('data-pick-symbol');
          closePopovers();
          onSelect(sym);
        });
      });
    }

    input.value = '';
    renderList('');
    input.oninput = () => renderList(input.value);
    positionPopover(pop, trigger, 'left');
    if (!isMobileSheet()) {
      requestAnimationFrame(() => input.focus());
    }
  }

  // ---- Account Currency Picker ----
  function openCurrencyPicker(trigger, currentCode, onSelect) {
    const pop = document.getElementById('currency-popover');
    if (openPopover === pop && openTrigger === trigger) {
      closePopovers();
      return;
    }
    closePopovers();
    openPopover = pop;
    openTrigger = trigger;
    trigger.setAttribute('aria-expanded', 'true');

    const html = `<div class="sheet-handle" aria-hidden="true"></div><div class="sheet-title">Account currency</div>` + Object.values(window.TT.CURRENCIES).map((cur) => {
      const sel = cur.code === currentCode ? ' is-selected' : '';
      return `
        <button type="button" class="cur-option${sel}" data-pick-cur="${escapeHtml(cur.code)}" role="option" aria-selected="${cur.code === currentCode ? 'true' : 'false'}">
          <span style="display:inline-flex;align-items:center;gap:9px;">
            ${window.TT.renderFlagCircle(cur.flag, 20)}
            <span>${escapeHtml(cur.code)}</span>
          </span>
          <span class="cur-option-sub">${escapeHtml(cur.symbol.trim())}</span>
        </button>
      `;
    }).join('');
    pop.innerHTML = html;
    pop.querySelectorAll('[data-pick-cur]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const code = btn.getAttribute('data-pick-cur');
        closePopovers();
        onSelect(code);
      });
    });
    positionPopover(pop, trigger, 'left');
  }

  // ---- Timezone Picker (for Forex Market Hours) ----
  function openTimezonePicker(trigger, options, currentTz, onSelect) {
    const pop = document.getElementById('tz-popover');
    if (openPopover === pop && openTrigger === trigger) {
      closePopovers();
      return;
    }
    closePopovers();
    openPopover = pop;
    openTrigger = trigger;
    trigger.setAttribute('aria-expanded', 'true');

    pop.innerHTML = `<div class="sheet-handle" aria-hidden="true"></div><div class="sheet-title">Display timezone</div>` + options.map((opt) => {
      const sel = opt.tz === currentTz ? ' is-selected' : '';
      return `
        <button type="button" class="cur-option${sel}" data-pick-tz="${escapeHtml(opt.tz)}" role="option" aria-selected="${opt.tz === currentTz ? 'true' : 'false'}">
          <span>${escapeHtml(opt.label)}</span>
          <span class="cur-option-sub">${escapeHtml(opt.sub || '')}</span>
        </button>
      `;
    }).join('');
    pop.querySelectorAll('[data-pick-tz]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tz = btn.getAttribute('data-pick-tz');
        closePopovers();
        onSelect(tz);
      });
    });
    positionPopover(pop, trigger, 'right');
  }

  // ---- How It Works Modal ----
  function openDocsModal(toolId) {
    const doc = window.TT.TOOL_DOCS[toolId];
    if (!doc) return;
    closePopovers();

    const backdrop = document.getElementById('docs-modal-backdrop');
    const iconEl = document.getElementById('docs-modal-icon');
    const titleEl = document.getElementById('docs-modal-title');
    const subEl = document.getElementById('docs-modal-subtitle');
    const bodyEl = document.getElementById('docs-modal-body');

    iconEl.innerHTML = window.TT.ICONS[toolId] || '';
    titleEl.textContent = doc.title;
    subEl.textContent = doc.subtitle;

    const formulasHtml = doc.formulas && doc.formulas.length ? `
      <section>
        <h3 class="doc-section-title">Formula</h3>
        <div class="doc-formula-box">
          ${doc.formulas.map((f) => `<div>${escapeHtml(f)}</div>`).join('')}
        </div>
      </section>
    ` : '';

    const stepsHtml = `
      <section>
        <h3 class="doc-section-title">Step by step</h3>
        <ol class="doc-list">
          ${doc.steps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
        </ol>
      </section>
    `;

    const exampleHtml = `
      <section>
        <h3 class="doc-section-title">${escapeHtml(doc.exampleTitle)}</h3>
        <div class="doc-example-box mono">
          ${doc.exampleLines.map((l) => `<div>${escapeHtml(l)}</div>`).join('')}
        </div>
      </section>
    `;

    const notesHtml = `
      <section>
        <h3 class="doc-section-title">Good to know</h3>
        <ul class="doc-list">
          ${doc.notes.map((n) => `<li>${escapeHtml(n)}</li>`).join('')}
        </ul>
      </section>
    `;

    bodyEl.innerHTML = formulasHtml + stepsHtml + exampleHtml + notesHtml;
    backdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    document.getElementById('docs-modal-close').focus();
  }

  function closeDocsModal() {
    const backdrop = document.getElementById('docs-modal-backdrop');
    if (backdrop && !backdrop.hidden) {
      backdrop.hidden = true;
      document.body.style.overflow = '';
    }
  }

  // ---- Global Event Delegation for Tooltips, Docs Buttons & Outside Click ----
  function initGlobalInteractions() {
    const tooltip = document.getElementById('floating-tooltip');

    document.addEventListener('click', (e) => {
      // How it works button
      const docsBtn = e.target.closest('[data-open-docs]');
      if (docsBtn) {
        e.preventDefault();
        openDocsModal(docsBtn.getAttribute('data-open-docs'));
        return;
      }

      // Close mobile bottom-sheet backdrop tap
      if (e.target.id === 'sheet-backdrop') {
        closePopovers();
        return;
      }

      // Close modal on backdrop click or close button
      if (e.target.id === 'docs-modal-backdrop' || e.target.closest('#docs-modal-close')) {
        closeDocsModal();
        return;
      }

      // Close open popover when clicking outside it & its trigger
      if (openPopover) {
        const insidePop = openPopover.contains(e.target);
        const insideTrig = openTrigger && openTrigger.contains(e.target);
        if (!insidePop && !insideTrig) {
          closePopovers();
        }
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closePopovers();
        closeDocsModal();
      }
    });

    // Tooltips (pointer + focus)
    function showTip(target) {
      const text = target.getAttribute('data-tooltip');
      if (!text) return;
      activeTooltipTarget = target;
      tooltip.textContent = text;
      tooltip.hidden = false;
      const r = target.getBoundingClientRect();
      const tr = tooltip.getBoundingClientRect();
      let left = r.left + r.width / 2 - tr.width / 2;
      left = Math.max(10, Math.min(left, window.innerWidth - tr.width - 10));
      let top = r.top - tr.height - 9;
      if (top < 10) top = r.bottom + 9;
      tooltip.style.left = `${Math.round(left)}px`;
      tooltip.style.top = `${Math.round(top)}px`;
    }

    function hideTip() {
      activeTooltipTarget = null;
      tooltip.hidden = true;
    }

    document.addEventListener('pointerover', (e) => {
      const t = e.target.closest('[data-tooltip]');
      if (t) showTip(t);
    });
    document.addEventListener('pointerout', (e) => {
      if (activeTooltipTarget && !e.target.closest('[data-tooltip]')) return;
      const t = e.target.closest('[data-tooltip]');
      if (t && t === activeTooltipTarget) hideTip();
    });
    document.addEventListener('focusin', (e) => {
      const t = e.target.closest('[data-tooltip]');
      if (t) showTip(t);
    });
    document.addEventListener('focusout', (e) => {
      if (e.target.closest('[data-tooltip]')) hideTip();
    });
    window.addEventListener('scroll', () => {
      hideTip();
      if (openPopover && openTrigger && !isMobileSheet()) {
        const align = openPopover.id === 'switch-tool-menu' || openPopover.id === 'tz-popover' ? 'right' : 'left';
        positionPopover(openPopover, openTrigger, align);
      }
    }, true);
    window.addEventListener('resize', () => {
      closePopovers();
    });
  }

  // ---- Interactive 3D Hover Specular Tilt for Hub Cards ----
  function attachCardTilt(container) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    container.querySelectorAll('[data-tilt-card]').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        card.style.setProperty('--mx', `${x}px`);
        card.style.setProperty('--my', `${y}px`);
        const px = (x / rect.width) - 0.5;
        const py = (y / rect.height) - 0.5;
        card.style.transform = `perspective(900px) rotateX(${(-py * 3.2).toFixed(2)}deg) rotateY(${(px * 3.6).toFixed(2)}deg) translateY(-1px)`;
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });
  }

  // ---- Ambient 3D Space Dust Particle Canvas (GPU-light, 60fps smooth) ----
  function initStarfield() {
    const canvas = document.getElementById('bg-particles');
    if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let particles = [];
    let rafId = null;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(68, Math.max(28, Math.floor((w * h) / 28000)));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        z: 0.35 + Math.random() * 0.9,
        r: 0.7 + Math.random() * 1.45,
        vy: -(0.04 + Math.random() * 0.14),
        vx: (Math.random() - 0.5) * 0.08,
        alpha: 0.14 + Math.random() * 0.34,
        twinklePhase: Math.random() * Math.PI * 2,
      }));
    }

    function tick(t) {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx * p.z;
        p.y += p.vy * p.z;
        if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;

        const tw = 0.65 + 0.35 * Math.sin(t * 0.0012 + p.twinklePhase);
        ctx.fillStyle = `rgba(186, 210, 255, ${(p.alpha * tw).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * p.z, 0, Math.PI * 2);
        ctx.fill();
      }
      rafId = requestAnimationFrame(tick);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!document.hidden && !rafId) {
        rafId = requestAnimationFrame(tick);
      }
    });

    window.addEventListener('resize', resize);
    resize();
    rafId = requestAnimationFrame(tick);
  }

  window.TT.ui = {
    escapeHtml,
    showToast,
    CHEVRON_SVG,
    RESET_SVG,
    INFO_SVG,
    ARROW_RIGHT_SVG,
    infoTipHtml,
    renderToolHeader,
    renderAccordion,
    bindAccordions,
    positionPopover,
    closePopovers,
    openInstrumentPicker,
    openCurrencyPicker,
    openTimezonePicker,
    openDocsModal,
    closeDocsModal,
    initGlobalInteractions,
    attachCardTilt,
    initStarfield,
  };
})();
