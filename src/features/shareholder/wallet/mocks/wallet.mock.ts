import type { PortfolioSummary, ShareholderNotification } from '../types/wallet.types.ts';

export const MOCK_PORTFOLIO: PortfolioSummary = {
  currency: 'USD',
  total: '13313.74',
  capital: '12000.00',
  profit: '1313.74',
  reserved: '200.00',
  availableToWithdraw: '1113.74',
  profitPercent: '9.9',
  monthlyProfits: [
    { month: '2026-09', amount: '104.95' },
    { month: '2026-10', amount: '118.40' },
    { month: '2026-11', amount: '479.54' },
  ],
  monthlyProfitsTotal: '702.89',
  newDistributionToday: true,
  movements: [
    { id: 'm4', type: 'profit', amount: '479.54', date: '2026-11-22', reference: 'DIST-2026-0011' },
    { id: 'm3', type: 'profit', amount: '118.40', date: '2026-11-01', reference: 'DIST-2026-0010' },
    { id: 'm2', type: 'profit', amount: '104.95', date: '2026-10-01', reference: 'DIST-2026-0009' },
    { id: 'm1', type: 'deposit', amount: '4000.00', date: '2026-06-01', reference: 'DEP-2026-000318' },
  ],
  pendingWithdrawal: { amount: '200.00', reference: 'REQ-412', kind: 'profit' },
  openCapitalRequest: null,
};

export const MOCK_OPEN_CAPITAL_REQUEST = {
  id: 'req-req-413',
  reference: 'REQ-413',
  amount: '2000.00',
  currency: 'USD',
  dueDate: '2026-12-23',
  daysRemaining: 30,
};

export const MOCK_NOTIFICATIONS: ShareholderNotification[] = [
  { id: 'n1', kind: 'profit', title: 'وصلتك أرباح جديدة', body: 'أُضيف 479.54 USD إلى ربحك المتاح.', timeLabel: 'اليوم 10:15', read: false },
  { id: 'n2', kind: 'request', title: 'طلبك قيد المراجعة', body: 'REQ-412 · 200.00 USD سحب ربح.', timeLabel: 'أمس', read: true },
  { id: 'n3', kind: 'profit', title: 'وصلتك أرباح جديدة', body: 'أُضيف 118.40 USD إلى ربحك المتاح.', timeLabel: '1 نوفمبر', read: true },
  { id: 'n4', kind: 'delivered', title: 'تم التسليم', body: 'REQ-300 · 300.00 USD استلمتَها نقدًا.', timeLabel: '15 نوفمبر 2025', read: true },
];
