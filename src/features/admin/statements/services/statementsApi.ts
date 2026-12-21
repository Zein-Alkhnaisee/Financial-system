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
  StatementRow,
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
  const rows: StatementRow[] = [];
  for (const [index, tx] of [...transactions].sort((a, b) => a.date.localeCompare(b.date)).entries()) {
    const minor = toMinor(tx.amount);
    const signed = tx.direction === 'credit' ? minor : -minor;
    if (tx.date < query.from) opening += signed;
    else if (tx.date <= query.to) {
      count += 1;
      if (tx.direction === 'credit') credit += minor;
      else debit += minor;
      const kind = tx.direction === 'debit' ? 'withdrawal' : (tx.kind ?? 'capital');
      const prefix = { capital: 'DEP', profit: 'DIST', withdrawal: 'WDR' }[kind];
      rows.push({
        id: `${query.shareholderId}-${query.currency}-${index}`,
        date: tx.date,
        reference: `${prefix}-${tx.date.slice(0, 4)}-${String(index + 1).padStart(4, '0')}`,
        description: { capital: 'إيداع رأس مال', profit: 'توزيع أرباح', withdrawal: 'سحب' }[kind],
        kind,
        credit: tx.direction === 'credit' ? tx.amount : null,
        debit: tx.direction === 'debit' ? tx.amount : null,
        balance: fromMinor(opening + credit - debit),
      });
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
    rows: rows.reverse(),
  };
}
