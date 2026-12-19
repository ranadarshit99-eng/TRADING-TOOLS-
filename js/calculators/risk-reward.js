/* ============================================================================
   js/calculators/risk-reward.js — Tool 3: Risk/Reward Calculator
   Exact decimal subtraction, unified pip/point/tick engine, 3-way Gold pip
   conventions, full decimal preservation on flip, and exact handoff to Sizing.
   ============================================================================ */
(function () {
  window.TT = window.TT || {};
  window.TT.calculators = window.TT.calculators || {};

  const { math, ui, getInstrument, getPipConfig, renderInstrumentIcon } = window.TT;

  const DEFAULT_STATE = {
    symbol: 'EURUSD',
    direction: 'buy',
    entry: '1.08500',
    stop: '1.08300',
    target: '1.08900',
    isExample: true,
    activeRatioChip: '2',
    pipSizeOverride: '',
  };

  let state = { ...DEFAULT_STATE };

  function getActiveTool() {
    return window.TT.TOOLS.find((t) => t.id === 'risk-reward');
  }

  function getEffectiveConfig(inst) {
    return getPipConfig(inst, {
      pipSizeOverride: state.pipSizeOverride ? Number(state.pipSizeOverride) : undefined,
    });
  }

  function loadExampleFor(symbol, direction = state.direction) {
    const inst = getInstrument(symbol);
    state.symbol = inst.symbol;
    state.direction = direction;
    state.pipSizeOverride = '';
    state.entry = inst.exampleEntry;
    const stopGap = math.exactAbsSub(inst.exampleEntry, inst.exampleStop);
    const targetGap = math.exactAbsSub(inst.exampleTarget, inst.exampleEntry);
    const dec = Math.max(inst.priceDecimals, math.countDecimals(inst.exampleEntry), math.countDecimals(stopGap), math.countDecimals(targetGap));
    if (direction === 'buy') {
      state.stop = Number(math.exactSub(inst.exampleEntry, stopGap)).toFixed(dec);
      state.target = Number(math.exactAdd(inst.exampleEntry, targetGap)).toFixed(dec);
    } else {
      state.stop = Number(math.exactAdd(inst.exampleEntry, stopGap)).toFixed(dec);
      state.target = Number(math.exactSub(inst.exampleEntry, targetGap)).toFixed(dec);
    }
    state.isExample = true;
    state.activeRatioChip = '2';
  }

  function compute() {
    const inst = getInstrument(state.symbol);
    const cfg = getEffectiveConfig(inst);
    const entry = math.parseInputNum(state.entry);
    const stop = math.parseInputNum(state.stop);
    const target = math.parseInputNum(state.target);

    if (!Number.isFinite(entry) || !Number.isFinite(stop) || !Number.isFinite(target)) {
      return { valid: false, reason: 'Enter valid entry, stop-loss, and take-profit prices.' };
    }

    if (state.direction === 'buy') {
      if (stop >= entry) return { valid: false, reason: 'For a Buy (long), the stop-loss must be below the entry price.' };
      if (target <= entry) return { valid: false, reason: 'For a Buy (long), the take-profit must be above the entry price.' };
    } else {
      if (stop <= entry) return { valid: false, reason: 'For a Sell (short), the stop-loss must be above the entry price.' };
      if (target >= entry) return { valid: false, reason: 'For a Sell (short), the take-profit must be below the entry price.' };
    }

    const stopDistStr = math.exactAbsSub(state.entry, state.stop);
    const targetDistStr = math.exactAbsSub(state.target, state.entry);
    const stopDist = Number(stopDistStr);
    const targetDist = Number(targetDistStr);
    const stopPips = math.exactDivNumber(stopDistStr, String(cfg.pipSize));
    const targetPips = math.exactDivNumber(targetDistStr, String(cfg.pipSize));
    const ratio = math.exactDivNumber(targetDistStr, stopDistStr);
    const beWinRate = (stopDist / (stopDist + targetDist)) * 100;
    const riskSharePct = Math.max(8, Math.min(92, (stopDist / (stopDist + targetDist)) * 100));

    return {
      valid: true,
      inst,
      cfg,
      stopDistStr,
      targetDistStr,
      stopPips,
      targetPips,
      ratio,
      ratioText: math.formatRatioNumber(ratio),
      beWinRate,
      riskSharePct,
      steps: [
        {
          label: 'Stop distance',
          math: `|${state.entry} − ${state.stop}| = ${math.trimDecimalString(stopDistStr)} = ${math.formatPips(stopPips)} ${cfg.pipNoun}`,
        },
        {
          label: 'Target distance',
          math: `|${state.target} − ${state.entry}| = ${math.trimDecimalString(targetDistStr)} = ${math.formatPips(targetPips)} ${cfg.pipNoun}`,
        },
        {
          label: 'Ratio (1 : x)',
          math: `${math.trimDecimalString(targetDistStr)} ÷ ${math.trimDecimalString(stopDistStr)} = 1 : ${math.formatRatioNumber(ratio)}`,
        },
        {
          label: 'Break-even win rate',
          math: `${math.trimDecimalString(stopDistStr)} ÷ (${math.trimDecimalString(stopDistStr)} + ${math.trimDecimalString(targetDistStr)}) = ${math.formatNumber(beWinRate, 2, 2)}%`,
        },
      ],
    };
  }

  function renderResult(container, accBody, mount) {
    const res = compute();
    const stopBox = mount.querySelector('#rr-stop-box');
    const tpBox = mount.querySelector('#rr-target-box');

    if (stopBox) stopBox.classList.remove('is-invalid');
    if (tpBox) tpBox.classList.remove('is-invalid');

    if (!res.valid) {
      if (res.reason.includes('stop-loss') && stopBox) stopBox.classList.add('is-invalid');
      if (res.reason.includes('take-profit') && tpBox) tpBox.classList.add('is-invalid');
      container.innerHTML = `
        <div class="result-hero" style="grid-column:1 / -1;border-right:0;">
          <div class="result-label-row">Risk : Reward <span class="pill-tag pill-red">Invalid levels</span></div>
          <div class="notice-bar notice-red" style="margin-top:12px;">${ui.escapeHtml(res.reason)}</div>
        </div>
      `;
      accBody.innerHTML = `<div class="formula-steps"><div class="formula-line"><span class="formula-line-label">${ui.escapeHtml(res.reason)}</span></div></div>`;
      return;
    }

    const { cfg } = res;
    const rPct = res.riskSharePct.toFixed(2);
    const rewPct = (100 - res.riskSharePct).toFixed(2);
    const stopMoveLabel = cfg.isCrypto
      ? math.formatMoney(Number(res.stopDistStr), res.inst.quote, { smartDecimals: true })
      : `${math.formatPips(res.stopPips)} ${cfg.pipNoun}`;
    const targetMoveLabel = cfg.isCrypto
      ? math.formatMoney(Number(res.targetDistStr), res.inst.quote, { smartDecimals: true })
      : `${math.formatPips(res.targetPips)} ${cfg.pipNoun}`;

    container.innerHTML = `
      <div class="result-hero">
        <div class="result-label-row">
          <span>Risk : Reward</span>
          ${state.isExample ? `<span class="pill-tag pill-amber">Example prices</span>` : ''}
        </div>
        <div class="result-big">1 : ${ui.escapeHtml(res.ratioText)}</div>
        <p class="result-caption">Risk 1 to make ${ui.escapeHtml(res.ratioText)}. The target is ${ui.escapeHtml(res.ratioText)} times as far from entry as the stop.</p>

        <div class="rr-bar-wrap" aria-label="Risk to reward proportion bar">
          <div class="rr-bar-track">
            <div class="rr-bar-risk" style="width:${rPct}%;"></div>
            <div class="rr-bar-reward" style="width:${rewPct}%;"></div>
          </div>
          <div class="rr-legend">
            <span class="rr-legend-item"><span class="rr-dot-risk"></span>Risk</span>
            <span class="rr-legend-item"><span class="rr-dot-reward"></span>Reward</span>
          </div>
        </div>

        <div class="result-hero-actions">
          <button type="button" class="cta-link-btn" id="rr-send-to-ps">Size this trade →</button>
        </div>
      </div>

      <div class="result-metrics">
        <div class="metric-row">
          <span class="metric-key">Stop distance ${ui.infoTipHtml('Exact gap between entry and stop-loss.')}</span>
          <span class="metric-val-group">
            <span class="metric-val">${ui.escapeHtml(stopMoveLabel)}</span>
            <span class="metric-sub">${cfg.isCrypto ? `${math.formatPips(res.stopPips)} ticks` : `${ui.escapeHtml(math.trimDecimalString(res.stopDistStr))} in price`}</span>
          </span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Target distance ${ui.infoTipHtml('Exact gap between entry and take-profit.')}</span>
          <span class="metric-val-group">
            <span class="metric-val">${ui.escapeHtml(targetMoveLabel)}</span>
            <span class="metric-sub">${cfg.isCrypto ? `${math.formatPips(res.targetPips)} ticks` : `${ui.escapeHtml(math.trimDecimalString(res.targetDistStr))} in price`}</span>
          </span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Break-even win rate ${ui.infoTipHtml('Minimum win rate needed for wins and losses to cancel out before costs.')}</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatNumber(res.beWinRate, 2, 2)}%</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">${cfg.isIndex ? 'Point size' : (cfg.isCrypto ? 'Tick size' : 'Pip size')}</span>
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

    const handoffBtn = container.querySelector('#rr-send-to-ps');
    if (handoffBtn) {
      handoffBtn.addEventListener('click', () => {
        // Carry EXACT Entry & Stop prices + pip convention directly — zero rounding loss!
        window.TT.calculators['position-size'].applyHandoff({
          symbol: res.inst.symbol,
          entryPrice: state.entry,
          stopPrice: state.stop,
          stopPips: math.trimDecimalString(String(res.stopPips)),
          pipSizeOverride: state.pipSizeOverride || '',
        });
        window.TT.navigate('position-size');
        ui.showToast(`Carried exact ${res.inst.symbol} setup to Position Size Calculator`);
      });
    }
  }

  function detectActiveRatioChip() {
    const res = compute();
    if (!res.valid) return '';
    for (const r of ['1', '2', '3']) {
      if (Math.abs(res.ratio - Number(r)) < 1e-6) return r;
    }
    return '';
  }

  function render(mount) {
    const tool = getActiveTool();
    const inst = getInstrument(state.symbol);
    const cfg = getEffectiveConfig(inst);

    mount.innerHTML = `
      ${ui.renderToolHeader(tool)}
      <section class="calc-card surface-3d">
        <div class="calc-topbar">
          <div class="calc-topbar-left">
            <button type="button" class="picker-trigger" id="rr-inst-btn" aria-haspopup="dialog" aria-expanded="false">
              ${renderInstrumentIcon(inst.symbol, 22)}
              <span>${ui.escapeHtml(inst.symbol)}</span>
              ${ui.CHEVRON_SVG}
            </button>
            ${ui.infoTipHtml(`${inst.name}. Pip/tick size: ${cfg.pipSize}.`)}

            <div class="segmented" role="group" aria-label="Trade direction">
              <button type="button" class="seg-btn${state.direction === 'buy' ? ' is-active is-buy' : ''}" data-dir="buy">Buy (long)</button>
              <button type="button" class="seg-btn${state.direction === 'sell' ? ' is-active is-sell' : ''}" data-dir="sell">Sell (short)</button>
            </div>
          </div>

          <div class="calc-topbar-right">
            <button type="button" class="ghost-btn" id="rr-example-btn">Use ${ui.escapeHtml(inst.symbol)} example</button>
            <button type="button" class="ghost-btn" id="rr-reset-btn">${ui.RESET_SVG}<span>Reset</span></button>
          </div>
        </div>

        <div class="calc-body">
          <div class="input-grid-3">
            <div class="field">
              <label class="field-label" for="rr-entry">Entry price (${ui.escapeHtml(inst.quote)})</label>
              <div class="field-box">
                <input id="rr-entry" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.entry)}" />
              </div>
            </div>

            <div class="field">
              <label class="field-label" for="rr-stop">Stop-loss price ${ui.infoTipHtml(state.direction === 'buy' ? 'Must be below entry for a Buy.' : 'Must be above entry for a Sell.')}</label>
              <div class="field-box" id="rr-stop-box">
                <input id="rr-stop" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.stop)}" />
              </div>
            </div>

            <div class="field">
              <label class="field-label" for="rr-target">Take-profit price ${ui.infoTipHtml('Type your target or tap a ratio chip to project it from your stop.')}</label>
              <div class="field-box" id="rr-target-box">
                <input id="rr-target" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.target)}" />
              </div>
              <div class="chip-row">
                ${['1', '2', '3'].map((r) => `
                  <button type="button" class="quick-chip${state.activeRatioChip === r ? ' is-active' : ''}" data-rr-chip="${r}">1:${r}</button>
                `).join('')}
              </div>
            </div>
          </div>

          ${inst.pipOptions ? `
            <div class="extra-row">
              <div class="field">
                <span class="field-label">Broker pip convention (${ui.escapeHtml(inst.symbol)})</span>
                <div class="chip-row">
                  ${inst.pipOptions.map((opt) => {
                    const active = String(cfg.pipSize) === String(Number(opt.value));
                    return `<button type="button" class="quick-chip${active ? ' is-active' : ''}" data-rr-pipopt="${ui.escapeHtml(opt.value)}">${ui.escapeHtml(opt.label)} <span style="opacity:.75;font-weight:500;">(${ui.escapeHtml(opt.sub)})</span></button>`;
                  }).join('')}
                </div>
              </div>
            </div>
          ` : ''}

          <p class="subtle-caption" id="rr-example-note"${state.isExample ? '' : ' hidden'}>Example prices, not live quotes. Type your own levels.</p>
        </div>

        <div class="result-split" id="rr-result"></div>
        ${ui.renderAccordion('rr-calc', 'How this is calculated', '')}
      </section>
    `;

    const resultEl = mount.querySelector('#rr-result');
    const accBody = mount.querySelector('[data-accordion-body="rr-calc"]');
    const exampleNote = mount.querySelector('#rr-example-note');

    const refresh = () => {
      state.activeRatioChip = detectActiveRatioChip();
      mount.querySelectorAll('[data-rr-chip]').forEach((c) => {
        c.classList.toggle('is-active', c.getAttribute('data-rr-chip') === state.activeRatioChip);
      });
      if (exampleNote) exampleNote.hidden = !state.isExample;
      renderResult(resultEl, accBody, mount);
    };

    ui.bindAccordions(mount);

    mount.querySelector('#rr-inst-btn').addEventListener('click', (e) => {
      ui.openInstrumentPicker(e.currentTarget, state.symbol, (sym) => {
        loadExampleFor(sym, state.direction);
        render(mount);
      });
    });

    mount.querySelectorAll('[data-dir]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextDir = btn.getAttribute('data-dir');
        if (nextDir === state.direction) return;
        const entry = math.parseInputNum(state.entry);
        const stopDist = math.exactAbsSub(state.entry, state.stop);
        const targetDist = math.exactAbsSub(state.target, state.entry);
        state.direction = nextDir;
        if (Number.isFinite(entry) && stopDist && targetDist) {
          const dec = Math.max(inst.priceDecimals, math.countDecimals(state.entry), math.countDecimals(state.stop), math.countDecimals(state.target));
          if (nextDir === 'buy') {
            state.stop = Number(math.exactSub(state.entry, stopDist)).toFixed(dec);
            state.target = Number(math.exactAdd(state.entry, targetDist)).toFixed(dec);
          } else {
            state.stop = Number(math.exactAdd(state.entry, stopDist)).toFixed(dec);
            state.target = Number(math.exactSub(state.entry, targetDist)).toFixed(dec);
          }
        }
        render(mount);
      });
    });

    mount.querySelectorAll('[data-rr-pipopt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.pipSizeOverride = btn.getAttribute('data-rr-pipopt');
        render(mount);
      });
    });

    mount.querySelector('#rr-example-btn').addEventListener('click', () => {
      loadExampleFor(state.symbol, state.direction);
      render(mount);
    });

    mount.querySelector('#rr-reset-btn').addEventListener('click', () => {
      state = { ...DEFAULT_STATE };
      render(mount);
      ui.showToast('Risk/Reward Calculator reset');
    });

    mount.querySelector('#rr-entry').addEventListener('input', (e) => { state.entry = e.target.value; state.isExample = false; refresh(); });
    mount.querySelector('#rr-stop').addEventListener('input', (e) => { state.stop = e.target.value; state.isExample = false; refresh(); });

    const targetEl = mount.querySelector('#rr-target');
    targetEl.addEventListener('input', (e) => { state.target = e.target.value; state.isExample = false; refresh(); });

    mount.querySelectorAll('[data-rr-chip]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const mult = chip.getAttribute('data-rr-chip');
        const entry = math.parseInputNum(state.entry);
        const stop = math.parseInputNum(state.stop);
        if (!Number.isFinite(entry) || !Number.isFinite(stop) || entry === stop) return;
        const stopDistStr = math.exactAbsSub(state.entry, state.stop);
        const targetGapStr = math.exactMul(stopDistStr, mult);
        const dec = Math.max(inst.priceDecimals, math.countDecimals(state.entry), math.countDecimals(state.stop));
        const nextTp = state.direction === 'buy' ? math.exactAdd(state.entry, targetGapStr) : math.exactSub(state.entry, targetGapStr);
        state.target = Number(nextTp).toFixed(dec);
        targetEl.value = state.target;
        refresh();
      });
    });

    refresh();
  }

  window.TT.calculators['risk-reward'] = { render };
})();
