import { env } from '@/configs/env';
import { toWesternDigits } from '@/utils';
import { fromMinor, toMinor } from '../mocks/decimalString.mock.ts';
import {
  MOCK_STATEMENT_SHAREHOLDERS,
  MOCK_STATEMENT_TRANSACTIONS,
  transactionsKey,
} from '../mocks/statements.mock.ts';
import type {
  AccountStatementSummary,
  StatementQuery,
  StatementShareholder,
  StatementsScenario,
} from '../types/statements.types.ts';

const wait = (ms = 350) => new Promise((resolve) => setTimeout(resolve, ms));
const MAX_RESULTS = 8;

const normalize = (value: string) => toWesternDigits(value).trim().toLowerCase().replace(/[\s+]/g, '');

// TODO: ربط الدوال بالـ API الفعلي. بدونه (VITE_USE_MOCKS=false) تفشل بخطأ.
export async function searchStatementShareholders(term: string): Promise<StatementShareholder[]> {
  if (!env.useMocks) throw new Error('statements-api-not-connected');
  await wait(150);
  const needle = normalize(term);
  if (!needle) return [];
  return MOCK_STATEMENT_SHAREHOLDERS.filter((s) =>
    [s.name, s.accountNumber, s.phone].some((field) => normalize(field).includes(needle)),
  )
    .slice(0, MAX_RESULTS)
    .map((s) => ({ ...s, currencies: [...s.currencies] }));
}

export async function getAccountStatementSummary(
  query: StatementQuery,
  scenario?: StatementsScenario,
): Promise<AccountStatementSummary> {
  if (!env.useMocks) throw new Error('statements-api-not-connected');
  await wait();
  if (scenario === 'error') throw new Error('statements-preview-error');
  const shareholder = MOCK_STATEMENT_SHAREHOLDERS.find((s) => s.id === query.shareholderId);
  if (!shareholder || !shareholder.currencies.includes(query.currency)) {
    throw new Error('statements-wallet-not-found');
  }
  const transactions = MOCK_STATEMENT_TRANSACTIONS[transactionsKey(shareholder.id, query.currency)] ?? [];
  // المقارنة نصية لأن الصيغة YYYY-MM-DD. كل الحساب ضمن عملة واحدة فقط.
  let opening = 0n;
  let credit = 0n;
  let debit = 0n;
  let count = 0;
  for (const tx of transactions) {
    const minor = toMinor(tx.amount);
    const signed = tx.direction === 'credit' ? minor : -minor;
    if (tx.date < query.from) opening += signed;
    else if (tx.date <= query.to) {
      count += 1;
      if (tx.direction === 'credit') credit += minor;
      else debit += minor;
    }
  }
  return {
    shareholder: { ...shareholder, currencies: [...shareholder.currencies] },
    currency: query.currency,
    from: query.from,
    to: query.to,
    openingBalance: fromMinor(opening),
    totalCredit: fromMinor(credit),
    totalDebit: fromMinor(debit),
    closingBalance: fromMinor(opening + credit - debit),
    movementsCount: count,
  };
}
