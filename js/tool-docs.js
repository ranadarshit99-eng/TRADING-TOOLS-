/* ============================================================================
   js/tool-docs.js — Tool Registry, SVG Icons & Exact "How it works" Guides
   ============================================================================ */
(function () {
  window.TT = window.TT || {};

  const ICONS = {
    'position-size': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2.5"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="11" x2="10" y2="11"/><line x1="14" y1="11" x2="16" y2="11"/><line x1="8" y1="15" x2="10" y2="15"/><line x1="14" y1="15" x2="16" y2="15"/><line x1="8" y1="18.5" x2="16" y2="18.5"/></svg>`,
    'pip-value': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="2.5" x2="12" y2="21.5"/><path d="M17 6.5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>`,
    'risk-reward': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18"/><path d="M5 7h14"/><path d="M5 7l-2.5 6a2.5 2.5 0 0 0 5 0L5 7z"/><path d="M19 7l-2.5 6a2.5 2.5 0 0 0 5 0L19 7z"/><path d="M8 21h8"/></svg>`,
    'margin': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-2"/><path d="M3 7h18v10H3"/><rect x="15" y="10" width="6" height="4" rx="1"/></svg>`,
    'profit-loss': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M7 20V4"/><path d="m3 8 4-4 4 4"/><path d="M17 4v16"/><path d="m13 16 4 4 4-4"/></svg>`,
    'drawdown': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 17 13.5 8.5 8.5 13.5 2 7"/><polyline points="16 17 22 17 22 11"/></svg>`,
    'market-hours': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><polyline points="12 6.5 12 12 16 14"/></svg>`,
  };

  const TOOLS = [
    {
      id: 'position-size',
      group: 'plan',
      title: 'Position Size Calculator',
      hubDesc: 'Size a trade so a loss stays within your risk',
      subtitle: 'The trade size that keeps a loss at your stop within the risk you choose.',
    },
    {
      id: 'pip-value',
      group: 'plan',
      title: 'Pip Value Calculator',
      hubDesc: 'What one pip is worth at your lot size',
      subtitle: 'How much money one pip of price movement is worth for your lot size, in your account currency.',
    },
    {
      id: 'risk-reward',
      group: 'plan',
      title: 'Risk/Reward Calculator',
      hubDesc: 'Compare your target with your stop',
      subtitle: 'How far your target is compared with your stop, and the win rate you need to break even.',
    },
    {
      id: 'margin',
      group: 'plan',
      title: 'Margin Calculator',
      hubDesc: 'The collateral a position needs at your leverage',
      subtitle: 'How much of your balance the broker sets aside as collateral to open a position at your leverage.',
    },
    {
      id: 'profit-loss',
      group: 'plan',
      title: 'Profit/Loss Calculator',
      hubDesc: "A trade's result after commission and swap",
      subtitle: 'What a trade made or lost in your account currency, from its entry, exit and lot size.',
    },
    {
      id: 'drawdown',
      group: 'risk',
      title: 'Drawdown Recovery Calculator',
      hubDesc: 'The gain needed to get back to your peak',
      subtitle: 'The gain you need to get back to your account peak after a loss.',
    },
    {
      id: 'market-hours',
      group: 'market',
      title: 'Forex Market Hours',
      hubDesc: 'Live trading sessions and the best times to trade',
      subtitle: 'Track trading sessions across the globe in real-time',
      isLive: true,
    },
  ];

  const TOOL_DOCS = {
    'position-size': {
      title: 'How the Position Size Calculator works',
      subtitle: 'Tells you how big a trade can be so that hitting your stop-loss costs no more than the share of your balance you chose.',
      formulas: [
        'Risk budget = Balance × Risk % ÷ 100',
        'Lots = Risk budget ÷ (Stop distance × Pip value per lot)',
        'Crypto: Coins = Risk budget ÷ |Entry price − Stop-loss price|',
      ],
      steps: [
        'Your balance and risk % give the risk budget: the most you accept losing on this trade.',
        'The stop distance times the pip value per lot is what one full lot loses if the stop is hit.',
        "The budget divided by that loss is the lot size. It is rounded down to the 0.01 lot step (or the coin's step), never up, so the loss at the stop stays within your budget.",
        'If even the smallest size would lose more than the budget, the answer is 0 with a warning.',
      ],
      exampleTitle: 'Example: XAUUSD, $10,000 balance, 1% risk, 20-pip stop',
      exampleLines: [
        'Risk budget = $10,000 × 1 ÷ 100 = $100.00',
        'One lot loses 20 × $10.00 = $200.00 at the stop',
        'Lots = $100.00 ÷ $200.00 = 0.50 lots, losing $100.00 at the stop',
      ],
      notes: [
        'Accounts are in USD.',
        'Pairs quoted in USD (EURUSD, GBPUSD, AUDUSD, NZDUSD) are worth $10 per pip per lot. Gold is $10 per 0.10 move and silver $50 per 0.01 move, on standard 100 oz and 5,000 oz lots.',
        'For pairs quoted in another currency (USDJPY, EURGBP, USDCAD and so on) the pip value depends on an exchange rate. Type the price the tool asks for and it is worked out exactly; left blank, a rough estimate is used and the answer is tagged as an estimate.',
        "Indices assume $1 per point per lot. Index contracts differ between brokers, so switch on your broker's point value if yours is different.",
        'Spread, commission, swap and slippage are not included, so a real loss can be slightly larger.',
      ],
    },
    'pip-value': {
      title: 'How the Pip Value Calculator works',
      subtitle: 'Tells you how much money one pip of price movement is worth for your lot size, in your account currency.',
      formulas: [
        'Pip value = Lots × Units per lot × Pip size × Conversion rate',
      ],
      steps: [
        'Units per lot is the contract size: 100,000 for forex, 100 oz for gold and 5,000 oz for silver.',
        "Units times the pip size is one pip's value in the pair's quote currency, the second currency in its name.",
        'If your account is in another currency, that amount is converted with the pair price you type. The tool names the pair to look up, and divides instead of multiplying when that pair is quoted the other way round.',
        'The 10-pip figure is ten times the pip value.',
      ],
      exampleTitle: 'Example: 1.00 lot of EURUSD, USD account',
      exampleLines: [
        '1.00 × 100,000 × 0.0001 × 1 = $10.00 per pip',
        'A 10-pip move is $100.00',
      ],
      notes: [
        'A pip is 0.0001 for most pairs, 0.01 for JPY pairs and silver, and 0.10 for gold. Some brokers count gold in 0.01 steps; that move is worth a tenth of this value.',
        'No live prices are used. A conversion price is the one you type, so the answer is as current as that price.',
        'Metal contract sizes can differ between brokers.',
        'The value is before spread, commission and swap.',
      ],
    },
    'risk-reward': {
      title: 'How the Risk/Reward Calculator works',
      subtitle: 'Compares how far your target is from entry with how far your stop is, and shows the win rate you need just to break even.',
      formulas: [
        'Ratio = Target distance ÷ Stop distance, shown as 1 : x',
        'Break-even win rate = Stop distance ÷ (Stop distance + Target distance)',
      ],
      steps: [
        'Stop distance is the gap between entry and stop-loss; target distance is the gap between entry and take-profit. Both are subtracted exactly from what you type.',
        'Each distance divided by the pip size gives pips.',
        'Target distance divided by stop distance is the reward for each 1 of risk.',
        'The break-even win rate is the share of trades that must win for wins and losses to cancel out, which is 1 ÷ (1 + ratio).',
      ],
      exampleTitle: 'Example: Buy EURUSD at 1.08500, stop 1.08300, target 1.08900',
      exampleLines: [
        'Stop distance = 0.00200 = 20.0 pips',
        'Target distance = 0.00400 = 40.0 pips',
        'Ratio = 40.0 ÷ 20.0 = 1 : 2',
        'Break-even win rate = 20 ÷ (20 + 40) = 33.33%',
      ],
      notes: [
        'For a Buy the stop must be below entry and the target above; for a Sell the reverse.',
        'The prices shown at first are examples, not live quotes. The answer is tagged "Example prices" until you type your own levels.',
        'It says nothing about how likely the target is to be hit and has no money amounts. Use the Position Size Calculator for the trade size.',
        'Spread, commission and slippage are not included.',
      ],
    },
    'margin': {
      title: 'How the Margin Calculator works',
      subtitle: 'Tells you how much of your balance the broker sets aside as collateral to open a position at your leverage.',
      formulas: [
        'Margin = Lots × Units per lot × Price × Conversion rate ÷ Leverage',
      ],
      steps: [
        'Lots times units per lot times the price is the full value of the position in the quote currency.',
        "That value is converted into your account currency. When your account is in the pair's first currency the instrument's own price does the conversion; otherwise the tool asks for one more pair price.",
        "Dividing by the leverage gives the margin. At 1 : 30 you put up one thirtieth of the position's value, a margin rate of 3.33%.",
      ],
      exampleTitle: 'Example: 1.00 lot of EURUSD at 1.08500, leverage 1 : 30, USD account',
      exampleLines: [
        'Position value = 1.00 × 100,000 × 1.08500 = $108,500.00',
        'Margin = $108,500.00 ÷ 30 = $3,616.67',
      ],
      notes: [
        'The price field opens with an example price, not a live quote. The answer is tagged "Example price" until you type the current price from your chart.',
        'Margin is set aside, not spent. What you can lose depends on your lot size and how far price moves against you.',
        'Brokers can use lower leverage for some instruments, tiered margin for large positions and higher margin around news or weekends. Your order ticket has the final figure.',
        'Leverage is typed as the x in 1 : x, from 1 to 3,000.',
      ],
    },
    'profit-loss': {
      title: 'How the Profit/Loss Calculator works',
      subtitle: 'Tells you what a trade made or lost in your account currency, from its entry, exit and lot size, after commission and swap.',
      formulas: [
        'Gross = (Exit − Entry) × Lots × Units per lot × Conversion rate',
        'A Sell uses (Entry − Exit)',
        'Net = Gross − Commission + Swap',
      ],
      steps: [
        'The price move is exit minus entry for a Buy and entry minus exit for a Sell, subtracted exactly from the digits you type.',
        "The move times the position's units is the result in the quote currency.",
        "It is converted into your account currency with the pair price you type. When your account is in the pair's first currency, the exit price does the conversion.",
        'Commission is taken off and swap is added (swap can be negative) to give the net result. Pips are the price move divided by the pip size.',
      ],
      exampleTitle: 'Example: Buy 1.00 lot of EURUSD at 1.08500, exit at 1.08900, USD account',
      exampleLines: [
        'Move = 1.08900 − 1.08500 = 0.00400, which is +40.0 pips',
        'Gross = 0.00400 × 1.00 × 100,000 = +$400.00',
        'Net = $400.00 − $0.00 commission + $0.00 swap = +$400.00',
      ],
      notes: [
        'Entry and exit open with example prices, not live quotes. The answer is tagged "Example prices" until you type your own fills.',
        'Spread is included only as far as it is in the entry and exit prices you type.',
        'Commission and swap must already be in your account currency.',
        'One entry and one exit. Partial closes are not modelled.',
      ],
    },
    'drawdown': {
      title: 'How the Drawdown Recovery Calculator works',
      subtitle: 'Shows the gain you need to get back to your peak after a drawdown, and roughly how many trades that takes at your win rate.',
      formulas: [
        'Gain needed % = Drawdown ÷ (100 − Drawdown) × 100',
        'Expectancy in R = Win rate × Average win − Loss rate × 1',
        'Trades = Gain needed ÷ (Expectancy × Risk per trade), rounded up',
      ],
      steps: [
        'After a drawdown you have less to grow from, so the gain needed is always larger than the loss: a 50% loss needs a 100% gain.',
        'Expectancy is the average result of one trade in R, where 1R is the amount you risk. Every loss counts as 1R.',
        'Expectancy times your risk per trade is the average gain per trade, as a percentage of the balance you are recovering from.',
        'The gain needed divided by that average, rounded up, is the estimated number of trades.',
      ],
      exampleTitle: 'Example: 20% drawdown, 50% win rate, average win 2R, 1% risk',
      exampleLines: [
        'Gain needed = 20 ÷ (100 − 20) × 100 = 25%',
        'Expectancy = 0.5 × 2 − 0.5 × 1 = 0.5R',
        'Trades = 25% ÷ (0.5 × 1%) = 50 trades',
      ],
      notes: [
        'The win rate, average win and risk are figures you type. Nothing is read from your account.',
        'Risk is taken as a fixed amount, a percentage of the balance when recovery starts, not re-sized after each trade.',
        'The trade count is an average. Real trades come in streaks, so it is not a deadline or a forecast. With zero or negative expectancy there is no finite estimate.',
        'Fees and break-even trades are not included.',
      ],
    },
    'market-hours': {
      title: 'How Forex Market Hours works',
      subtitle: 'Shows which forex sessions are open right now, where they overlap, and how busy the market usually is at this time of day.',
      formulas: [
        'Trading week: Sunday 17:00 → Friday 17:00 New York time',
        'Sydney 07:00–16:00 · Tokyo 09:00–18:00 · London 08:00–17:00 · New York 08:00–17:00',
      ],
      steps: [
        "The time comes from your device's clock, updated every second, and the timeline is labelled in your local time.",
        "Each session is the business day in its own city: Sydney 7:00 to 16:00, Tokyo 9:00 to 18:00, London 8:00 to 17:00 and New York 8:00 to 17:00, each in that city's local time. Daylight saving in each city is followed, so a bar moves by an hour when its city's clocks change.",
        'The trading week runs from Sunday 17:00 to Friday 17:00 New York time. Outside that the market shows as closed, and a session is closed on its own Saturday and Sunday.',
        'The best times are read from the same hours: the London and New York overlap, the first two hours of London and the first three hours of Tokyo.',
        'Drag the marker to check any other time of the current day.',
      ],
      exampleTitle: 'Example: a weekday in late November, seen from India (UTC +5:30)',
      exampleLines: [
        'Sydney 1:30 am to 10:30 am',
        'Tokyo 5:30 am to 2:30 pm',
        'London 1:30 pm to 10:30 pm',
        'New York 6:30 pm to 3:30 am',
        'London and New York overlap from 6:30 pm to 10:30 pm',
      ],
      notes: [
        'The activity curve is a typical-day guide worked out from which sessions are open. It is not live trading volume.',
        "The bars show each city's usual hours for the date. At the weekend the market is closed whatever the bars show.",
        'Bank holidays and early closes are not included, and brokers can have their own hours and a short daily break.',
        'Session hours are a convention. Other sources quote slightly different hours, for example London closing at 16:00.',
      ],
    },
  };

  window.TT.ICONS = ICONS;
  window.TT.TOOLS = TOOLS;
  window.TT.TOOL_DOCS = TOOL_DOCS;
})();
