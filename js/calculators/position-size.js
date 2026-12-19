/* ============================================================================
   js/calculators/position-size.js — Tool 1: Position Size Calculator
   Supports ALL 64 instruments, By-pips / By-price mode, multi-currency accounts,
   3-way Gold pip conventions, custom index point values, and strict floor sizing.
   ============================================================================ */
(function () {
  window.TT = window.TT || {};
  window.TT.calculators = window.TT.calculators || {};

  const { math, fx, ui, getInstrument, getPipConfig, renderInstrumentIcon } = window.TT;

  const DEFAULT_STATE = {
    symbol: 'XAUUSD',
    accountCurrency: 'USD',
    inputMode: 'pips', // 'pips' | 'price' (crypto always uses 'price')
    balance: '10000',
    riskPct: '1',
    stopPips: '20',
    entryPrice: '2650.00',
    stopPrice: '2640.00',
    convPrice: '',
    customPointValEnabled: false,
    customPointVal: '1',
    pipSizeOverride: '', // e.g., '0.10' | '0.01' | '1' for XAUUSD/XAUEUR, '0.01' | '0.001' for XAGUSD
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
    state.pipSizeOverride = payload.pipSizeOverride ? String(payload.pipSizeOverride) : '';
    if (inst.assetClass === 'crypto') {
      state.inputMode = 'price';
      if (payload.entryPrice) state.entryPrice = payload.entryPrice;
      if (payload.stopPrice) state.stopPrice = payload.stopPrice;
    } else if (payload.entryPrice && payload.stopPrice) {
      state.inputMode = 'price';
      state.entryPrice = payload.entryPrice;
      state.stopPrice = payload.stopPrice;
      if (payload.stopPips) state.stopPips = payload.stopPips;
    } else if (payload.stopPips) {
      state.inputMode = 'pips';
      state.stopPips = payload.stopPips;
    }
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
    const acct = state.accountCurrency;
    const balance = math.parseInputNum(state.balance);
    const riskPct = math.parseInputNum(state.riskPct);

    if (!Number.isFinite(balance) || balance <= 0 || !Number.isFinite(riskPct) || riskPct <= 0) {
      return { valid: false, reason: 'Enter a positive account balance and risk percentage.' };
    }

    const riskBudgetStr = math.exactMul(math.exactMul(state.balance, state.riskPct), '0.01');
    const riskBudget = Number(riskBudgetStr);

    // ---- Crypto path: Coins = Risk budget ÷ (|Entry − Stop| × conversionRate) ----
    if (cfg.isCrypto) {
      const entry = math.parseInputNum(state.entryPrice);
      const stop = math.parseInputNum(state.stopPrice);
      if (!Number.isFinite(entry) || entry <= 0 || !Number.isFinite(stop) || stop <= 0) {
        return { valid: false, reason: 'Enter valid positive entry and stop-loss prices.' };
      }
      const distStr = math.exactAbsSub(state.entryPrice, state.stopPrice);
      const distNum = Number(distStr);
      if (!Number.isFinite(distNum) || distNum <= 0) {
        return { valid: false, reason: 'Stop-loss price must be different from entry price.' };
      }

      const convSpec = fx.resolveConversion(inst.quote, acct, inst, false);
      let usedRate = 1;
      let isEstimate = false;
      if (convSpec.mode === 'external') {
        const typedRate = math.parseInputNum(state.convPrice);
        if (Number.isFinite(typedRate) && typedRate > 0) {
          usedRate = typedRate;
        } else {
          usedRate = convSpec.estimateRate;
          isEstimate = true;
        }
      }

      const lossPerCoinAcct = fx.applyConversion(distNum, convSpec, usedRate);
      if (!Number.isFinite(lossPerCoinAcct) || lossPerCoinAcct <= 0) {
        return { valid: false, reason: 'Check the conversion price for this quote currency.' };
      }

      const lossPerCoinStr = math.toPlainString(lossPerCoinAcct);
      const floored = math.floorRatioToStep(riskBudgetStr, lossPerCoinStr, String(inst.lotStep));
      const actualLoss = floored.value * lossPerCoinAcct;
      const notionalAcct = fx.applyConversion(floored.value * entry, convSpec, usedRate);
      const ticks = math.exactDivNumber(distStr, String(cfg.pipSize));
      const tooSmall = floored.steps === 0n;

      const steps = [
        { label: 'Risk budget', math: `${math.formatMoney(balance, acct)} × ${math.formatClean(riskPct, 4)}% ÷ 100 = ${math.formatMoney(riskBudget, acct)}` },
        { label: 'Price stop distance', math: `|${state.entryPrice} − ${state.stopPrice}| = ${math.formatMoney(distNum, inst.quote, { smartDecimals: true })} (${math.formatPips(ticks)} ${cfg.pipNoun})` },
      ];
      if (convSpec.mode === 'external') {
        steps.push({
          label: 'Loss per 1 coin (converted)',
          math: `${math.formatMoney(distNum, inst.quote, { smartDecimals: true })} ${convSpec.op === 'div' ? '÷' : '×'} ${math.formatClean(usedRate, convSpec.decimals)} (${convSpec.slash}) = ${math.formatMoney(lossPerCoinAcct, acct, { smartDecimals: true })}${isEstimate ? ' (est.)' : ''}`,
        });
      }
      steps.push(
        { label: 'Raw coin size', math: `${math.formatMoney(riskBudget, acct)} ÷ ${math.formatMoney(lossPerCoinAcct, acct, { smartDecimals: true })} = ${math.formatNumber(riskBudget / lossPerCoinAcct, 6)}` },
        { label: `Rounded down (${inst.lotStep} step)`, math: `${floored.text} ${inst.base}` },
        { label: 'Actual loss at stop', math: `${floored.text} × ${math.formatMoney(lossPerCoinAcct, acct, { smartDecimals: true })} = ${math.formatMoney(actualLoss, acct)}` },
      );

      return {
        valid: true,
        isCrypto: true,
        inst,
        cfg,
        acct,
        riskBudget,
        distanceStr: distStr,
        distanceNum: distNum,
        stopPips: ticks,
        sizeValue: floored.value,
        sizeText: floored.text,
        sizeUnit: inst.base,
        step: inst.lotStep,
        actualLoss,
        notionalAcct,
        tooSmall,
        isEstimate,
        convSpec,
        usedRate,
        steps,
      };
    }

    // ---- Forex, Metals, Commodities, Indices path ----
    let stopPipsStr = '';
    let stopPriceDistStr = '';
    let priceModeStop = NaN;

    if (state.inputMode === 'price') {
      const entry = math.parseInputNum(state.entryPrice);
      const stop = math.parseInputNum(state.stopPrice);
      if (!Number.isFinite(entry) || entry <= 0 || !Number.isFinite(stop) || stop <= 0) {
        return { valid: false, reason: 'Enter valid positive entry and stop-loss prices.' };
      }
      stopPriceDistStr = math.exactAbsSub(state.entryPrice, state.stopPrice);
      if (Number(stopPriceDistStr) <= 0) {
        return { valid: false, reason: 'Stop-loss price must be different from entry price.' };
      }
      priceModeStop = stop;
      stopPipsStr = math.toPlainString(math.exactDivNumber(stopPriceDistStr, String(cfg.pipSize)));
    } else {
      const stopPips = math.parseInputNum(state.stopPips);
      if (!Number.isFinite(stopPips) || stopPips <= 0) {
        return { valid: false, reason: `Enter a stop-loss distance in ${cfg.pipNoun} to see your position size.` };
      }
      stopPipsStr = math.sanitizeNumericString(state.stopPips);
      stopPriceDistStr = math.exactMul(stopPipsStr, String(cfg.pipSize));
    }

    const stopPips = Number(stopPipsStr);
    const quoteUnitsPerPip = cfg.isIndex
      ? (state.customPointValEnabled ? math.parseInputNum(state.customPointVal) : 1)
      : Number(math.exactMul(String(cfg.unitsPerLot), String(cfg.pipSize)));

    if (!Number.isFinite(quoteUnitsPerPip) || quoteUnitsPerPip <= 0) {
      return { valid: false, reason: 'Enter a valid positive point value per lot.' };
    }

    // In By-price mode when account currency === base currency, the exact stop-loss price converts quote->account!
    const useInstrumentPrice = state.inputMode === 'price' && !cfg.isIndex;
    const convSpec = cfg.isIndex
      ? fx.resolveConversion('USD', acct, inst, false)
      : fx.resolveConversion(inst.quote, acct, inst, useInstrumentPrice);

    let usedRate = 1;
    let isEstimate = false;
    let convNote = '';

    if (convSpec.mode === 'instrument') {
      usedRate = priceModeStop;
      isEstimate = false;
      convNote = `÷ ${math.trimDecimalString(state.stopPrice)} (stop price converts ${inst.quote} → ${acct})`;
    } else if (convSpec.mode === 'external') {
      const typedRate = math.parseInputNum(state.convPrice);
      if (Number.isFinite(typedRate) && typedRate > 0) {
        usedRate = typedRate;
        isEstimate = false;
      } else {
        usedRate = convSpec.estimateRate;
        isEstimate = true;
      }
      convNote = `${convSpec.op === 'div' ? '÷' : '×'} ${math.formatClean(usedRate, convSpec.decimals)} (${convSpec.slash})`;
    }

    const pipValPerLot = fx.applyConversion(quoteUnitsPerPip, convSpec, usedRate);
    if (!Number.isFinite(pipValPerLot) || pipValPerLot <= 0) {
      return { valid: false, reason: 'Check the conversion rate.' };
    }

    // Exact loss per 1.00 lot = priceDist * unitsPerLot * convFactor (or stopPips * pipValPerLot)
    const lossPerLot = stopPips * pipValPerLot;
    const lossPerLotStr = math.toPlainString(lossPerLot);
    const floored = math.floorRatioToStep(riskBudgetStr, lossPerLotStr, String(inst.lotStep));
    const actualLoss = floored.value * lossPerLot;
    const totalUnits = floored.value * cfg.unitsPerLot;
    const tooSmall = floored.steps === 0n;

    const steps = [
      { label: 'Risk budget', math: `${math.formatMoney(balance, acct)} × ${math.formatClean(riskPct, 4)}% ÷ 100 = ${math.formatMoney(riskBudget, acct)}` },
    ];

    if (state.inputMode === 'price') {
      steps.push({
        label: `Stop distance (${cfg.pipNoun})`,
        math: `|${state.entryPrice} − ${state.stopPrice}| = ${math.trimDecimalString(stopPriceDistStr)} ÷ ${cfg.pipSize} = ${math.formatPips(stopPips)} ${cfg.pipNoun}`,
      });
    } else {
      steps.push({
        label: 'Stop distance in price',
        math: `${math.formatPips(stopPips)} ${cfg.pipNoun} × ${cfg.pipSize} = ${math.trimDecimalString(stopPriceDistStr)} in price`,
      });
    }

    steps.push(
      {
        label: cfg.isIndex ? 'Point value per lot' : 'Pip value per lot',
        math: cfg.isIndex
          ? `$${math.formatClean(quoteUnitsPerPip, 4)} / pt${convSpec.mode !== 'identity' ? ' ' + convNote : ''} = ${math.formatMoney(pipValPerLot, acct, { smartDecimals: true })}${isEstimate ? ' (est.)' : ''}`
          : convSpec.mode === 'identity'
            ? `${math.formatNumber(cfg.unitsPerLot, 0)} × ${cfg.pipSize} = ${math.formatMoney(pipValPerLot, acct, { smartDecimals: true })}`
            : `${math.formatNumber(cfg.unitsPerLot, 0)} × ${cfg.pipSize} ${inst.quote} ${convNote} = ${math.formatMoney(pipValPerLot, acct, { smartDecimals: true })}${isEstimate ? ' (est.)' : ''}`,
      },
      { label: '1.00 lot loss at stop', math: `${math.formatPips(stopPips)} ${cfg.pipNoun} × ${math.formatMoney(pipValPerLot, acct, { smartDecimals: true })} = ${math.formatMoney(lossPerLot, acct)}` },
      { label: 'Raw lot size', math: `${math.formatMoney(riskBudget, acct)} ÷ ${math.formatMoney(lossPerLot, acct)} = ${math.formatNumber(riskBudget / lossPerLot, 4)} lots` },
      { label: `Rounded down (${inst.lotStep} step)`, math: `${floored.text} lots` },
      { label: 'Actual loss at stop', math: `${floored.text} × ${math.formatMoney(lossPerLot, acct)} = ${math.formatMoney(actualLoss, acct)}` },
    );

    return {
      valid: true,
      isCrypto: false,
      inst,
      cfg,
      acct,
      pipValPerLot,
      lossPerLot,
      riskBudget,
      stopPips,
      stopPriceDistStr,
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

    const acct = res.acct;
    const badges = [];
    if (res.isEstimate) badges.push(`<span class="pill-tag pill-amber">Estimate</span>`);
    if (res.tooSmall) badges.push(`<span class="pill-tag pill-red">Below min size</span>`);

    const heroCaption = res.tooSmall
      ? `Even the smallest ${res.step} ${res.sizeUnit === 'lots' ? 'lot' : res.inst.base} step loses more than your ${math.formatMoney(res.riskBudget, acct)} budget at this stop.`
      : `Losing ${math.formatMoney(res.actualLoss, acct)} at the stop (budget ${math.formatMoney(res.riskBudget, acct)}), rounded down to stay within risk.`;

    const metricsHtml = res.isCrypto
      ? `
        <div class="metric-row">
          <span class="metric-key">Risk budget ${ui.infoTipHtml('Maximum loss accepted if your stop-loss is triggered.')}</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatMoney(res.riskBudget, acct)}</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Actual loss at stop ${ui.infoTipHtml('Rounded down so this stays at or under your risk budget.')}</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatMoney(res.actualLoss, acct)}</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Stop distance</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatMoney(res.distanceNum, res.inst.quote, { smartDecimals: true })}</span><span class="metric-sub">per ${res.inst.base}</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Position value</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatMoney(res.notionalAcct, acct)}</span><span class="metric-sub">at entry</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Rounding step</span>
          <span class="metric-val-group"><span class="metric-val">${res.step} ${res.inst.base}</span></span>
        </div>
      `
      : `
        <div class="metric-row">
          <span class="metric-key">Risk budget ${ui.infoTipHtml('Balance × Risk % ÷ 100.')}</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatMoney(res.riskBudget, acct)}</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Actual loss at stop ${ui.infoTipHtml('Never exceeds your risk budget before spread, commission, swap, and slippage.')}</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatMoney(res.actualLoss, acct)}</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">${res.cfg.isIndex ? 'Point value / lot' : `Pip value / lot (${res.cfg.pipSize})`}</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatMoney(res.pipValPerLot, acct, { smartDecimals: true })}${res.isEstimate ? ' *' : ''}</span><span class="metric-sub">1.00 lot</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Stop move (${res.cfg.pipNoun})</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatPips(res.stopPips)} ${res.cfg.pipNoun}</span><span class="metric-sub">${ui.escapeHtml(math.trimDecimalString(res.stopPriceDistStr))} in price</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">1.00 lot stop loss</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatMoney(res.lossPerLot, acct)}</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Position units</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatNumber(res.totalUnits, res.cfg.isIndex ? 2 : 0)} ${ui.escapeHtml(res.inst.unitLabel)}</span></span>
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
        ${res.tooSmall ? `<div class="notice-bar notice-red">Result is 0 because the minimum ${res.step} ${res.sizeUnit === 'lots' ? 'lot' : res.inst.base} step loses more than ${math.formatMoney(res.riskBudget, acct)}. Increase balance/risk or tighten the stop distance.</div>` : ''}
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
    const cfg = getEffectiveConfig(inst);
    const cur = window.TT.CURRENCIES[state.accountCurrency] || { symbol: '$' };
    const isCrypto = cfg.isCrypto;
    const effectiveMode = isCrypto ? 'price' : state.inputMode;
    const useInstConv = effectiveMode === 'price' && !cfg.isIndex;
    const convSpec = cfg.isIndex
      ? fx.resolveConversion('USD', state.accountCurrency, inst, false)
      : fx.resolveConversion(inst.quote, state.accountCurrency, inst, useInstConv);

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
            ${ui.infoTipHtml(`${inst.name}. Pip/tick size: ${cfg.pipSize}. ${isCrypto ? 'Step: ' + inst.lotStep + ' ' + inst.base : 'Contract: ' + math.formatNumber(cfg.unitsPerLot, 0) + ' ' + inst.unitLabel + ' per lot.'}`)}

            <button type="button" class="picker-trigger" id="ps-cur-btn" aria-haspopup="listbox" aria-expanded="false">
              <span class="picker-muted-label">Account</span>
              <span>${ui.escapeHtml(state.accountCurrency)}</span>
              ${ui.CHEVRON_SVG}
            </button>

            ${!isCrypto ? `
              <div class="segmented" role="group" aria-label="Stop input mode">
                <button type="button" class="seg-btn${effectiveMode === 'pips' ? ' is-active' : ''}" data-ps-mode="pips">By ${cfg.pipNoun}</button>
                <button type="button" class="seg-btn${effectiveMode === 'price' ? ' is-active' : ''}" data-ps-mode="price">By price</button>
              </div>
            ` : ''}
          </div>
          <div class="calc-topbar-right">
            <button type="button" class="ghost-btn" id="ps-reset-btn">${ui.RESET_SVG}<span>Reset</span></button>
          </div>
        </div>

        <div class="calc-body">
          <div class="${effectiveMode === 'price' ? 'input-grid-2' : 'input-grid-3'}">
            <div class="field">
              <label class="field-label" for="ps-balance">Account balance ${ui.infoTipHtml(`Your ${state.accountCurrency} account balance used to compute the risk budget.`)}</label>
              <div class="field-box">
                <span class="field-prefix">${ui.escapeHtml(cur.symbol.trim())}</span>
                <input id="ps-balance" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.balance)}" placeholder="10000" />
              </div>
            </div>

            <div class="field">
              <label class="field-label" for="ps-risk">Risk per trade ${ui.infoTipHtml('Share of your balance you accept losing if the stop-loss is hit.')}</label>
              <div class="field-box">
                <input id="ps-risk" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.riskPct)}" placeholder="1" />
                <span class="field-suffix">%</span>
              </div>
              <div class="chip-row">
                ${['0.5', '1', '2', '3', '5'].map((v) => `
                  <button type="button" class="quick-chip${state.riskPct === v ? ' is-active' : ''}" data-risk-chip="${v}">${v}%</button>
                `).join('')}
              </div>
            </div>

            ${effectiveMode === 'pips' ? `
              <div class="field">
                <label class="field-label" for="ps-stop">Stop-loss distance ${ui.infoTipHtml(`1 ${cfg.pipSingular} = ${cfg.pipSize} price move on ${inst.symbol}.`)}</label>
                <div class="field-box">
                  <input id="ps-stop" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.stopPips)}" placeholder="20" />
                  <span class="field-suffix">${cfg.pipNoun}</span>
                </div>
                <span class="field-hint">1 ${cfg.pipSingular} = ${cfg.pipSize} in price</span>
              </div>
            ` : ''}
          </div>

          ${effectiveMode === 'price' ? `
            <div class="input-grid-2 extra-row">
              <div class="field">
                <label class="field-label" for="ps-entry">Entry price (${ui.escapeHtml(inst.quote)})</label>
                <div class="field-box">
                  <input id="ps-entry" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.entryPrice)}" placeholder="${ui.escapeHtml(inst.exampleEntry)}" />
                </div>
              </div>
              <div class="field">
                <label class="field-label" for="ps-stop-price">Stop-loss price (${ui.escapeHtml(inst.quote)})</label>
                <div class="field-box">
                  <input id="ps-stop-price" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.stopPrice)}" placeholder="${ui.escapeHtml(inst.exampleStop)}" />
                </div>
              </div>
            </div>
          ` : ''}

          ${inst.pipOptions ? `
            <div class="extra-row">
              <div class="field">
                <span class="field-label">Broker pip convention (${ui.escapeHtml(inst.symbol)}) ${ui.infoTipHtml('Brokers differ on how many decimals count as 1 pip on metals. Standard gold is 0.10 ($10/lot); some brokers count 0.01 ($1/lot).')}</span>
                <div class="chip-row">
                  ${inst.pipOptions.map((opt) => {
                    const active = String(cfg.pipSize) === String(Number(opt.value));
                    return `<button type="button" class="quick-chip${active ? ' is-active' : ''}" data-ps-pipopt="${ui.escapeHtml(opt.value)}">${ui.escapeHtml(opt.label)} <span style="opacity:.75;font-weight:500;">(${ui.escapeHtml(opt.sub)})</span></button>`;
                  }).join('')}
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
                  <span class="field-hint">Converts ${cfg.isIndex ? 'USD' : ui.escapeHtml(inst.quote)} risk to ${ui.escapeHtml(state.accountCurrency)} (${convSpec.op === 'div' ? 'divides by' : 'multiplies by'} ${ui.escapeHtml(convSpec.slash)}). Left blank uses rough estimate.</span>
                </div>
              </div>
            </div>
          ` : convSpec.mode === 'instrument' ? `
            <p class="subtle-caption">Using your stop-loss price automatically converts ${ui.escapeHtml(inst.quote)} → ${ui.escapeHtml(state.accountCurrency)} for exact loss at the stop.</p>
          ` : ''}

          ${cfg.isIndex ? `
            <div class="extra-row">
              <label class="toggle-inline">
                <span class="switch-track${state.customPointValEnabled ? ' is-on' : ''}" role="switch" aria-checked="${state.customPointValEnabled ? 'true' : 'false'}" tabindex="0" id="ps-pv-switch"><span class="switch-thumb"></span></span>
                <span>Use custom broker point value (default $1 per point per lot)</span>
              </label>
              ${state.customPointValEnabled ? `
                <div class="input-grid-single" style="margin-top:12px;">
                  <div class="field">
                    <label class="field-label" for="ps-pv-val">Broker point value per lot (USD)</label>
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
        state.pipSizeOverride = '';
        state.entryPrice = nextInst.exampleEntry;
        state.stopPrice = nextInst.exampleStop;
        state.stopPips = nextInst.defaultStopPips;
        if (nextInst.assetClass === 'crypto') state.inputMode = 'price';
        render(mount);
      });
    });

    mount.querySelector('#ps-cur-btn').addEventListener('click', (e) => {
      ui.openCurrencyPicker(e.currentTarget, state.accountCurrency, (code) => {
        state.accountCurrency = code;
        state.convPrice = '';
        if (window.TT.savePref) window.TT.savePref('accountCurrency', code);
        render(mount);
      });
    });

    mount.querySelectorAll('[data-ps-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = btn.getAttribute('data-ps-mode');
        if (nextMode === state.inputMode) return;
        state.inputMode = nextMode;
        if (nextMode === 'price') {
          state.entryPrice = inst.exampleEntry;
          state.stopPrice = inst.exampleStop;
        }
        render(mount);
      });
    });

    mount.querySelectorAll('[data-ps-pipopt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.pipSizeOverride = btn.getAttribute('data-ps-pipopt');
        render(mount);
      });
    });

    mount.querySelector('#ps-reset-btn').addEventListener('click', () => {
      state = { ...DEFAULT_STATE };
      render(mount);
      ui.showToast('Position Size Calculator reset');
    });

    mount.querySelector('#ps-balance').addEventListener('input', (e) => { state.balance = e.target.value; refresh(); });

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
      const togglePv = () => { state.customPointValEnabled = !state.customPointValEnabled; render(mount); };
      pvSwitch.addEventListener('click', togglePv);
      pvSwitch.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); togglePv(); } });
    }

    const pvVal = mount.querySelector('#ps-pv-val');
    if (pvVal) pvVal.addEventListener('input', (e) => { state.customPointVal = e.target.value; refresh(); });

    refresh();
  }

  window.TT.calculators['position-size'] = { render, applyHandoff };
})();
