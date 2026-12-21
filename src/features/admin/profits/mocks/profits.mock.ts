import type {
  ActiveShareholderCapital,
  PreviousDistributionMeta,
  ProfitDistributionDraft,
} from '../types/profits.types.ts';

export const MOCK_PREVIOUS_DISTRIBUTION: PreviousDistributionMeta = {
  code: 'DIST-2026-0010',
  date: '2026-10-01',
  periodDays: 52,
  activeShareholdersCount: 7,
};

export const MOCK_ACTIVE_SHAREHOLDERS: ActiveShareholderCapital[] = [
  {
    id: 'sh-1',
    name: 'عمر الشامي',
    accountNumber: '101000118',
    balances: [
      { currency: 'USD', amount: '60000.00' },
      { currency: 'GOLD', amount: '50' },
    ],
  },
  {
    id: 'sh-2',
    name: 'سامر خليل',
    accountNumber: '101000012',
    balances: [{ currency: 'USD', amount: '45000.00' }],
  },
  {
    id: 'sh-3',
    name: 'لينا يوسف',
    accountNumber: '101000097',
    balances: [{ currency: 'EUR', amount: '25500.50' }],
  },
  {
    id: 'sh-4',
    name: 'هبة النجار',
    accountNumber: '101000163',
    balances: [
      { currency: 'USD', amount: '15800.00' },
      { currency: 'EUR', amount: '5000.00' },
    ],
  },
  {
    id: 'sh-5',
    name: 'طارق منصور',
    accountNumber: '101000417',
    balances: [{ currency: 'USD', amount: '20000.00' }],
  },
  {
    id: 'sh-6',
    name: 'رنا الحسن',
    accountNumber: '101000246',
    balances: [{ currency: 'USD', amount: '12000.00' }],
  },
  {
    id: 'sh-7',
    name: 'نور قاسم',
    accountNumber: '101000402',
    balances: [{ currency: 'GOLD', amount: '120' }],
  },
];

export const INITIAL_PROFIT_DRAFT: ProfitDistributionDraft = {
  externalProfit: '20000.00',
  distributionPercent: '40',
  distributionDate: '2026-11-22',
  capitalMethod: 'snapshot',
  exchangeRates: {
    EUR: '1.08',
    GOLD: '85.00',
  },
  note: 'توزيع أرباح تشرين الأول 2026',
  scope: 'all_active',
  selectedShareholderIds: ['sh-1', 'sh-5', 'sh-6'],
  selectionReason: '',
  customNotes: {
    'sh-5': 'أرباح تشرين الأول 2026، عن فترة انضمامك من بداية الربع',
  },
};
