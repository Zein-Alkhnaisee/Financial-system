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

  if (!shareholder) {
    return <p className="m-0 text-sm text-text-muted">{t('statements.currency.afterShareholder')}</p>;
  }
  if (shareholder.currencies.length === 1) {
    return (
      <p className="m-0 text-sm text-text">
        {t('statements.currency.single', { name: t(`statements.currency.names.${shareholder.currencies[0]}`) })}
      </p>
    );
  }
  return (
    <Select
      id="statement-currency"
      label={t('statements.currency.label')}
      placeholder={t('statements.currency.placeholder')}
      hint={t('statements.currency.multiHint')}
      value={currency ?? ''}
      options={shareholder.currencies.map((c) => ({ value: c, label: t(`statements.currency.names.${c}`) }))}
      onChange={(e) => onChange(e.target.value as Currency)}
    />
  );
}
