/* ============================================================================
   js/calculators/profit-loss.js — Tool 5: Profit/Loss Calculator
   ============================================================================ */
(function () {
  window.TT = window.TT || {};
  window.TT.calculators = window.TT.calculators || {};

  const { math, fx, ui, getInstrument, renderInstrumentIcon } = window.TT;

  const DEFAULT_STATE = {
    symbol: 'EURUSD',
    accountCurrency: 'USD',
    direction: 'buy',
    lots: '1.00',
    entry: '1.08500',
    exit: '1.08900',
    commission: '0',
    swap: '0',
    convPrice: '',
    isExamplePrices: true,
  };

  let state = { ...DEFAULT_STATE };

  function getActiveTool() {
    return window.TT.TOOLS.find((t) => t.id === 'profit-loss');
  }

  function loadExampleFor(symbol, direction = state.direction) {
    const inst = getInstrument(symbol);
    state.symbol = inst.symbol;
    state.direction = direction;
    state.entry = inst.exampleEntry;
    const gap = math.exactAbsSub(inst.exampleTarget, inst.exampleEntry);
    state.exit = direction === 'buy'
      ? Number(math.exactAdd(inst.exampleEntry, gap)).toFixed(inst.priceDecimals)
      : Number(math.exactSub(inst.exampleEntry, gap)).toFixed(inst.priceDecimals);
    state.convPrice = '';
    state.isExamplePrices = true;
  }

  function compute() {
    const inst = getInstrument(state.symbol);
    const lots = math.parseInputNum(state.lots);
    const entry = math.parseInputNum(state.entry);
    const exit = math.parseInputNum(state.exit);
    const commission = state.commission.trim() === '' ? 0 : math.parseInputNum(state.commission);
    const swap = state.swap.trim() === '' ? 0 : math.parseInputNum(state.swap);

    if (!Number.isFinite(lots) || lots <= 0) {
      return { valid: false, reason: 'Enter a positive lot size.' };
    }
    if (!Number.isFinite(entry) || !Number.isFinite(exit) || exit <= 0 || entry <= 0) {
      return { valid: false, reason: 'Enter valid positive entry and exit prices.' };
    }
    if (!Number.isFinite(commission) || !Number.isFinite(swap)) {
      return { valid: false, reason: 'Commission and swap must be valid numbers in your account currency.' };
    }

    // Exact decimal subtraction from typed digits
    const moveStr = state.direction === 'buy'
      ? math.exactSub(state.exit, state.entry)
      : math.exactSub(state.entry, state.exit);
    const moveNum = Number(moveStr);
    const pips = math.exactDivNumber(moveStr, String(inst.pipSize));
    const positionUnits = lots * inst.unitsPerLot;
    const grossQuote = Number(math.exactMul(moveStr, String(positionUnits)));

    // When account currency is the instrument's base currency, EXIT price does the conversion!
    const convSpec = fx.resolveConversion(inst.quote, state.accountCurrency, inst, true);
    let rate = 1;
    let isExampleConv = false;
    let convDesc = `1 (${inst.quote} matches ${state.accountCurrency})`;

    if (convSpec.mode === 'instrument') {
      rate = exit;
      convDesc = `1 ÷ ${state.exit} (exit price converts ${inst.quote} → ${state.accountCurrency})`;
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

    const grossAccount = fx.applyConversion(grossQuote, convSpec, rate);
    const netAccount = grossAccount - commission + swap;

    const signPips = pips > 0 ? '+' : '';
    const moveFormatted = (moveNum > 0 ? '+' : '') + math.trimDecimalString(moveStr);

    const steps = [
      {
        label: state.direction === 'buy' ? 'Price move (Exit − Entry)' : 'Price move (Entry − Exit)',
        math: state.direction === 'buy'
          ? `${state.exit} − ${state.entry} = ${moveFormatted} (${signPips}${math.formatNumber(pips, 1, 1)} pips)`
          : `${state.entry} − ${state.exit} = ${moveFormatted} (${signPips}${math.formatNumber(pips, 1, 1)} pips)`,
      },
      {
        label: 'Gross result (quote currency)',
        math: `${moveFormatted} × ${math.formatNumber(lots, 2, 2)} × ${math.formatNumber(inst.unitsPerLot, 0)} = ${grossQuote > 0 ? '+' : ''}${math.formatNumber(grossQuote, 2, 2)} ${inst.quote}`,
      },
      {
        label: 'Conversion rate',
        math: convDesc,
      },
      {
        label: `Gross (${state.accountCurrency})`,
        math: math.formatMoney(grossAccount, state.accountCurrency, { showPlus: true }),
      },
      {
        label: 'Net (Gross − Commission + Swap)',
        math: `${math.formatMoney(grossAccount, state.accountCurrency, { showPlus: true })} − ${math.formatMoney(commission, state.accountCurrency)} + (${math.formatMoney(swap, state.accountCurrency, { showPlus: true })}) = ${math.formatMoney(netAccount, state.accountCurrency, { showPlus: true })}`,
      },
    ];

    return {
      valid: true,
      inst,
      lots,
      moveStr,
      moveFormatted,
      pips,
      positionUnits,
      grossAccount,
      commission,
      swap,
      netAccount,
      convSpec,
      rate,
      isExampleConv,
      steps,
    };
  }

  function renderResult(container, accBody) {
    const res = compute();
    if (!res.valid) {
      container.innerHTML = `
        <div class="result-hero" style="grid-column:1 / -1;border-right:0;">
          <div class="result-label-row">Net profit / loss <span class="pill-tag pill-red">Check input</span></div>
          <div class="notice-bar notice-red" style="margin-top:12px;">${ui.escapeHtml(res.reason)}</div>
        </div>
      `;
      accBody.innerHTML = `<div class="formula-steps"><div class="formula-line"><span class="formula-line-label">${ui.escapeHtml(res.reason)}</span></div></div>`;
      return;
    }

    const cls = res.netAccount > 0 ? ' is-positive' : res.netAccount < 0 ? ' is-negative' : '';
    const gCls = res.grossAccount > 0 ? ' is-positive' : res.grossAccount < 0 ? ' is-negative' : '';
    const badges = [];
    if (state.isExamplePrices) badges.push(`<span class="pill-tag pill-amber">Example prices</span>`);
    if (res.isExampleConv) badges.push(`<span class="pill-tag pill-amber">Example rate</span>`);

    const dirLabel = state.direction === 'buy' ? 'Buy' : 'Sell';
    const lotLabel = res.lots === 1 ? '1.00 lot' : `${math.formatNumber(res.lots, 2, 2)} lots`;
    const pipSign = res.pips > 0 ? '+' : '';

    container.innerHTML = `
      <div class="result-hero">
        <div class="result-label-row">
          <span>Net profit / loss</span>
          ${badges.join('')}
        </div>
        <div class="result-big${cls}">${math.formatMoney(res.netAccount, state.accountCurrency, { showPlus: true })}</div>
        <p class="result-caption">${dirLabel} ${ui.escapeHtml(lotLabel)} of ${ui.escapeHtml(res.inst.symbol)} · ${pipSign}${math.formatNumber(res.pips, 1, 1)} pips</p>
        ${res.isExampleConv ? `<div class="notice-bar notice-amber">Using example rate ${ui.escapeHtml(res.convSpec.slash)} = ${math.formatClean(res.rate, res.convSpec.decimals)}. Enter the live price above for an exact figure.</div>` : ''}
      </div>

      <div class="result-metrics">
        <div class="metric-row">
          <span class="metric-key">Price move</span>
          <span class="metric-val-group">
            <span class="metric-val${gCls}">${pipSign}${math.formatNumber(res.pips, 1, 1)} pips</span>
            <span class="metric-sub">${ui.escapeHtml(res.moveFormatted)}</span>
          </span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Gross result ${ui.infoTipHtml('Profit or loss before commission and swap.')}</span>
          <span class="metric-val-group"><span class="metric-val${gCls}">${math.formatMoney(res.grossAccount, state.accountCurrency, { showPlus: true })}</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Commission ${ui.infoTipHtml('Subtracted from gross result.')}</span>
          <span class="metric-val-group"><span class="metric-val">${res.commission === 0 ? math.formatMoney(0, state.accountCurrency) : math.formatMoney(-res.commission, state.accountCurrency)}</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Swap ${ui.infoTipHtml('Added to gross result (enter a negative value for rollover fees).')}</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatMoney(res.swap, state.accountCurrency, { showPlus: res.swap !== 0 })}</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Position units</span>
          <span class="metric-val-group"><span class="metric-val">${math.formatNumber(res.positionUnits, res.inst.assetClass === 'crypto' ? 4 : 0)} ${ui.escapeHtml(res.inst.unitLabel)}</span></span>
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
    const cur = window.TT.CURRENCIES[state.accountCurrency] || { symbol: '$' };
    const convSpec = fx.resolveConversion(inst.quote, state.accountCurrency, inst, true);

    mount.innerHTML = `
      ${ui.renderToolHeader(tool)}
      <section class="calc-card surface-3d">
        <div class="calc-topbar">
          <div class="calc-topbar-left">
            <button type="button" class="picker-trigger" id="pl-inst-btn" aria-haspopup="dialog" aria-expanded="false">
              ${renderInstrumentIcon(inst.symbol, 22)}
              <span>${ui.escapeHtml(inst.symbol)}</span>
              ${ui.CHEVRON_SVG}
            </button>

            <button type="button" class="picker-trigger" id="pl-cur-btn" aria-haspopup="listbox" aria-expanded="false">
              <span class="picker-muted-label">Account</span>
              <span>${ui.escapeHtml(state.accountCurrency)}</span>
              ${ui.CHEVRON_SVG}
            </button>

            <div class="segmented" role="group" aria-label="Trade direction">
              <button type="button" class="seg-btn${state.direction === 'buy' ? ' is-active is-buy' : ''}" data-pl-dir="buy">Buy (long)</button>
              <button type="button" class="seg-btn${state.direction === 'sell' ? ' is-active is-sell' : ''}" data-pl-dir="sell">Sell (short)</button>
            </div>
          </div>

          <div class="calc-topbar-right">
            <button type="button" class="ghost-btn" id="pl-example-btn">Use ${ui.escapeHtml(inst.symbol)} example</button>
            <button type="button" class="ghost-btn" id="pl-reset-btn">${ui.RESET_SVG}<span>Reset</span></button>
          </div>
        </div>

        <div class="calc-body">
          <div class="input-grid-3">
            <div class="field">
              <label class="field-label" for="pl-entry">Entry price</label>
              <div class="field-box">
                <input id="pl-entry" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.entry)}" />
              </div>
            </div>

            <div class="field">
              <label class="field-label" for="pl-exit">Exit price</label>
              <div class="field-box">
                <input id="pl-exit" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.exit)}" />
              </div>
            </div>

            <div class="field">
              <label class="field-label" for="pl-lots">Lot size</label>
              <div class="field-box">
                <input id="pl-lots" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.lots)}" />
                <span class="field-suffix">lots</span>
              </div>
              <div class="chip-row">
                ${['0.01', '0.10', '0.50', '1.00'].map((v) => `
                  <button type="button" class="quick-chip${state.lots === v ? ' is-active' : ''}" data-pl-lot="${v}">${v}</button>
                `).join('')}
              </div>
            </div>
          </div>

          <div class="input-grid-3 extra-row">
            <div class="field">
              <label class="field-label" for="pl-comm">Commission ${ui.infoTipHtml(`Total round-turn commission in ${state.accountCurrency}. Subtracted from gross P/L.`)}</label>
              <div class="field-box">
                <span class="field-prefix">${ui.escapeHtml(cur.symbol.trim())}</span>
                <input id="pl-comm" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.commission)}" placeholder="0.00" />
              </div>
            </div>

            <div class="field">
              <label class="field-label" for="pl-swap">Swap ${ui.infoTipHtml(`Rollover interest in ${state.accountCurrency}. Added to gross P/L — use a minus sign for swap charges.`)}</label>
              <div class="field-box">
                <span class="field-prefix">${ui.escapeHtml(cur.symbol.trim())}</span>
                <input id="pl-swap" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.swap)}" placeholder="0.00" />
              </div>
            </div>

            ${convSpec.mode === 'external' ? `
              <div class="field">
                <label class="field-label" for="pl-conv">Conversion (${ui.escapeHtml(convSpec.slash)})</label>
                <div class="field-box">
                  <input id="pl-conv" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.convPrice)}" placeholder="${convSpec.estimateRate} (example)" />
                </div>
              </div>
            ` : `<div></div>`}
          </div>

          ${convSpec.mode === 'instrument' ? `
            <p class="subtle-caption">Account currency (${ui.escapeHtml(state.accountCurrency)}) matches the pair's base currency, so the exit price converts the result automatically.</p>
          ` : ''}

          <p class="subtle-caption" id="pl-example-note"${state.isExamplePrices ? '' : ' hidden'}>Example prices shown, not live quotes. Type your own fills to calculate exact P/L.</p>
        </div>

        <div class="result-split" id="pl-result"></div>
        ${ui.renderAccordion('pl-calc', 'How this is calculated', '')}
      </section>
    `;

    const resultEl = mount.querySelector('#pl-result');
    const accBody = mount.querySelector('[data-accordion-body="pl-calc"]');
    const exampleNote = mount.querySelector('#pl-example-note');

    const refresh = () => {
      if (exampleNote) exampleNote.hidden = !state.isExamplePrices;
      renderResult(resultEl, accBody);
    };

    ui.bindAccordions(mount);

    mount.querySelector('#pl-inst-btn').addEventListener('click', (e) => {
      ui.openInstrumentPicker(e.currentTarget, state.symbol, (sym) => {
        loadExampleFor(sym, state.direction);
        render(mount);
      });
    });

    mount.querySelector('#pl-cur-btn').addEventListener('click', (e) => {
      ui.openCurrencyPicker(e.currentTarget, state.accountCurrency, (code) => {
        state.accountCurrency = code;
        state.convPrice = '';
        if (window.TT.savePref) window.TT.savePref('accountCurrency', code);
        render(mount);
      });
    });

    mount.querySelectorAll('[data-pl-dir]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextDir = btn.getAttribute('data-pl-dir');
        if (nextDir === state.direction) return;
        state.direction = nextDir;
        render(mount);
      });
    });

    mount.querySelector('#pl-example-btn').addEventListener('click', () => {
      loadExampleFor(state.symbol, state.direction);
      render(mount);
    });

    mount.querySelector('#pl-reset-btn').addEventListener('click', () => {
      state = { ...DEFAULT_STATE };
      render(mount);
      ui.showToast('Profit/Loss Calculator reset');
    });

    mount.querySelector('#pl-entry').addEventListener('input', (e) => {
      state.entry = e.target.value;
      state.isExamplePrices = false;
      refresh();
    });

    mount.querySelector('#pl-exit').addEventListener('input', (e) => {
      state.exit = e.target.value;
      state.isExamplePrices = false;
      refresh();
    });

    const lotsEl = mount.querySelector('#pl-lots');
    lotsEl.addEventListener('input', (e) => {
      state.lots = e.target.value;
      mount.querySelectorAll('[data-pl-lot]').forEach((c) => c.classList.toggle('is-active', c.getAttribute('data-pl-lot') === state.lots.trim()));
      refresh();
    });
    mount.querySelectorAll('[data-pl-lot]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const v = chip.getAttribute('data-pl-lot');
        state.lots = v;
        lotsEl.value = v;
        mount.querySelectorAll('[data-pl-lot]').forEach((c) => c.classList.toggle('is-active', c === chip));
        refresh();
      });
    });

    mount.querySelector('#pl-comm').addEventListener('input', (e) => { state.commission = e.target.value; refresh(); });
    mount.querySelector('#pl-swap').addEventListener('input', (e) => { state.swap = e.target.value; refresh(); });

    const convEl = mount.querySelector('#pl-conv');
    if (convEl) convEl.addEventListener('input', (e) => { state.convPrice = e.target.value; refresh(); });

    refresh();
  }

  window.TT.calculators['profit-loss'] = { render };
})();
