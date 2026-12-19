/* ============================================================================
   js/calculators/pip-value.js — Tool 2: Pip Value Calculator
   Unified pip/contract engine, smart micro-lot decimals, 3-way Gold convention,
   custom Index point value, and Crypto coin tick value support.
   ============================================================================ */
(function () {
  window.TT = window.TT || {};
  window.TT.calculators = window.TT.calculators || {};

  const { math, fx, ui, getInstrument, getPipConfig, renderInstrumentIcon } = window.TT;

  const DEFAULT_STATE = {
    symbol: 'EURUSD',
    accountCurrency: 'USD',
    lots: '1.00',
    convPrice: '',
    pipSizeOverride: '',
    customPointValEnabled: false,
    customPointVal: '1',
  };

  let state = { ...DEFAULT_STATE };

  function getActiveTool() {
    return window.TT.TOOLS.find((t) => t.id === 'pip-value');
  }

  function getEffectiveConfig(inst) {
    return getPipConfig(inst, {
      pipSizeOverride: state.pipSizeOverride ? Number(state.pipSizeOverride) : undefined,
      pointValueOverride: inst.assetClass === 'index' && state.customPointValEnabled ? Number(math.parseInputNum(state.customPointVal)) : undefined,
    });
  }

  function compute() {
    const inst = getInstrument(state.symbol);
    const cfg = getEffectiveConfig(inst);
    const lots = math.parseInputNum(state.lots);
    if (!Number.isFinite(lots) || lots <= 0) {
      return { valid: false, reason: `Enter a positive ${cfg.sizeSingular} size to calculate ${cfg.pipSingular} value.` };
    }
    if (cfg.isIndex && state.customPointValEnabled && (!Number.isFinite(cfg.unitsPerLot) || cfg.unitsPerLot <= 0)) {
      return { valid: false, reason: 'Enter a positive broker point value per lot.' };
    }

    const quotePerLot = Number(math.exactMul(String(cfg.unitsPerLot), String(cfg.pipSize)));
    const convSpec = fx.resolveConversion(cfg.isIndex ? 'USD' : inst.quote, state.accountCurrency, inst, false);

    let rate = 1;
    let isExampleRate = false;
    if (convSpec.mode === 'external') {
      const typed = math.parseInputNum(state.convPrice);
      if (Number.isFinite(typed) && typed > 0) {
        rate = typed;
        isExampleRate = false;
      } else {
        rate = convSpec.estimateRate;
        isExampleRate = true;
      }
    }

    const perStandardLot = fx.applyConversion(quotePerLot, convSpec, rate);
    const pipValue = perStandardLot * lots;
    const tenPipValue = pipValue * 10;
    const positionUnits = lots * cfg.unitsPerLot;
    const rateFactor = fx.conversionFactor(convSpec, rate);
    const quoteCurLabel = cfg.isIndex ? 'USD' : inst.quote;

    const steps = [
      {
        label: cfg.isCrypto ? 'Coins' : (cfg.isIndex ? 'Point exposure' : 'Contract size'),
        math: cfg.isIndex
          ? `${math.formatNumber(lots, 2, 2)} lot × $${math.formatClean(cfg.unitsPerLot, 4)} / pt`
          : `${math.formatNumber(lots, 4, 2)} ${cfg.isCrypto ? inst.base : (lots === 1 ? 'lot' : 'lots')} × ${math.formatNumber(cfg.unitsPerLot, 0)} ${inst.unitLabel} = ${math.formatNumber(positionUnits, cfg.isCrypto ? 6 : 0)} ${inst.unitLabel}`,
      },
      {
        label: `1 ${cfg.pipSingular} in quote currency`,
        math: `${math.formatNumber(lots, cfg.isCrypto ? 6 : 2, 2)} × ${math.formatNumber(cfg.unitsPerLot, 4)} × ${cfg.pipSize} = ${math.formatClean(lots * quotePerLot, 6)} ${quoteCurLabel}`,
      },
      {
        label: 'Conversion rate',
        math: convSpec.mode === 'identity'
          ? `1 (${quoteCurLabel} matches account currency ${state.accountCurrency})`
          : `${convSpec.op === 'div' ? '1 ÷ ' : ''}${math.formatClean(rate, convSpec.decimals)} (${convSpec.slash}) = ${math.formatClean(rateFactor, 6)}${isExampleRate ? ' (example rate)' : ''}`,
      },
      {
        label: `Value of 1 ${cfg.pipSingular}`,
        math: `${math.formatMoney(pipValue, state.accountCurrency, { smartDecimals: true })} per ${cfg.pipSingular}`,
      },
      {
        label: `10-${cfg.pipSingular} move`,
        math: `10 × ${math.formatMoney(pipValue, state.accountCurrency, { smartDecimals: true })} = ${math.formatMoney(tenPipValue, state.accountCurrency, { smartDecimals: true })}`,
      },
    ];

    return {
      valid: true,
      inst,
      cfg,
      lots,
      perStandardLot,
      pipValue,
      tenPipValue,
      positionUnits,
      convSpec,
      rate,
      isExampleRate,
      steps,
    };
  }

  function renderResult(container, accBody) {
    const res = compute();
    if (!res.valid) {
      container.innerHTML = `
        <div class="result-hero" style="grid-column:1 / -1;border-right:0;">
          <div class="result-label-row">Value of one pip</div>
          <div class="result-caption">${ui.escapeHtml(res.reason)}</div>
        </div>
      `;
      accBody.innerHTML = `<div class="formula-steps"><div class="formula-line"><span class="formula-line-label">${ui.escapeHtml(res.reason)}</span></div></div>`;
      return;
    }

    const { cfg } = res;
    const lotLabel = cfg.isCrypto
      ? `${math.formatClean(res.lots, 6)} ${res.inst.base}`
      : (res.lots === 1 ? '1.00 lot' : `${math.formatNumber(res.lots, 2, 2)} lots`);
    const posLabel = cfg.isIndex
      ? `${math.formatMoney(res.perStandardLot * res.lots, state.accountCurrency, { smartDecimals: true })} / point`
      : `${math.formatNumber(res.positionUnits, cfg.isCrypto ? 6 : 0)} ${res.inst.unitLabel}`;

    container.innerHTML = `
      <div class="result-hero">
        <div class="result-label-row">
          <span>Value of one ${ui.escapeHtml(cfg.pipSingular)}</span>
          ${res.isExampleRate ? `<span class="pill-tag pill-amber">Example rate</span>` : ''}
        </div>
        <div class="result-big">${math.formatMoney(res.pipValue, state.accountCurrency, { smartDecimals: true })}<span class="result-unit">per ${ui.escapeHtml(cfg.pipSingular)}</span></div>
        <p class="result-caption">${ui.escapeHtml(lotLabel)} of ${ui.escapeHtml(res.inst.symbol)} in a ${ui.escapeHtml(state.accountCurrency)} account</p>
        ${res.isExampleRate ? `<div class="notice-bar notice-amber">Using example rate ${ui.escapeHtml(res.convSpec.slash)} = ${math.formatClean(res.rate, res.convSpec.decimals)}. Type the live price from your chart for an exact figure.</div>` : ''}
      </div>
      <div class="result-metrics">
        <div class="metric-row">
          <span class="metric-key">10-${ui.escapeHtml(cfg.pipSingular)} move ${ui.infoTipHtml(`Ten times the single ${cfg.pipSingular} value.`)}</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatMoney(res.tenPipValue, state.accountCurrency, { smartDecimals: true })}</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">${cfg.isCrypto ? 'Per 1.00 coin' : 'Per standard lot'} ${ui.infoTipHtml(cfg.isCrypto ? `Value of 1 tick (${cfg.pipSize}) for 1 ${res.inst.base}.` : `Value of one ${cfg.pipSingular} for 1.00 standard lot.`)}</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatMoney(res.perStandardLot, state.accountCurrency, { smartDecimals: true })}</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">${cfg.isIndex ? 'Point exposure' : 'Position size'}</span>
          <span class="metric-val-group"><span class="metric-val">${ui.escapeHtml(posLabel)}</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">${cfg.isIndex ? 'Point size' : (cfg.isCrypto ? 'Tick size' : 'Pip size')} ${ui.infoTipHtml('0.0001 for most FX pairs, 0.01 for JPY pairs and silver, 0.10 for gold, 1.0 for indices.')}</span>
          <span class="metric-val-group"><span class="metric-val">${cfg.pipSize}</span></span>
        </div>
      </div>
    `;

    accBody.innerHTML = `
      <div class="formula-steps">
        ${res.steps.map((s) => `
          <div class="formula-line">
            <span class="formula-line-label">${ui.escapeHtml(s.label)}</span>
            <span class="formula-line-math">${ui.escapeHtml(s.math)}</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  function render(mount) {
    const tool = getActiveTool();
    const inst = getInstrument(state.symbol);
    const cfg = getEffectiveConfig(inst);
    const convSpec = fx.resolveConversion(cfg.isIndex ? 'USD' : inst.quote, state.accountCurrency, inst, false);

    mount.innerHTML = `
      ${ui.renderToolHeader(tool)}
      <section class="calc-card surface-3d">
        <div class="calc-topbar">
          <div class="calc-topbar-left">
            <button type="button" class="picker-trigger" id="pv-inst-btn" aria-haspopup="dialog" aria-expanded="false">
              ${renderInstrumentIcon(inst.symbol, 22)}
              <span>${ui.escapeHtml(inst.symbol)}</span>
              ${ui.CHEVRON_SVG}
            </button>
            ${ui.infoTipHtml(`${inst.name}. Contract: ${math.formatNumber(cfg.unitsPerLot, 0)} ${inst.unitLabel} per ${cfg.sizeSingular}. Pip/tick: ${cfg.pipSize}.`)}

            <button type="button" class="picker-trigger" id="pv-cur-btn" aria-haspopup="listbox" aria-expanded="false">
              <span class="picker-muted-label">Account</span>
              <span>${ui.escapeHtml(state.accountCurrency)}</span>
              ${ui.CHEVRON_SVG}
            </button>
          </div>
          <div class="calc-topbar-right">
            <button type="button" class="ghost-btn" id="pv-reset-btn">${ui.RESET_SVG}<span>Reset</span></button>
          </div>
        </div>

        <div class="calc-body">
          <div class="${convSpec.mode === 'external' ? 'input-grid-2' : 'input-grid-single'}">
            <div class="field">
              <label class="field-label" for="pv-lots">${cfg.isCrypto ? 'Coins' : 'Lot size'} ${ui.infoTipHtml(cfg.isCrypto ? `Quantity of ${inst.base}.` : `Standard lot is 1.00 (${math.formatNumber(cfg.unitsPerLot, 0)} ${inst.unitLabel}).`)}</label>
              <div class="field-box">
                <input id="pv-lots" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.lots)}" placeholder="1.00" />
                <span class="field-suffix">${cfg.isCrypto ? ui.escapeHtml(inst.base) : 'lots'}</span>
              </div>
              <div class="chip-row">
                ${['0.01', '0.10', '0.50', '1.00'].map((v) => `
                  <button type="button" class="quick-chip${state.lots === v ? ' is-active' : ''}" data-lot-chip="${v}">${v}</button>
                `).join('')}
              </div>
            </div>

            ${convSpec.mode === 'external' ? `
              <div class="field">
                <label class="field-label" for="pv-conv">Conversion price (${ui.escapeHtml(convSpec.slash)}) ${ui.infoTipHtml(`Look up ${convSpec.slash}. Tool ${convSpec.op === 'div' ? 'divides by' : 'multiplies by'} this price to convert ${cfg.isIndex ? 'USD' : inst.quote} → ${state.accountCurrency}.`)}</label>
                <div class="field-box">
                  <input id="pv-conv" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.convPrice)}" placeholder="${convSpec.estimateRate} (example)" />
                </div>
                <span class="field-hint">${cfg.isIndex ? 'USD' : ui.escapeHtml(inst.quote)} → ${ui.escapeHtml(state.accountCurrency)}: ${convSpec.op === 'div' ? 'divides by' : 'multiplies by'} <strong>${ui.escapeHtml(convSpec.slash)}</strong></span>
              </div>
            ` : ''}
          </div>

          ${inst.pipOptions ? `
            <div class="extra-row">
              <div class="field">
                <span class="field-label">Broker pip convention (${ui.escapeHtml(inst.symbol)})</span>
                <div class="chip-row">
                  ${inst.pipOptions.map((opt) => {
                    const active = String(cfg.pipSize) === String(Number(opt.value));
                    return `<button type="button" class="quick-chip${active ? ' is-active' : ''}" data-pv-pipopt="${ui.escapeHtml(opt.value)}">${ui.escapeHtml(opt.label)} <span style="opacity:.75;font-weight:500;">(${ui.escapeHtml(opt.sub)})</span></button>`;
                  }).join('')}
                </div>
              </div>
            </div>
          ` : ''}

          ${cfg.isIndex ? `
            <div class="extra-row">
              <label class="toggle-inline">
                <span class="switch-track${state.customPointValEnabled ? ' is-on' : ''}" role="switch" aria-checked="${state.customPointValEnabled ? 'true' : 'false'}" tabindex="0" id="pv-pv-switch"><span class="switch-thumb"></span></span>
                <span>Use custom broker point value (default $1 per point per lot)</span>
              </label>
              ${state.customPointValEnabled ? `
                <div class="input-grid-single" style="margin-top:12px;">
                  <div class="field">
                    <label class="field-label" for="pv-pv-val">Broker point value per lot (USD)</label>
                    <div class="field-box">
                      <span class="field-prefix">$</span>
                      <input id="pv-pv-val" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.customPointVal)}" />
                      <span class="field-suffix">/ point</span>
                    </div>
                  </div>
                </div>
              ` : ''}
            </div>
          ` : ''}
        </div>

        <div class="result-split" id="pv-result"></div>
        ${ui.renderAccordion('pv-calc', 'How this is calculated', '')}
      </section>
    `;

    const resultEl = mount.querySelector('#pv-result');
    const accBody = mount.querySelector('[data-accordion-body="pv-calc"]');
    const refresh = () => renderResult(resultEl, accBody);

    ui.bindAccordions(mount);

    mount.querySelector('#pv-inst-btn').addEventListener('click', (e) => {
      ui.openInstrumentPicker(e.currentTarget, state.symbol, (sym) => {
        state.symbol = sym;
        state.convPrice = '';
        state.pipSizeOverride = '';
        render(mount);
      });
    });

    mount.querySelector('#pv-cur-btn').addEventListener('click', (e) => {
      ui.openCurrencyPicker(e.currentTarget, state.accountCurrency, (code) => {
        state.accountCurrency = code;
        state.convPrice = '';
        if (window.TT.savePref) window.TT.savePref('accountCurrency', code);
        render(mount);
      });
    });

    mount.querySelectorAll('[data-pv-pipopt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.pipSizeOverride = btn.getAttribute('data-pv-pipopt');
        render(mount);
      });
    });

    mount.querySelector('#pv-reset-btn').addEventListener('click', () => {
      state = { ...DEFAULT_STATE };
      render(mount);
      ui.showToast('Pip Value Calculator reset');
    });

    const lotsInput = mount.querySelector('#pv-lots');
    lotsInput.addEventListener('input', (e) => {
      state.lots = e.target.value;
      mount.querySelectorAll('[data-lot-chip]').forEach((c) => {
        c.classList.toggle('is-active', c.getAttribute('data-lot-chip') === state.lots.trim());
      });
      refresh();
    });
    mount.querySelectorAll('[data-lot-chip]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const v = chip.getAttribute('data-lot-chip');
        state.lots = v;
        lotsInput.value = v;
        mount.querySelectorAll('[data-lot-chip]').forEach((c) => c.classList.toggle('is-active', c === chip));
        refresh();
      });
    });

    const convEl = mount.querySelector('#pv-conv');
    if (convEl) convEl.addEventListener('input', (e) => { state.convPrice = e.target.value; refresh(); });

    const pvSwitch = mount.querySelector('#pv-pv-switch');
    if (pvSwitch) {
      const togglePv = () => { state.customPointValEnabled = !state.customPointValEnabled; render(mount); };
      pvSwitch.addEventListener('click', togglePv);
      pvSwitch.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); togglePv(); } });
    }
    const pvVal = mount.querySelector('#pv-pv-val');
    if (pvVal) pvVal.addEventListener('input', (e) => { state.customPointVal = e.target.value; refresh(); });

    refresh();
  }

  window.TT.calculators['pip-value'] = { render };
})();
