import { useQuery } from '@tanstack/react-query';
import { getShareholderTransactions, type TransactionsFilter } from '../services/transactionsService.ts';

export function useShareholderTransactions(filter: TransactionsFilter) {
  return useQuery({
    queryKey: ['shareholder', 'transactions', filter.period, filter.from ?? '', filter.to ?? ''],
    queryFn: () => getShareholderTransactions(filter),
  });
}
