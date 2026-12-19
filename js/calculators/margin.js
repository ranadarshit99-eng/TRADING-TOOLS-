/* ============================================================================
   js/calculators/margin.js — Tool 4: Margin Calculator
   ============================================================================ */
(function () {
  window.TT = window.TT || {};
  window.TT.calculators = window.TT.calculators || {};

  const { math, fx, ui, getInstrument, renderInstrumentIcon } = window.TT;

  const DEFAULT_STATE = {
    symbol: 'EURUSD',
    accountCurrency: 'USD',
    lots: '1.00',
    leverage: '30',
    price: '1.08500',
    convPrice: '',
    isExamplePrice: true,
  };

  let state = { ...DEFAULT_STATE };

  function getActiveTool() {
    return window.TT.TOOLS.find((t) => t.id === 'margin');
  }

  function compute() {
    const inst = getInstrument(state.symbol);
    const lots = math.parseInputNum(state.lots);
    const leverage = math.parseInputNum(state.leverage);
    const price = math.parseInputNum(state.price);

    if (!Number.isFinite(lots) || lots <= 0) {
      return { valid: false, reason: 'Enter a positive lot size.' };
    }
    if (!Number.isFinite(leverage) || leverage < 1 || leverage > 3000) {
      return { valid: false, reason: 'Leverage must be between 1 and 3,000 (the x in 1 : x).' };
    }
    if (!Number.isFinite(price) || price <= 0) {
      return { valid: false, reason: 'Enter a positive instrument price.' };
    }

    const convSpec = fx.resolveConversion(inst.quote, state.accountCurrency, inst, true);
    let rate = 1;
    let isExampleConv = false;
    let convDesc = `1 (${inst.quote} matches ${state.accountCurrency})`;

    if (convSpec.mode === 'instrument') {
      rate = price;
      convDesc = `1 ÷ ${state.price} (instrument price converts ${inst.quote} → ${state.accountCurrency})`;
    } else if (convSpec.mode === 'external') {
      const typed = math.parseInputNum(state.convPrice);
      if (Number.isFinite(typed) && typed > 0) {
        rate = typed;
        isExampleConv = false;
      } else {
        rate = convSpec.estimateRate;
        isExampleConv = true;
      }
      convDesc = `${convSpec.op === 'div' ? '1 ÷ ' : ''}${math.formatClean(rate, convSpec.decimals)} (${convSpec.slash})${isExampleConv ? ' (example rate)' : ''}`;
    }

    const positionUnits = lots * inst.unitsPerLot;
    const positionValueQuote = positionUnits * price;
    const positionValueAccount = fx.applyConversion(positionValueQuote, convSpec, rate);
    const marginRequired = positionValueAccount / leverage;
    const marginRatePct = (1 / leverage) * 100;
    const convFactor = fx.conversionFactor(convSpec, rate);

    const steps = [
      {
        label: 'Position value (quote currency)',
        math: `${math.formatNumber(lots, 2, 2)} × ${math.formatNumber(inst.unitsPerLot, 0)} × ${state.price} = ${math.formatNumber(positionValueQuote, 2, 2)} ${inst.quote}`,
      },
      {
        label: 'Conversion rate',
        math: convDesc,
      },
      {
        label: `Position value (${state.accountCurrency})`,
        math: math.formatMoney(positionValueAccount, state.accountCurrency),
      },
      {
        label: 'Margin rate',
        math: `1 ÷ ${math.formatClean(leverage, 2)} × 100 = ${math.formatNumber(marginRatePct, 2, 2)}%`,
      },
      {
        label: 'Required margin',
        math: `${math.formatMoney(positionValueAccount, state.accountCurrency)} ÷ ${math.formatClean(leverage, 2)} = ${math.formatMoney(marginRequired, state.accountCurrency)}`,
      },
    ];

    return {
      valid: true,
      inst,
      lots,
      leverage,
      price,
      positionUnits,
      positionValueAccount,
      marginRequired,
      marginRatePct,
      convSpec,
      convFactor,
      rate,
      isExampleConv,
      steps,
    };
  }

  function renderResult(container, accBody, mount) {
    const res = compute();
    const levBox = mount.querySelector('#mg-lev-box');
    if (levBox) levBox.classList.remove('is-invalid');

    if (!res.valid) {
      if (res.reason.includes('Leverage') && levBox) levBox.classList.add('is-invalid');
      container.innerHTML = `
        <div class="result-hero" style="grid-column:1 / -1;border-right:0;">
          <div class="result-label-row">Required margin <span class="pill-tag pill-red">Check input</span></div>
          <div class="notice-bar notice-red" style="margin-top:12px;">${ui.escapeHtml(res.reason)}</div>
        </div>
      `;
      accBody.innerHTML = `<div class="formula-steps"><div class="formula-line"><span class="formula-line-label">${ui.escapeHtml(res.reason)}</span></div></div>`;
      return;
    }

    const badges = [];
    if (state.isExamplePrice) badges.push(`<span class="pill-tag pill-amber">Example price</span>`);
    if (res.isExampleConv) badges.push(`<span class="pill-tag pill-amber">Example rate</span>`);

    const lotLabel = res.lots === 1 ? '1.00 lot' : `${math.formatNumber(res.lots, 2, 2)} lots`;

    container.innerHTML = `
      <div class="result-hero">
        <div class="result-label-row">
          <span>Required margin</span>
          ${badges.join('')}
        </div>
        <div class="result-big">${math.formatMoney(res.marginRequired, state.accountCurrency)}</div>
        <p class="result-caption">${ui.escapeHtml(lotLabel)} of ${ui.escapeHtml(res.inst.symbol)} at 1 : ${math.formatClean(res.leverage, 0)} leverage (${math.formatNumber(res.marginRatePct, 2, 2)}% collateral)</p>
        ${res.isExampleConv ? `<div class="notice-bar notice-amber">Using example rate ${ui.escapeHtml(res.convSpec.slash)} = ${math.formatClean(res.rate, res.convSpec.decimals)}. Enter the live price above for an exact figure.</div>` : ''}
      </div>

      <div class="result-metrics">
        <div class="metric-row">
          <span class="metric-key">Position value ${ui.infoTipHtml('Full notional value of the trade in your account currency.')}</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatMoney(res.positionValueAccount, state.accountCurrency)}</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Margin rate ${ui.infoTipHtml('Share of the position value set aside as collateral (1 ÷ leverage).')}</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatNumber(res.marginRatePct, 2, 2)}%</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Leverage</span>
          <span class="metric-val-group"><span class="metric-val">1 : ${math.formatClean(res.leverage, 0)}</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Contract units</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatNumber(res.positionUnits, res.inst.assetClass === 'crypto' ? 4 : 0)} ${ui.escapeHtml(res.inst.unitLabel)}</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Conversion factor</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatClean(res.convFactor, 6)}</span><span class="metric-sub">${res.convSpec.mode === 'instrument' ? 'via price' : res.convSpec.mode === 'external' ? ui.escapeHtml(res.convSpec.slash) : '1:1'}</span></span>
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
    const convSpec = fx.resolveConversion(inst.quote, state.accountCurrency, inst, true);

    mount.innerHTML = `
      ${ui.renderToolHeader(tool)}
      <section class="calc-card surface-3d">
        <div class="calc-topbar">
          <div class="calc-topbar-left">
            <button type="button" class="picker-trigger" id="mg-inst-btn" aria-haspopup="dialog" aria-expanded="false">
              ${renderInstrumentIcon(inst.symbol, 22)}
              <span>${ui.escapeHtml(inst.symbol)}</span>
              ${ui.CHEVRON_SVG}
            </button>
            ${ui.infoTipHtml(`${inst.name}. Units per lot: ${math.formatNumber(inst.unitsPerLot, 0)} ${inst.unitLabel}.`)}

            <button type="button" class="picker-trigger" id="mg-cur-btn" aria-haspopup="listbox" aria-expanded="false">
              <span class="picker-muted-label">Account</span>
              <span>${ui.escapeHtml(state.accountCurrency)}</span>
              ${ui.CHEVRON_SVG}
            </button>
          </div>

          <div class="calc-topbar-right">
            <button type="button" class="ghost-btn" id="mg-example-btn">Use ${ui.escapeHtml(inst.symbol)} example</button>
            <button type="button" class="ghost-btn" id="mg-reset-btn">${ui.RESET_SVG}<span>Reset</span></button>
          </div>
        </div>

        <div class="calc-body">
          <div class="input-grid-3">
            <div class="field">
              <label class="field-label" for="mg-lots">Lot size ${ui.infoTipHtml('Position volume in standard lots.')}</label>
              <div class="field-box">
                <input id="mg-lots" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.lots)}" />
                <span class="field-suffix">lots</span>
              </div>
              <div class="chip-row">
                ${['0.01', '0.10', '0.50', '1.00'].map((v) => `
                  <button type="button" class="quick-chip${state.lots === v ? ' is-active' : ''}" data-mg-lot="${v}">${v}</button>
                `).join('')}
              </div>
            </div>

            <div class="field">
              <label class="field-label" for="mg-price">Current price ${ui.infoTipHtml('Market entry price used to compute notional position value.')}</label>
              <div class="field-box">
                <input id="mg-price" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.price)}" />
              </div>
            </div>

            <div class="field">
              <label class="field-label" for="mg-lev">Leverage ${ui.infoTipHtml('Type the x in 1 : x, between 1 and 3,000.')}</label>
              <div class="field-box" id="mg-lev-box">
                <span class="field-prefix">1 :</span>
                <input id="mg-lev" class="field-input" type="text" inputmode="numeric" value="${ui.escapeHtml(state.leverage)}" />
              </div>
              <div class="chip-row">
                ${['30', '50', '100', '200', '500', '1000'].map((v) => `
                  <button type="button" class="quick-chip${state.leverage === v ? ' is-active' : ''}" data-mg-lev="${v}">1:${v}</button>
                `).join('')}
              </div>
            </div>
          </div>

          ${convSpec.mode === 'external' ? `
            <div class="extra-row">
              <div class="input-grid-single">
                <div class="field">
                  <label class="field-label" for="mg-conv">Conversion price (${ui.escapeHtml(convSpec.slash)})</label>
                  <div class="field-box">
                    <input id="mg-conv" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.convPrice)}" placeholder="${convSpec.estimateRate} (example)" />
                  </div>
                  <span class="field-hint">Converts ${ui.escapeHtml(inst.quote)} position value into ${ui.escapeHtml(state.accountCurrency)} (${convSpec.op === 'div' ? 'divides by' : 'multiplies by'} ${ui.escapeHtml(convSpec.slash)}).</span>
                </div>
              </div>
            </div>
          ` : convSpec.mode === 'instrument' ? `
            <p class="subtle-caption">Account currency (${ui.escapeHtml(state.accountCurrency)}) matches the pair's base currency, so the instrument price automatically converts the notional value.</p>
          ` : ''}

          <p class="subtle-caption" id="mg-example-note"${state.isExamplePrice ? '' : ' hidden'}>Example price shown, not a live quote. Type the current price from your chart.</p>
        </div>

        <div class="result-split" id="mg-result"></div>
        ${ui.renderAccordion('mg-calc', 'How this is calculated', '')}
      </section>
    `;

    const resultEl = mount.querySelector('#mg-result');
    const accBody = mount.querySelector('[data-accordion-body="mg-calc"]');
    const exampleNote = mount.querySelector('#mg-example-note');

    const refresh = () => {
      if (exampleNote) exampleNote.hidden = !state.isExamplePrice;
      renderResult(resultEl, accBody, mount);
    };

    ui.bindAccordions(mount);

    mount.querySelector('#mg-inst-btn').addEventListener('click', (e) => {
      ui.openInstrumentPicker(e.currentTarget, state.symbol, (sym) => {
        const nextInst = getInstrument(sym);
        state.symbol = sym;
        state.price = nextInst.exampleEntry;
        state.convPrice = '';
        state.isExamplePrice = true;
        render(mount);
      });
    });

    mount.querySelector('#mg-cur-btn').addEventListener('click', (e) => {
      ui.openCurrencyPicker(e.currentTarget, state.accountCurrency, (code) => {
        state.accountCurrency = code;
        state.convPrice = '';
        if (window.TT.savePref) window.TT.savePref('accountCurrency', code);
        render(mount);
      });
    });

    mount.querySelector('#mg-example-btn').addEventListener('click', () => {
      state.price = inst.exampleEntry;
      state.isExamplePrice = true;
      render(mount);
    });

    mount.querySelector('#mg-reset-btn').addEventListener('click', () => {
      state = { ...DEFAULT_STATE };
      render(mount);
      ui.showToast('Margin Calculator reset');
    });

    const lotsEl = mount.querySelector('#mg-lots');
    lotsEl.addEventListener('input', (e) => {
      state.lots = e.target.value;
      mount.querySelectorAll('[data-mg-lot]').forEach((c) => c.classList.toggle('is-active', c.getAttribute('data-mg-lot') === state.lots.trim()));
      refresh();
    });
    mount.querySelectorAll('[data-mg-lot]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const v = chip.getAttribute('data-mg-lot');
        state.lots = v;
        lotsEl.value = v;
        mount.querySelectorAll('[data-mg-lot]').forEach((c) => c.classList.toggle('is-active', c === chip));
        refresh();
      });
    });

    mount.querySelector('#mg-price').addEventListener('input', (e) => {
      state.price = e.target.value;
      state.isExamplePrice = false;
      refresh();
    });

    const levEl = mount.querySelector('#mg-lev');
    levEl.addEventListener('input', (e) => {
      state.leverage = e.target.value;
      mount.querySelectorAll('[data-mg-lev]').forEach((c) => c.classList.toggle('is-active', c.getAttribute('data-mg-lev') === state.leverage.trim()));
      refresh();
    });
    mount.querySelectorAll('[data-mg-lev]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const v = chip.getAttribute('data-mg-lev');
        state.leverage = v;
        levEl.value = v;
        mount.querySelectorAll('[data-mg-lev]').forEach((c) => c.classList.toggle('is-active', c === chip));
        refresh();
      });
    });

    const convEl = mount.querySelector('#mg-conv');
    if (convEl) convEl.addEventListener('input', (e) => { state.convPrice = e.target.value; refresh(); });

    refresh();
  }

  window.TT.calculators['margin'] = { render };
})();
