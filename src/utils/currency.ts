import type { Currency } from '@/types/money';

const LABELS: Record<Currency, string> = { USD: 'USD', EUR: 'EUR', GOLD: 'غرام ذهب' };

/** الاسم الذي يظهر بجانب المبلغ */
export function currencyLabel(currency: Currency): string {
  return LABELS[currency] ?? currency;
}
