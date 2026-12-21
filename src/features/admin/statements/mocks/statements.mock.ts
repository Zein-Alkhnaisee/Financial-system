import type { Currency } from '@/types/money';
import type { StatementShareholder } from '../types/statements.types.ts';

export const MOCK_STATEMENT_SHAREHOLDERS: readonly StatementShareholder[] = [
  { id: 'sh-245', name: 'رنا الحسن', accountNumber: '101000245', phone: '+963 933 765 210', currencies: ['USD'], joinedAt: '2026-02-01' },
  { id: 'sh-311', name: 'رامي الحسيني', accountNumber: '101000311', phone: '+963 944 212 008', currencies: ['USD'], joinedAt: '2025-09-01' },
  { id: 'sh-118', name: 'عمر الشامي', accountNumber: '101000118', phone: '+963 988 012 347', currencies: ['USD', 'GOLD'], joinedAt: '2025-03-10' },
  { id: 'sh-176', name: 'خالد درويش', accountNumber: '101000176', phone: '+963 944 870 015', currencies: ['USD', 'EUR'], joinedAt: '2026-01-15' },
];

export interface MockStatementTransaction {
  date: string;
  direction: 'credit' | 'debit';
  /** نص بخانتين، يُعالَج داخل المحاكاة فقط بوحدات صحيحة (BigInt) */
  amount: string;
  /** يُفترض «رأس مال» للدخول و«سحب» للخروج إن لم يُحدَّد */
  kind?: 'profit';
}

/** حركات كل محفظة. المفتاح: shareholderId:currency */
export const MOCK_STATEMENT_TRANSACTIONS: Record<string, MockStatementTransaction[]> = {
  'sh-245:USD': [
    { date: '2026-02-10', direction: 'credit', amount: '5000.00' },
    { date: '2026-04-18', direction: 'credit', amount: '3610.85' },
    { date: '2026-06-20', direction: 'credit', amount: '1500.00', kind: 'profit' },
    { date: '2026-08-05', direction: 'credit', amount: '1723.35', kind: 'profit' },
    { date: '2026-09-14', direction: 'credit', amount: '1000.00', kind: 'profit' },
  ],
  'sh-311:USD': [
    { date: '2025-10-05', direction: 'credit', amount: '20000.00' },
    { date: '2026-01-12', direction: 'credit', amount: '2500.50', kind: 'profit' },
    { date: '2026-03-30', direction: 'debit', amount: '1200.00' },
    { date: '2026-07-22', direction: 'credit', amount: '640.25', kind: 'profit' },
    { date: '2026-10-30', direction: 'debit', amount: '300.00' },
  ],
  'sh-118:USD': [
    { date: '2025-04-01', direction: 'credit', amount: '120000.00' },
    { date: '2026-11-01', direction: 'credit', amount: '2180.50', kind: 'profit' },
    { date: '2026-11-21', direction: 'credit', amount: '5000.00' },
    { date: '2026-12-10', direction: 'debit', amount: '5000.00' },
  ],
  'sh-118:GOLD': [
    { date: '2025-06-15', direction: 'credit', amount: '120.00' },
    { date: '2026-08-20', direction: 'credit', amount: '15.50', kind: 'profit' },
  ],
  'sh-176:USD': [
    { date: '2026-02-01', direction: 'credit', amount: '7000.00' },
    { date: '2026-11-02', direction: 'credit', amount: '200.00', kind: 'profit' },
  ],
  'sh-176:EUR': [
    { date: '2026-03-03', direction: 'credit', amount: '4000.00' },
    { date: '2026-10-10', direction: 'debit', amount: '500.00' },
  ],
};

export function transactionsKey(shareholderId: string, currency: Currency): string {
  return `${shareholderId}:${currency}`;
}
