/* ============================================================================
   js/calculators/position-size.js — Tool 1: Position Size Calculator
   ============================================================================ */
(function () {
  window.TT = window.TT || {};
  window.TT.calculators = window.TT.calculators || {};

  const { math, fx, ui, getInstrument, renderInstrumentIcon } = window.TT;

  const DEFAULT_STATE = {
    symbol: 'XAUUSD',
    balance: '10000',
    riskPct: '1',
    stopPips: '20',
    convPrice: '',
    entryPrice: '95000.00',
    stopPrice: '93500.00',
    customPointValEnabled: false,
    customPointVal: '1',
    goldSmallPip: false,
  };

  let state = { ...DEFAULT_STATE };

  function getActiveTool() {
    return window.TT.TOOLS.find((t) => t.id === 'position-size');
  }

  function applyHandoff(payload) {
    if (!payload || !payload.symbol) return;
    const inst = getInstrument(payload.symbol);
    state.symbol = inst.symbol;
    state.convPrice = '';
    if (inst.assetClass === 'crypto') {
      if (payload.entryPrice) state.entryPrice = payload.entryPrice;
      if (payload.stopPrice) state.stopPrice = payload.stopPrice;
    } else if (payload.stopPips) {
      state.stopPips = payload.stopPips;
    }
  }

  function compute() {
    const inst = getInstrument(state.symbol);
    const balance = math.parseInputNum(state.balance);
    const riskPct = math.parseInputNum(state.riskPct);

    if (!Number.isFinite(balance) || balance <= 0 || !Number.isFinite(riskPct) || riskPct <= 0) {
      return { valid: false, reason: 'Enter a positive account balance and risk percentage.' };
    }

    const riskBudgetStr = math.exactMul(math.exactMul(state.balance, state.riskPct), '0.01');
    const riskBudget = Number(riskBudgetStr);

    // ---- Crypto path: Coins = Risk budget ÷ |Entry price − Stop-loss price| ----
    if (inst.assetClass === 'crypto') {
      const entry = math.parseInputNum(state.entryPrice);
      const stop = math.parseInputNum(state.stopPrice);
      if (!Number.isFinite(entry) || entry <= 0 || !Number.isFinite(stop) || stop <= 0) {
        return { valid: false, reason: 'Enter valid entry and stop-loss prices to calculate coin size.' };
      }
      const distStr = math.exactAbsSub(state.entryPrice, state.stopPrice);
      const distNum = Number(distStr);
      if (!Number.isFinite(distNum) || distNum <= 0) {
        return { valid: false, reason: 'Stop-loss price must be different from entry price.' };
      }

      const floored = math.floorRatioToStep(riskBudgetStr, distStr, String(inst.lotStep));
      const actualLoss = Number(math.exactMul(String(floored.value), distStr));
      const notional = Number(math.exactMul(String(floored.value), state.entryPrice));
      const tooSmall = floored.steps === 0n;

      return {
        valid: true,
        isCrypto: true,
        inst,
        riskBudget,
        distanceStr: distStr,
        distanceNum: distNum,
        sizeValue: floored.value,
        sizeText: floored.text,
        sizeUnit: inst.base,
        step: inst.lotStep,
        actualLoss,
        notional,
        tooSmall,
        isEstimate: false,
        steps: [
          { label: 'Risk budget', math: `${math.formatMoney(balance, 'USD')} × ${math.formatClean(riskPct, 4)}% ÷ 100 = ${math.formatMoney(riskBudget, 'USD')}` },
          { label: 'Price stop distance', math: `|${state.entryPrice} − ${state.stopPrice}| = $${math.trimDecimalString(distStr)}` },
          { label: 'Raw coin size', math: `${math.formatMoney(riskBudget, 'USD')} ÷ $${math.trimDecimalString(distStr)} = ${math.formatNumber(riskBudget / distNum, 6)}` },
          { label: `Rounded down (${inst.lotStep} step)`, math: `${floored.text} ${inst.base}` },
          { label: 'Loss at stop', math: `${floored.text} × $${math.trimDecimalString(distStr)} = ${math.formatMoney(actualLoss, 'USD')}` },
        ],
      };
    }

    // ---- Forex, Metals, Indices path ----
    const stopPips = math.parseInputNum(state.stopPips);
    if (!Number.isFinite(stopPips) || stopPips <= 0) {
      return { valid: false, reason: 'Enter a stop-loss distance to see your position size.' };
    }

    const pipSize = inst.symbol === 'XAUUSD' && state.goldSmallPip ? inst.altPipSize : inst.pipSize;
    let pipValPerLot;
    let isEstimate = false;
    let convSpec = { mode: 'identity' };
    let usedRate = 1;
    let convNote = '';

    if (inst.assetClass === 'index') {
      const customPv = state.customPointValEnabled ? math.parseInputNum(state.customPointVal) : 1;
      if (!Number.isFinite(customPv) || customPv <= 0) {
        return { valid: false, reason: 'Enter a valid broker point value per lot.' };
      }
      pipValPerLot = customPv;
      convNote = state.customPointValEnabled ? 'Custom broker point value' : 'Standard $1 / point / lot';
    } else {
      const quotePipValue = Number(math.exactMul(String(inst.unitsPerLot), String(pipSize)));
      convSpec = fx.resolveConversion(inst.quote, 'USD', inst, false);
      if (convSpec.mode === 'identity') {
        pipValPerLot = quotePipValue;
      } else {
        const typedRate = math.parseInputNum(state.convPrice);
        if (Number.isFinite(typedRate) && typedRate > 0) {
          usedRate = typedRate;
          isEstimate = false;
        } else {
          usedRate = convSpec.estimateRate;
          isEstimate = true;
        }
        pipValPerLot = fx.applyConversion(quotePipValue, convSpec, usedRate);
        convNote = `${convSpec.op === 'div' ? '÷' : '×'} ${math.formatClean(usedRate, convSpec.decimals)} (${convSpec.slash})`;
      }
    }

    const pipValStr = String(pipValPerLot);
    const lossPerLotStr = math.exactMul(state.stopPips, pipValStr);
    const lossPerLot = Number(lossPerLotStr);
    const floored = math.floorRatioToStep(riskBudgetStr, lossPerLotStr, String(inst.lotStep));
    const actualLoss = floored.value * lossPerLot;
    const totalUnits = floored.value * inst.unitsPerLot;
    const tooSmall = floored.steps === 0n;

    const unitNoun = inst.assetClass === 'index' ? 'points' : 'pips';

    const steps = [
      { label: 'Risk budget', math: `${math.formatMoney(balance, 'USD')} × ${math.formatClean(riskPct, 4)}% ÷ 100 = ${math.formatMoney(riskBudget, 'USD')}` },
      {
        label: inst.assetClass === 'index' ? 'Point value per lot' : 'Pip value per lot',
        math: inst.assetClass === 'index'
          ? `${math.formatMoney(pipValPerLot, 'USD')} per point (${convNote})`
          : convSpec.mode === 'identity'
            ? `${math.formatNumber(inst.unitsPerLot, 0)} × ${pipSize} = ${math.formatMoney(pipValPerLot, 'USD')}`
            : `${math.formatNumber(inst.unitsPerLot, 0)} × ${pipSize} ${inst.quote} ${convNote} = ${math.formatMoney(pipValPerLot, 'USD')}${isEstimate ? ' (est.)' : ''}`,
      },
      { label: '1.00 lot loss at stop', math: `${math.formatClean(stopPips, 2)} ${unitNoun} × ${math.formatMoney(pipValPerLot, 'USD')} = ${math.formatMoney(lossPerLot, 'USD')}` },
      { label: 'Raw lot size', math: `${math.formatMoney(riskBudget, 'USD')} ÷ ${math.formatMoney(lossPerLot, 'USD')} = ${math.formatNumber(riskBudget / lossPerLot, 4)} lots` },
      { label: `Rounded down (${inst.lotStep} step)`, math: `${floored.text} lots` },
      { label: 'Actual loss at stop', math: `${floored.text} × ${math.formatMoney(lossPerLot, 'USD')} = ${math.formatMoney(actualLoss, 'USD')}` },
    ];

    return {
      valid: true,
      isCrypto: false,
      inst,
      pipSize,
      pipValPerLot,
      lossPerLot,
      riskBudget,
      stopPips,
      unitNoun,
      sizeValue: floored.value,
      sizeText: floored.text,
      sizeUnit: 'lots',
      step: inst.lotStep,
      actualLoss,
      totalUnits,
      tooSmall,
      isEstimate,
      convSpec,
      usedRate,
      steps,
    };
  }

  function renderResult(container, accBody) {
    const res = compute();
    if (!res.valid) {
      container.innerHTML = `
        <div class="result-hero" style="grid-column:1 / -1;border-right:0;">
          <div class="result-label-row">Position size</div>
          <div class="result-caption" style="font-size:14.5px;color:var(--text-secondary);margin-top:8px;">${ui.escapeHtml(res.reason)}</div>
        </div>
      `;
      accBody.innerHTML = `<div class="formula-steps"><div class="formula-line"><span class="formula-line-label">Fill in valid trade parameters above to inspect every step.</span></div></div>`;
      return;
    }

    const badges = [];
    if (res.isEstimate) {
      badges.push(`<span class="pill-tag pill-amber">Estimate</span>`);
    }
    if (res.tooSmall) {
      badges.push(`<span class="pill-tag pill-red">Below min size</span>`);
    }

    const heroCaption = res.tooSmall
      ? `Even the smallest ${res.step} ${res.sizeUnit === 'lots' ? 'lot' : res.inst.base} step loses more than your ${math.formatMoney(res.riskBudget, 'USD')} budget at this stop.`
      : `Losing ${math.formatMoney(res.actualLoss, 'USD')} at the stop (budget ${math.formatMoney(res.riskBudget, 'USD')}), rounded down to stay within risk.`;

    const metricsHtml = res.isCrypto
      ? `
        <div class="metric-row">
          <span class="metric-key">Risk budget ${ui.infoTipHtml('Maximum loss accepted if your stop-loss is triggered.')}</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatMoney(res.riskBudget, 'USD')}</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Actual loss at stop ${ui.infoTipHtml('Rounded down so this stays at or under your risk budget.')}</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatMoney(res.actualLoss, 'USD')}</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Stop distance</span>
          <span class="metric-val-group"><span class="metric-val">$${math.trimDecimalString(res.distanceStr)}</span><span class="metric-sub">per ${res.inst.base}</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Position value</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatMoney(res.notional, 'USD')}</span><span class="metric-sub">at entry</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Rounding step</span>
          <span class="metric-val-group"><span class="metric-val">${res.step} ${res.inst.base}</span></span>
        </div>
      `
      : `
        <div class="metric-row">
          <span class="metric-key">Risk budget ${ui.infoTipHtml('Balance × Risk % ÷ 100.')}</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatMoney(res.riskBudget, 'USD')}</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Actual loss at stop ${ui.infoTipHtml('Never exceeds your risk budget before spread, commission, swap, and slippage.')}</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatMoney(res.actualLoss, 'USD')}</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">${res.inst.assetClass === 'index' ? 'Point value / lot' : 'Pip value / lot'}</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatMoney(res.pipValPerLot, 'USD')}${res.isEstimate ? ' *' : ''}</span><span class="metric-sub">1.00 lot</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">1.00 lot stop loss</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatMoney(res.lossPerLot, 'USD')}</span><span class="metric-sub">${math.formatClean(res.stopPips, 2)} ${res.unitNoun}</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Position units</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatNumber(res.totalUnits, res.inst.assetClass === 'index' ? 2 : 0)} ${ui.escapeHtml(res.inst.unitLabel)}</span></span>
        </div>
      `;

    container.innerHTML = `
      <div class="result-hero">
        <div class="result-label-row">
          <span>Position size</span>
          ${badges.join('')}
        </div>
        <div class="result-big${res.tooSmall ? ' is-warning' : ''}">${res.sizeText}<span class="result-unit">${ui.escapeHtml(res.sizeUnit)}</span></div>
        <p class="result-caption">${ui.escapeHtml(heroCaption)}</p>
        ${res.isEstimate ? `<div class="notice-bar notice-amber">Rough estimate rate used (${ui.escapeHtml(res.convSpec.slash)} ≈ ${math.formatClean(res.usedRate, res.convSpec.decimals)}). Enter the current price above for an exact calculation.</div>` : ''}
        ${res.tooSmall ? `<div class="notice-bar notice-red">Result is 0 because the minimum ${res.step} ${res.sizeUnit === 'lots' ? 'lot' : res.inst.base} step loses more than ${math.formatMoney(res.riskBudget, 'USD')}. Increase balance/risk or tighten the stop distance.</div>` : ''}
      </div>
      <div class="result-metrics">
        ${metricsHtml}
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
    const isCrypto = inst.assetClass === 'crypto';
    const isIndex = inst.assetClass === 'index';
    const convSpec = !isCrypto && !isIndex ? fx.resolveConversion(inst.quote, 'USD', inst, false) : { mode: 'identity' };
    const unitNoun = isIndex ? 'points' : 'pips';

    mount.innerHTML = `
      ${ui.renderToolHeader(tool)}
      <section class="calc-card surface-3d">
        <div class="calc-topbar">
          <div class="calc-topbar-left">
            <button type="button" class="picker-trigger" id="ps-inst-btn" aria-haspopup="dialog" aria-expanded="false">
              ${renderInstrumentIcon(inst.symbol, 22)}
              <span>${ui.escapeHtml(inst.symbol)}</span>
              ${ui.CHEVRON_SVG}
            </button>
            ${ui.infoTipHtml(`${inst.name}. Account currency is USD. ${isCrypto ? 'Step: ' + inst.lotStep + ' ' + inst.base : 'Contract size: ' + math.formatNumber(inst.unitsPerLot, 0) + ' ' + inst.unitLabel + ' per lot.'}`)}
            <span class="pill-tag pill-muted">Account USD</span>
          </div>
          <div class="calc-topbar-right">
            <button type="button" class="ghost-btn" id="ps-reset-btn">${ui.RESET_SVG}<span>Reset</span></button>
          </div>
        </div>

        <div class="calc-body">
          <div class="${isCrypto ? 'input-grid-2' : 'input-grid-3'}">
            <div class="field">
              <label class="field-label" for="ps-balance">Account balance ${ui.infoTipHtml('Your USD account balance used to compute the dollar risk budget.')}</label>
              <div class="field-box">
                <span class="field-prefix">$</span>
                <input id="ps-balance" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.balance)}" placeholder="10000" />
              </div>
            </div>

            <div class="field">
              <label class="field-label" for="ps-risk">Risk per trade ${ui.infoTipHtml('Share of your balance you accept losing if the stop-loss is hit.')}</label>
              <div class="field-box">
                <input id="ps-risk" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.riskPct)}" placeholder="1" />
                <span class="field-suffix">%</span>
              </div>
              <div class="chip-row" data-chips="risk">
                ${['0.5', '1', '2', '3', '5'].map((v) => `
                  <button type="button" class="quick-chip${state.riskPct === v ? ' is-active' : ''}" data-risk-chip="${v}">${v}%</button>
                `).join('')}
              </div>
            </div>

            ${!isCrypto ? `
              <div class="field">
                <label class="field-label" for="ps-stop">Stop-loss distance ${ui.infoTipHtml(`Distance from entry to stop-loss in ${unitNoun}. ${inst.symbol === 'XAUUSD' ? 'Gold default pip is 0.10 ($10/lot).' : ''}`)}</label>
                <div class="field-box">
                  <input id="ps-stop" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.stopPips)}" placeholder="20" />
                  <span class="field-suffix">${unitNoun}</span>
                </div>
              </div>
            ` : ''}
          </div>

          ${isCrypto ? `
            <div class="input-grid-2 extra-row">
              <div class="field">
                <label class="field-label" for="ps-entry">Entry price ${ui.infoTipHtml('Planned entry price in USD.')}</label>
                <div class="field-box">
                  <span class="field-prefix">$</span>
                  <input id="ps-entry" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.entryPrice)}" placeholder="${ui.escapeHtml(inst.exampleEntry)}" />
                </div>
              </div>
              <div class="field">
                <label class="field-label" for="ps-stop-price">Stop-loss price ${ui.infoTipHtml('Stop-loss trigger price in USD. Coins = Risk budget ÷ |Entry − Stop|.')}</label>
                <div class="field-box">
                  <span class="field-prefix">$</span>
                  <input id="ps-stop-price" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.stopPrice)}" placeholder="${ui.escapeHtml(inst.exampleStop)}" />
                </div>
              </div>
            </div>
          ` : ''}

          ${convSpec.mode === 'external' ? `
            <div class="extra-row">
              <div class="input-grid-single">
                <div class="field">
                  <label class="field-label" for="ps-conv">${ui.escapeHtml(convSpec.slash)} price <span class="pill-tag pill-muted">Optional</span></label>
                  <div class="field-box">
                    <input id="ps-conv" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.convPrice)}" placeholder="${convSpec.estimateRate} (rough estimate)" />
                  </div>
                  <span class="field-hint">Converts ${ui.escapeHtml(inst.quote)} pip value to USD (${convSpec.op === 'div' ? 'divides by' : 'multiplies by'} ${ui.escapeHtml(convSpec.slash)}). Leave blank to use rough estimate.</span>
                </div>
              </div>
            </div>
          ` : ''}

          ${isIndex ? `
            <div class="extra-row">
              <label class="toggle-inline" id="ps-pv-toggle">
                <span class="switch-track${state.customPointValEnabled ? ' is-on' : ''}" role="switch" aria-checked="${state.customPointValEnabled ? 'true' : 'false'}" tabindex="0" id="ps-pv-switch"><span class="switch-thumb"></span></span>
                <span>Use custom broker point value (default $1 per point per lot)</span>
              </label>
              ${state.customPointValEnabled ? `
                <div class="input-grid-single" style="margin-top:12px;">
                  <div class="field">
                    <label class="field-label" for="ps-pv-val">Broker point value per lot</label>
                    <div class="field-box">
                      <span class="field-prefix">$</span>
                      <input id="ps-pv-val" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.customPointVal)}" placeholder="1" />
                      <span class="field-suffix">/ point</span>
                    </div>
                  </div>
                </div>
              ` : ''}
            </div>
          ` : ''}

          ${inst.symbol === 'XAUUSD' ? `
            <div class="extra-row">
              <label class="toggle-inline">
                <span class="switch-track${state.goldSmallPip ? ' is-on' : ''}" role="switch" aria-checked="${state.goldSmallPip ? 'true' : 'false'}" tabindex="0" id="ps-gold-pip-switch"><span class="switch-thumb"></span></span>
                <span>Count gold pips in 0.01 steps ($1/pip) instead of standard 0.10 ($10/pip)</span>
              </label>
            </div>
          ` : ''}
        </div>

        <div class="result-split" id="ps-result"></div>
        ${ui.renderAccordion('ps-calc', 'How this is calculated', '')}
      </section>
    `;

    const resultEl = mount.querySelector('#ps-result');
    const accBody = mount.querySelector('[data-accordion-body="ps-calc"]');
    const refresh = () => renderResult(resultEl, accBody);

    ui.bindAccordions(mount);

    mount.querySelector('#ps-inst-btn').addEventListener('click', (e) => {
      ui.openInstrumentPicker(e.currentTarget, state.symbol, (sym) => {
        const nextInst = getInstrument(sym);
        state.symbol = sym;
        state.convPrice = '';
        if (nextInst.assetClass === 'crypto') {
          state.entryPrice = nextInst.exampleEntry;
          state.stopPrice = nextInst.exampleStop;
        } else {
          state.stopPips = nextInst.defaultStopPips;
        }
        render(mount);
      });
    });

    mount.querySelector('#ps-reset-btn').addEventListener('click', () => {
      state = { ...DEFAULT_STATE };
      render(mount);
      ui.showToast('Position Size Calculator reset');
    });

    mount.querySelector('#ps-balance').addEventListener('input', (e) => {
      state.balance = e.target.value;
      refresh();
    });

    const riskInput = mount.querySelector('#ps-risk');
    riskInput.addEventListener('input', (e) => {
      state.riskPct = e.target.value;
      mount.querySelectorAll('[data-risk-chip]').forEach((c) => {
        c.classList.toggle('is-active', c.getAttribute('data-risk-chip') === state.riskPct.trim());
      });
      refresh();
    });

    mount.querySelectorAll('[data-risk-chip]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const v = chip.getAttribute('data-risk-chip');
        state.riskPct = v;
        riskInput.value = v;
        mount.querySelectorAll('[data-risk-chip]').forEach((c) => c.classList.toggle('is-active', c === chip));
        refresh();
      });
    });

    const stopEl = mount.querySelector('#ps-stop');
    if (stopEl) stopEl.addEventListener('input', (e) => { state.stopPips = e.target.value; refresh(); });

    const entryEl = mount.querySelector('#ps-entry');
    if (entryEl) entryEl.addEventListener('input', (e) => { state.entryPrice = e.target.value; refresh(); });

    const stopPriceEl = mount.querySelector('#ps-stop-price');
    if (stopPriceEl) stopPriceEl.addEventListener('input', (e) => { state.stopPrice = e.target.value; refresh(); });

    const convEl = mount.querySelector('#ps-conv');
    if (convEl) convEl.addEventListener('input', (e) => { state.convPrice = e.target.value; refresh(); });

    const pvSwitch = mount.querySelector('#ps-pv-switch');
    if (pvSwitch) {
      const togglePv = () => {
        state.customPointValEnabled = !state.customPointValEnabled;
        render(mount);
      };
      pvSwitch.addEventListener('click', togglePv);
      pvSwitch.addEventListener('keydown', (e) => {
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); togglePv(); }
      });
    }

    const pvVal = mount.querySelector('#ps-pv-val');
    if (pvVal) pvVal.addEventListener('input', (e) => { state.customPointVal = e.target.value; refresh(); });

    const goldSwitch = mount.querySelector('#ps-gold-pip-switch');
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

  window.TT.calculators['position-size'] = { render, applyHandoff };
})();
