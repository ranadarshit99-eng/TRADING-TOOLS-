/* ============================================================================
   js/calculators/pip-value.js — Tool 2: Pip Value Calculator
   ============================================================================ */
(function () {
  window.TT = window.TT || {};
  window.TT.calculators = window.TT.calculators || {};

  const { math, fx, ui, getInstrument, renderInstrumentIcon } = window.TT;

  const DEFAULT_STATE = {
    symbol: 'EURUSD',
    accountCurrency: 'USD',
    lots: '1.00',
    convPrice: '',
    goldSmallPip: false,
  };

  let state = { ...DEFAULT_STATE };

  function getActiveTool() {
    return window.TT.TOOLS.find((t) => t.id === 'pip-value');
  }

  function compute() {
    const inst = getInstrument(state.symbol);
    const lots = math.parseInputNum(state.lots);
    if (!Number.isFinite(lots) || lots <= 0) {
      return { valid: false, reason: 'Enter a positive lot size to calculate pip value.' };
    }

    const pipSize = inst.symbol === 'XAUUSD' && state.goldSmallPip ? inst.altPipSize : inst.pipSize;
    const convSpec = fx.resolveConversion(inst.quote, state.accountCurrency, inst, false);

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

    const quotePerLot = Number(math.exactMul(String(inst.unitsPerLot), String(pipSize)));
    const perStandardLot = fx.applyConversion(quotePerLot, convSpec, rate);
    const pipValue = perStandardLot * lots;
    const tenPipValue = pipValue * 10;
    const positionUnits = lots * inst.unitsPerLot;
    const rateFactor = fx.conversionFactor(convSpec, rate);

    const steps = [
      {
        label: 'Contract size',
        math: `${math.formatNumber(lots, 2, 2)} lot × ${math.formatNumber(inst.unitsPerLot, 0)} ${inst.unitLabel} = ${math.formatNumber(positionUnits, inst.assetClass === 'crypto' ? 4 : 0)} ${inst.unitLabel}`,
      },
      {
        label: 'Pip value in quote currency',
        math: `${math.formatNumber(lots, 2, 2)} × ${math.formatNumber(inst.unitsPerLot, 0)} × ${pipSize} = ${math.formatNumber(lots * quotePerLot, 4)} ${inst.quote}`,
      },
      {
        label: 'Conversion rate',
        math: convSpec.mode === 'identity'
          ? `1 (${inst.quote} matches account currency ${state.accountCurrency})`
          : `${convSpec.op === 'div' ? '1 ÷ ' : ''}${math.formatClean(rate, convSpec.decimals)} (${convSpec.slash}) = ${math.formatClean(rateFactor, 6)}${isExampleRate ? ' (example rate)' : ''}`,
      },
      {
        label: 'Value of one pip',
        math: `${math.formatMoney(pipValue, state.accountCurrency)} per pip`,
      },
      {
        label: '10-pip move',
        math: `10 × ${math.formatMoney(pipValue, state.accountCurrency)} = ${math.formatMoney(tenPipValue, state.accountCurrency)}`,
      },
    ];

    return {
      valid: true,
      inst,
      lots,
      pipSize,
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
      accBody.innerHTML = `<div class="formula-steps"><div class="formula-line"><span class="formula-line-label">Enter a valid lot size above.</span></div></div>`;
      return;
    }

    const lotLabel = res.lots === 1 ? '1.00 lot' : `${math.formatNumber(res.lots, 2, 2)} lots`;
    const posLabel = `${math.formatNumber(res.positionUnits, res.inst.assetClass === 'crypto' ? 4 : 0)} ${res.inst.unitLabel}`;

    container.innerHTML = `
      <div class="result-hero">
        <div class="result-label-row">
          <span>Value of one pip</span>
          ${res.isExampleRate ? `<span class="pill-tag pill-amber">Example rate</span>` : ''}
        </div>
        <div class="result-big">${math.formatMoney(res.pipValue, state.accountCurrency)}<span class="result-unit">per pip</span></div>
        <p class="result-caption">${ui.escapeHtml(lotLabel)} of ${ui.escapeHtml(res.inst.symbol)} in a ${ui.escapeHtml(state.accountCurrency)} account</p>
        ${res.isExampleRate ? `<div class="notice-bar notice-amber">Using example rate ${ui.escapeHtml(res.convSpec.slash)} = ${math.formatClean(res.rate, res.convSpec.decimals)}. Type the live price from your chart for an exact figure.</div>` : ''}
      </div>
      <div class="result-metrics">
        <div class="metric-row">
          <span class="metric-key">10-pip move ${ui.infoTipHtml('Ten times the single pip value.')}</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatMoney(res.tenPipValue, state.accountCurrency)}</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Per standard lot ${ui.infoTipHtml('Value of one pip for 1.00 standard lot.')}</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatMoney(res.perStandardLot, state.accountCurrency)}</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Position size ${ui.infoTipHtml('Lots multiplied by contract units per lot.')}</span>
          <span class="metric-val-group"><span class="metric-val">${ui.escapeHtml(posLabel)}</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Pip size ${ui.infoTipHtml('0.0001 for most FX pairs, 0.01 for JPY pairs and silver, 0.10 for gold.')}</span>
          <span class="metric-val-group"><span class="metric-val">${res.pipSize}</span></span>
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
    const convSpec = fx.resolveConversion(inst.quote, state.accountCurrency, inst, false);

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
            ${ui.infoTipHtml(`${inst.name}. Contract size: ${math.formatNumber(inst.unitsPerLot, 0)} ${inst.unitLabel} per lot.`)}

            <button type="button" class="picker-trigger" id="pv-cur-btn" aria-haspopup="listbox" aria-expanded="false">
              <span class="picker-muted-label">Account</span>
              <span>${ui.escapeHtml(state.accountCurrency)}</span>
              ${ui.CHEVRON_SVG}
            </button>
            ${ui.infoTipHtml('Currency of your trading account. Cross-currency results convert via the lookup pair you type.')}
          </div>
          <div class="calc-topbar-right">
            <button type="button" class="ghost-btn" id="pv-reset-btn">${ui.RESET_SVG}<span>Reset</span></button>
          </div>
        </div>

        <div class="calc-body">
          <div class="${convSpec.mode === 'external' ? 'input-grid-2' : 'input-grid-single'}">
            <div class="field">
              <label class="field-label" for="pv-lots">Lot size ${ui.infoTipHtml('Standard lot is 1.00 (100,000 units FX, 100 oz gold, 5,000 oz silver).')}</label>
              <div class="field-box">
                <input id="pv-lots" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.lots)}" placeholder="1.00" />
                <span class="field-suffix">lots</span>
              </div>
              <div class="chip-row">
                ${['0.01', '0.10', '0.50', '1.00'].map((v) => `
                  <button type="button" class="quick-chip${state.lots === v ? ' is-active' : ''}" data-lot-chip="${v}">${v}</button>
                `).join('')}
              </div>
            </div>

            ${convSpec.mode === 'external' ? `
              <div class="field">
                <label class="field-label" for="pv-conv">Conversion price (${ui.escapeHtml(convSpec.slash)}) ${ui.infoTipHtml(`Look up ${convSpec.slash} on your chart. Tool ${convSpec.op === 'div' ? 'divides by' : 'multiplies by'} this price to convert ${inst.quote} into ${state.accountCurrency}.`)}</label>
                <div class="field-box">
                  <input id="pv-conv" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.convPrice)}" placeholder="${convSpec.estimateRate} (example)" />
                </div>
                <span class="field-hint">${ui.escapeHtml(inst.quote)} → ${ui.escapeHtml(state.accountCurrency)}: ${convSpec.op === 'div' ? 'divides by' : 'multiplies by'} <strong>${ui.escapeHtml(convSpec.slash)}</strong></span>
              </div>
            ` : ''}
          </div>

          ${inst.symbol === 'XAUUSD' ? `
            <div class="extra-row">
              <label class="toggle-inline">
                <span class="switch-track${state.goldSmallPip ? ' is-on' : ''}" role="switch" aria-checked="${state.goldSmallPip ? 'true' : 'false'}" tabindex="0" id="pv-gold-switch"><span class="switch-thumb"></span></span>
                <span>Use 0.01 broker gold pip convention (a tenth of the standard 0.10 pip value)</span>
              </label>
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

    const goldSwitch = mount.querySelector('#pv-gold-switch');
    if (goldSwitch) {
      const toggleGold = () => {
        state.goldSmallPip = !state.goldSmallPip;
        render(mount);
      };
      goldSwitch.addEventListener('click', toggleGold);
      goldSwitch.addEventListener('keydown', (e) => {
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggleGold(); }
      });
    }

    refresh();
  }

  window.TT.calculators['pip-value'] = { render };
})();
