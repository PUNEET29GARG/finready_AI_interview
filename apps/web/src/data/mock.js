// Demo data only. Nothing here is real. It is replaced by the backend later;
// the screens never import this file directly, they go through api.js.

export const USER = {
  name: 'Aarav Kapoor',
  firstName: 'Aarav',
  initials: 'AK',
  email: 'aarav.kapoor@example.com',
  preferences: { answerMode: 'speak', weeklyGoal: 5, readAloud: true },
}

export const TOPICS = [
  { id: 'fs', name: 'Financial statements', initials: 'FS', desc: 'P&L, balance sheet, cash flow and how they connect.', meta: 'Practised 1 time', bg: '#FFF1E6', fg: '#8A3600' },
  { id: 'eq', name: 'Equities and capital markets', initials: 'EQ', desc: 'Stocks, IPOs, indices and how markets work.', meta: 'Practised 1 time', bg: '#EAF0FF', fg: '#2440A8' },
  { id: 'mf', name: 'Mutual funds', initials: 'MF', desc: 'Fund types, NAV, expense ratio, SIPs.', meta: 'In progress', bg: '#FFF1E6', fg: '#8A3600' },
  { id: 'aif', name: 'AIF and PMS', initials: 'AP', desc: 'Alternative investment funds and portfolio management services.', meta: 'New for you', bg: '#FDECEC', fg: '#A61B1B' },
  { id: 'val', name: 'Company valuation', initials: 'CV', desc: 'DCF, multiples and what drives value.', meta: 'Practised 1 time', bg: '#EAF0FF', fg: '#2440A8' },
  { id: 'tax', name: 'Taxation', initials: 'TX', desc: 'Direct and indirect tax basics for finance roles.', meta: 'Practised 1 time', bg: '#F0EDE8', fg: '#3A3733' },
  { id: 'mix', name: 'Mixed topics', initials: 'MX', desc: 'A bit of everything, like a real interview.', meta: 'New for you', bg: '#141414', fg: '#FF6A00' },
]

// Mutual funds interview (in progress, question 3 of 5).
export const MF_QUESTIONS = [
  'What is the difference between an open-ended and a close-ended mutual fund?',
  'Why might an investor choose a close-ended fund over an open-ended one?',
  "What is an expense ratio, and how does it affect a mutual fund investor's returns?",
  "How is a mutual fund's NAV calculated each day?",
  'What is the difference between a direct plan and a regular plan?',
]

// Feedback we show after each answered question. It is AI-generated in the real app.
export const MF_FEEDBACK = {
  0: {
    title: 'Open-ended vs close-ended funds',
    wentWell: ['You separated the two fund types clearly.'],
    stronger: ['Mention that open-ended funds are bought and sold at NAV.'],
    followUp: null,
  },
  1: {
    title: 'Open-ended vs close-ended mutual funds',
    wentWell: [
      'You explained that open-ended funds let investors buy and redeem units at any time at NAV.',
      'You mentioned that close-ended funds have a fixed maturity date.',
    ],
    stronger: [
      'Add that close-ended units are listed on a stock exchange after the NFO, so you usually exit by selling to another investor.',
      'Name liquidity as the practical trade-off an interviewer is looking for.',
    ],
    followUp: 'Why might a close-ended fund trade at a discount to its NAV?',
  },
  2: {
    title: 'Expense ratio and returns',
    wentWell: ['You defined the expense ratio as a yearly percentage fee.', 'You linked a higher ratio to lower long-term returns.'],
    stronger: ['Give a small numeric example, such as 1% vs 2% over 10 years.'],
    followUp: null,
  },
  3: {
    title: 'How NAV is calculated',
    wentWell: ['You used the right formula: assets minus liabilities, divided by units.'],
    stronger: ['Say that NAV is declared once a day after markets close.'],
    followUp: null,
  },
}

// Questions for other topics: two real ones, the rest are placeholders for the demo.
export const TOPIC_QUESTIONS = {
  fs: ['How do the three financial statements connect?', 'Why can a profitable company run out of cash?'],
  eq: ['What happens in an IPO, step by step?', 'What does a stock market index measure?'],
  aif: ['What are the three categories of AIFs?', 'How is PMS different from a mutual fund?'],
  val: ['Walk me through a DCF valuation.', 'When would you prefer multiples to a DCF?'],
  tax: ['What is the difference between direct and indirect tax?', 'How is capital gains tax worked out?'],
  mix: ['What is working capital?', 'What is an expense ratio?'],
}

// History. "started" is an ISO date; "available until" is worked out in api.js (90 days).
export const INTERVIEWS = [
  { id: 'iv-mf', topicId: 'mf', started: '2026-10-15', status: 'in_progress', answered: 2, total: 5 },
  { id: 'iv-fs', topicId: 'fs', started: '2026-10-12', status: 'completed', answered: 5, total: 5 },
  { id: 'iv-val', topicId: 'val', started: '2026-10-08', status: 'completed', answered: 5, total: 5 },
  { id: 'iv-eq', topicId: 'eq', started: '2026-09-30', status: 'completed', answered: 5, total: 5 },
  { id: 'iv-tax', topicId: 'tax', started: '2026-09-21', status: 'completed', answered: 5, total: 5 },
]

// Feedback lines for the completed Financial statements interview.
export const FS_REVIEW = [
  { q: 'How do the three financial statements connect?', note: 'Clear structure. Next time, link net profit to retained earnings explicitly.', followUp: false },
  { q: 'Why can a profitable company run out of cash?', note: 'Good receivables example. Also mention inventory build-up.', followUp: true },
  { q: 'What does negative working capital tell you?', note: 'Correct. Add that it can be normal for businesses like large retailers.', followUp: false },
  { q: 'How does depreciation affect each statement?', note: 'P&L and balance sheet covered. Add the add-back in the cash-flow statement.', followUp: false },
  { q: 'Revenue vs cash from operations?', note: 'Strong, well-structured answer.', followUp: false },
]

export const DEMO_TRANSCRIPT =
  "An expense ratio is the yearly fee a fund charges, shown as a percentage of the money it manages. It covers fund management and running costs. It is taken out of the fund's assets, so the NAV already reflects it, and over many years a higher expense ratio means noticeably lower returns for the investor."
