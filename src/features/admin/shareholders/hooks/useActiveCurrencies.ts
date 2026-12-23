import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { fetchCurrencies } from '@/api';
import { env } from '@/configs/env';
import type { Currency } from '@/types/money';

const MOCK_CURRENCIES: Currency[] = ['USD', 'EUR', 'GOLD'];

/** العملات المتاحة لرأس المال: النشطة من الخادم (الفعلي)، أو الثلاث الأساسية (المحاكاة) */
export function useActiveCurrencies() {
  const { t } = useTranslation();
  const query = useQuery({
    queryKey: ['admin', 'currencies', 'active'],
    queryFn: () => fetchCurrencies(false),
    enabled: !env.useMocks,
    staleTime: 60_000,
  });
  const names = new Map((query.data ?? []).map((c) => [c.code, `${c.nameAr} (${c.code})`]));
  const codes: Currency[] = env.useMocks ? MOCK_CURRENCIES : (query.data ?? []).map((c) => c.code);
  const labelOf = (code: Currency): string =>
    names.get(code) ?? t(`shareholders.addWizard.step2.currencies.${code}`, { defaultValue: code });
  return { codes, labelOf, isLoading: !env.useMocks && query.isLoading, isError: !env.useMocks && query.isError, refetch: query.refetch };
}
