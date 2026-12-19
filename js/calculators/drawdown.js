/* ============================================================================
   js/calculators/drawdown.js — Tool 6: Drawdown Recovery Calculator
   ============================================================================ */
(function () {
  window.TT = window.TT || {};
  window.TT.calculators = window.TT.calculators || {};

  const { math, ui } = window.TT;

  const DEFAULT_STATE = {
    drawdown: '20',
    winRate: '50',
    avgWinR: '2',
    riskPct: '1',
  };

  let state = { ...DEFAULT_STATE };

  const TABLE_LEVELS = [5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 80, 90];

  function getActiveTool() {
    return window.TT.TOOLS.find((t) => t.id === 'drawdown');
  }

  function compute() {
    const dd = math.parseInputNum(state.drawdown);
    if (!Number.isFinite(dd) || dd <= 0 || dd >= 100) {
      return { valid: false, reason: 'Enter a drawdown percentage strictly between 0 and 100.' };
    }

    const balanceLeft = 100 - dd;
    const gainNeeded = math.exactDivNumber(math.exactMul(state.drawdown, '100'), math.exactSub('100', state.drawdown));

    const hasAllStats = state.winRate.trim() !== '' && state.avgWinR.trim() !== '' && state.riskPct.trim() !== '';
    let stats = null;

    if (hasAllStats) {
      const wrPct = math.parseInputNum(state.winRate);
      const avgWin = math.parseInputNum(state.avgWinR);
      const riskPct = math.parseInputNum(state.riskPct);

      if (Number.isFinite(wrPct) && wrPct >= 0 && wrPct <= 100 && Number.isFinite(avgWin) && avgWin >= 0 && Number.isFinite(riskPct) && riskPct > 0) {
        const wrStr = math.exactMul(state.winRate, '0.01');
        const lrStr = math.exactSub('1', wrStr);
        const expWinStr = math.exactMul(wrStr, state.avgWinR);
        const expRStr = math.exactSub(expWinStr, lrStr);
        const expR = Number(expRStr);
        const avgGainPerTradeStr = math.exactMul(expRStr, state.riskPct);
        const avgGainPerTrade = Number(avgGainPerTradeStr);

        let trades = null;
        if (expR > 0 && avgGainPerTrade > 0) {
          // Exact ceil(gainNeeded / (expR * riskPct))
          // gainNeeded = (dd * 100) / (100 - dd)
          // => numerator = dd * 100, denominator = (100 - dd) * expR * riskPct
          const numStr = math.exactMul(state.drawdown, '100');
          const denStr = math.exactMul(math.exactSub('100', state.drawdown), avgGainPerTradeStr);
          trades = math.ceilRatio(numStr, denStr);
        }

        stats = {
          wrPct,
          lrPct: 100 - wrPct,
          avgWin,
          riskPct,
          expR,
          avgGainPerTrade,
          trades,
        };
      } else {
        stats = { invalid: true };
      }
    }

    const steps = [
      {
        label: 'Balance remaining',
        math: `100% − ${math.formatClean(dd, 2)}% = ${math.formatClean(balanceLeft, 2)}%`,
      },
      {
        label: 'Gain needed to recover',
        math: `${math.formatClean(dd, 2)} ÷ (100 − ${math.formatClean(dd, 2)}) × 100 = ${math.formatClean(gainNeeded, 2)}%`,
      },
    ];

    if (stats && !stats.invalid) {
      steps.push({
        label: 'Expectancy in R',
        math: `${math.formatClean(stats.wrPct / 100, 4)} × ${math.formatClean(stats.avgWin, 2)} − ${math.formatClean(stats.lrPct / 100, 4)} × 1 = ${math.formatClean(stats.expR, 4)}R`,
      });
      steps.push({
        label: 'Average gain per trade',
        math: `${math.formatClean(stats.expR, 4)}R × ${math.formatClean(stats.riskPct, 2)}% = ${math.formatClean(stats.avgGainPerTrade, 4)}% of recovery balance`,
      });
      steps.push({
        label: 'Estimated trades (rounded up)',
        math: stats.trades !== null
          ? `ceil(${math.formatClean(gainNeeded, 2)}% ÷ ${math.formatClean(stats.avgGainPerTrade, 4)}%) = ${stats.trades} trades`
          : 'No finite estimate (expectancy ≤ 0R)',
      });
    }

    return { valid: true, dd, balanceLeft, gainNeeded, stats, steps };
  }

  function renderTableHtml(currentDd) {
    const maxLog = Math.log10(901);
    const rows = TABLE_LEVELS.map((loss) => {
      const gain = (loss / (100 - loss)) * 100;
      const isCurrent = Math.abs(loss - currentDd) < 0.001;
      const widthPct = Math.min(100, Math.max(4, (Math.log10(gain + 1) / maxLog) * 100));
      const severe = loss >= 50 ? ' is-severe' : '';
      return `
        <tr class="${isCurrent ? 'is-current' : ''}">
          <td>-${loss}%</td>
          <td>${100 - loss}%</td>
          <td>+${math.formatNumber(gain, gain >= 10 ? 0 : 1)}%</td>
          <td style="width:36%;">
            <span class="dd-mini-bar${severe}" style="width:${widthPct.toFixed(1)}%;"></span>
          </td>
        </tr>
      `;
    }).join('');

    return `
      <table class="dd-table" aria-label="Drawdown loss versus recovery gain required">
        <thead>
          <tr>
            <th>Drawdown</th>
            <th>Balance left</th>
            <th>Gain needed</th>
            <th>Recovery curve</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  }

  function renderResult(container, tableBody, calcBody, mount) {
    const res = compute();
    const ddBox = mount.querySelector('#dd-box');
    if (ddBox) ddBox.classList.remove('is-invalid');

    if (!res.valid) {
      if (ddBox) ddBox.classList.add('is-invalid');
      container.innerHTML = `
        <div class="result-hero" style="grid-column:1 / -1;border-right:0;">
          <div class="result-label-row">Gain needed to recover <span class="pill-tag pill-red">Invalid value</span></div>
          <div class="notice-bar notice-red" style="margin-top:12px;">${ui.escapeHtml(res.reason)}</div>
        </div>
      `;
      tableBody.innerHTML = renderTableHtml(-1);
      calcBody.innerHTML = `<div class="formula-steps"><div class="formula-line"><span class="formula-line-label">${ui.escapeHtml(res.reason)}</span></div></div>`;
      return;
    }

    const gainText = `${math.formatClean(res.gainNeeded, 2)}%`;
    const ddText = `${math.formatClean(res.dd, 2)}%`;
    const leftText = `${math.formatClean(res.balanceLeft, 2)}%`;

    let tradesMetricHtml = `<span class="metric-val" style="color:var(--text-muted);">—</span><span class="metric-sub">add stats above</span>`;
    let expMetricHtml = `<span class="metric-val" style="color:var(--text-muted);">—</span>`;
    let negNotice = '';

    if (res.stats && !res.stats.invalid) {
      const expCls = res.stats.expR > 0 ? ' is-positive' : res.stats.expR < 0 ? ' is-negative' : ' is-amber';
      expMetricHtml = `<span class="metric-val${expCls}">${math.formatClean(res.stats.expR, 3)}R</span><span class="metric-sub">per trade</span>`;
      if (res.stats.trades !== null) {
        tradesMetricHtml = `<span class="metric-val">${res.stats.trades.toLocaleString('en-US')} ${res.stats.trades === 1 ? 'trade' : 'trades'}</span>`;
      } else {
        tradesMetricHtml = `<span class="metric-val is-negative">No finite estimate</span>`;
        negNotice = `<div class="notice-bar notice-amber">Expectancy is ${math.formatClean(res.stats.expR, 3)}R (zero or negative). Improve win rate or average win R to get a finite recovery estimate.</div>`;
      }
    } else if (res.stats && res.stats.invalid) {
      tradesMetricHtml = `<span class="metric-val is-amber">Check stats</span>`;
    }

    container.innerHTML = `
      <div class="result-hero">
        <div class="result-label-row">Gain needed to recover</div>
        <div class="result-big">${gainText}</div>
        <p class="result-caption">A ${ddText} drawdown leaves ${leftText} of the peak, which must grow by ${gainText} to get back to it</p>
        ${negNotice}
      </div>

      <div class="result-metrics">
        <div class="metric-row">
          <span class="metric-key">Balance left ${ui.infoTipHtml('Percentage of peak balance remaining after the drawdown.')}</span>
          <span class="metric-val-group"><span class="metric-val">${leftText}</span><span class="metric-sub">of the peak</span></span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Estimated trades ${ui.infoTipHtml('Average trades required using fixed % risk from the recovery starting balance, rounded up.')}</span>
          <span class="metric-val-group">${tradesMetricHtml}</span>
        </div>
        <div class="metric-row">
          <span class="metric-key">Expectancy ${ui.infoTipHtml('Average result per trade in R: Win rate × Avg win − Loss rate × 1.')}</span>
          <span class="metric-val-group">${expMetricHtml}</span>
        </div>
      </div>
    `;

    tableBody.innerHTML = renderTableHtml(res.dd);
    calcBody.innerHTML = `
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

    mount.innerHTML = `
      ${ui.renderToolHeader(tool)}
      <section class="calc-card surface-3d">
        <div class="calc-body">
          <div class="input-grid-single">
            <div class="field">
              <label class="field-label" for="dd-input">Drawdown from peak ${ui.infoTipHtml('How far your balance has dropped below its all-time high.')}</label>
              <div class="field-box" id="dd-box">
                <input id="dd-input" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.drawdown)}" placeholder="20" />
                <span class="field-suffix">%</span>
              </div>
              <div class="chip-row">
                ${['10', '20', '30', '50'].map((v) => `
                  <button type="button" class="quick-chip${state.drawdown === v ? ' is-active' : ''}" data-dd-chip="${v}">${v}%</button>
                `).join('')}
              </div>
            </div>
          </div>

          <div class="extra-row">
            <div class="section-subhead">
              <span>Trades to recover</span>
              <span class="pill-tag pill-muted">Optional</span>
            </div>

            <div class="input-grid-3">
              <div class="field">
                <label class="field-label" for="dd-wr">Win rate ${ui.infoTipHtml('Share of trades that finish in profit (0–100%).')}</label>
                <div class="field-box">
                  <input id="dd-wr" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.winRate)}" placeholder="50" />
                  <span class="field-suffix">%</span>
                </div>
              </div>

              <div class="field">
                <label class="field-label" for="dd-winr">Average winning trade ${ui.infoTipHtml('Average winner expressed as a multiple of 1R risk.')}</label>
                <div class="field-box">
                  <input id="dd-winr" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.avgWinR)}" placeholder="2" />
                  <span class="field-suffix">R</span>
                </div>
              </div>

              <div class="field">
                <label class="field-label" for="dd-risk">Risk per trade ${ui.infoTipHtml('Fixed percentage of the recovery starting balance risked per trade.')}</label>
                <div class="field-box">
                  <input id="dd-risk" class="field-input" type="text" inputmode="decimal" value="${ui.escapeHtml(state.riskPct)}" placeholder="1" />
                  <span class="field-suffix">%</span>
                </div>
              </div>
            </div>

            <div class="action-bar-inline">
              <button type="button" class="secondary-btn" id="dd-clear-stats">Clear statistics</button>
              <button type="button" class="ghost-btn" id="dd-reset-btn">${ui.RESET_SVG}<span>Reset</span></button>
            </div>
          </div>
        </div>

        <div class="result-split" id="dd-result"></div>
        ${ui.renderAccordion('dd-table', 'Loss and the gain that undoes it', '')}
        ${ui.renderAccordion('dd-calc', 'How this is calculated', '')}
      </section>
    `;

    const resultEl = mount.querySelector('#dd-result');
    const tableBody = mount.querySelector('[data-accordion-body="dd-table"]');
    const calcBody = mount.querySelector('[data-accordion-body="dd-calc"]');

    const refresh = () => renderResult(resultEl, tableBody, calcBody, mount);

    ui.bindAccordions(mount);

    const ddInput = mount.querySelector('#dd-input');
    ddInput.addEventListener('input', (e) => {
      state.drawdown = e.target.value;
      mount.querySelectorAll('[data-dd-chip]').forEach((c) => {
        c.classList.toggle('is-active', c.getAttribute('data-dd-chip') === state.drawdown.trim());
      });
      refresh();
    });

    mount.querySelectorAll('[data-dd-chip]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const v = chip.getAttribute('data-dd-chip');
        state.drawdown = v;
        ddInput.value = v;
        mount.querySelectorAll('[data-dd-chip]').forEach((c) => c.classList.toggle('is-active', c === chip));
        refresh();
      });
    });

    mount.querySelector('#dd-wr').addEventListener('input', (e) => { state.winRate = e.target.value; refresh(); });
    mount.querySelector('#dd-winr').addEventListener('input', (e) => { state.avgWinR = e.target.value; refresh(); });
    mount.querySelector('#dd-risk').addEventListener('input', (e) => { state.riskPct = e.target.value; refresh(); });

    mount.querySelector('#dd-clear-stats').addEventListener('click', () => {
      state.winRate = '';
      state.avgWinR = '';
      state.riskPct = '';
      mount.querySelector('#dd-wr').value = '';
      mount.querySelector('#dd-winr').value = '';
      mount.querySelector('#dd-risk').value = '';
      refresh();
    });

    mount.querySelector('#dd-reset-btn').addEventListener('click', () => {
      state = { ...DEFAULT_STATE };
      render(mount);
      ui.showToast('Drawdown Recovery Calculator reset');
    });

    refresh();
  }

  window.TT.calculators['drawdown'] = { render };
})();
