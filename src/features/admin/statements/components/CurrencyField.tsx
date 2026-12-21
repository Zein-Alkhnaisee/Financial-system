import { useTranslation } from 'react-i18next';
import { Select } from '@/ui';
import type { Currency } from '@/types/money';
import type { StatementShareholder } from '../types/statements.types.ts';

interface CurrencyFieldProps {
  shareholder: StatementShareholder | null;
  /** العملة الفعلية: المختارة، أو الوحيدة إن كانت للمساهم محفظة واحدة */
  currency: Currency | null;
  onChange: (currency: Currency) => void;
}

export function CurrencyField({ shareholder, currency, onChange }: CurrencyFieldProps) {
  const { t } = useTranslation();

  const currencies = shareholder?.currencies ?? [];
  const hint = !shareholder
    ? undefined
    : currencies.length === 1
      ? t('statements.currency.single', { name: t(`statements.currency.names.${currencies[0]}`) })
      : t('statements.currency.multiHint');

  return (
    <Select
      id="statement-currency"
      label={t('statements.currency.label')}
      placeholder={t('statements.currency.placeholder')}
      hint={hint}
      disabled={currencies.length < 2}
      value={currency ?? ''}
      options={currencies.map((c) => ({ value: c, label: t(`statements.currency.names.${c}`) }))}
      onChange={(e) => onChange(e.target.value as Currency)}
    />
  );
}
