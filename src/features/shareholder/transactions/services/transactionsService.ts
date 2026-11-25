import { env } from '@/configs/env';
import { addAmounts } from '@/features/shareholder/requests/utils/moneyMath';
import { getPortfolio } from '@/features/shareholder/wallet/services/walletService';
import { MOCK_SHAREHOLDER_TRANSACTIONS } from '../mocks/transactions.mock.ts';
import type { TransactionPeriod, TransactionsPeriodSummary } from '../types/transactions.types.ts';

const wait = (ms = 200) => new Promise((r) => setTimeout(r, ms));

export interface TransactionsFilter {
  period: TransactionPeriod;
  from?: string;
  to?: string;
}

function cutoffIsoForPeriod(period: TransactionPeriod): { from?: string; to?: string } {
  // تواريخ بيانات المحاكاة مرجعية لسنة 2026-11
  if (period === 'this_month') return { from: '2026-11-01', to: '2026-11-30' };
  if (period === 'last_3_months') return { from: '2026-09-01', to: '2026-11-30' };
  if (period === 'this_year') return { from: '2026-01-01', to: '2026-12-31' };
  return {};
}

/** TODO: GET /app/me/transactions?from=&to= */
export async function getShareholderTransactions(
  filter: TransactionsFilter,
): Promise<TransactionsPeriodSummary> {
  if (!env.useMocks) throw new Error('GET /app/me/transactions غير موصول بعد');
  await wait();
  const portfolio = await getPortfolio();

  const bounds =
    filter.period === 'custom'
      ? { from: filter.from || undefined, to: filter.to || undefined }
      : cutoffIsoForPeriod(filter.period);

  const items = MOCK_SHAREHOLDER_TRANSACTIONS.filter((tx) => {
    if (bounds.from && tx.date < bounds.from) return false;
    if (bounds.to && tx.date > bounds.to) return false;
    return true;
  }).map((tx) => ({ ...tx }));

  let totalIn = '0.00';
  let totalOut = '0.00';
  for (const tx of items) {
    if (tx.direction === 'credit') totalIn = addAmounts(totalIn, tx.amount);
    else totalOut = addAmounts(totalOut, tx.amount);
  }

  return {
    currency: portfolio.currency,
    totalIn,
    totalOut,
    currentBalance: portfolio.total,
    items,
  };
}
