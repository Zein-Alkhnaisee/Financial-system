import { useTranslation } from 'react-i18next';
import { Amount, Skeleton } from '@/ui';
import { cx } from '@/ui/lib/cx';
import { currencyLabel } from '@/utils';
import type { Currency } from '@/types/money';

export interface CurrencyFigures {
  currency: Currency;
  /** إجمالي رأس المال (نصي) أو null أثناء التحميل */
  capital: string | null;
  /** الأرباح الموزعة في الفترة (نصي) أو null أثناء التحميل */
  distributed: string | null;
}

/** بطاقة لكل عملة: إجمالي رأس المال والأرباح الموزعة، دون أي جمع بين العملات (07.01) */
export function CurrencySummaryCards({ items, selected }: { items: CurrencyFigures[]; selected: Currency }) {
  const { t } = useTranslation();
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" role="list">
      {items.map(({ currency, capital, distributed }) => {
        const unit = currencyLabel(currency);
        return (
          <section
            key={currency}
            role="listitem"
            aria-current={currency === selected ? 'true' : undefined}
            className={cx(
              'flex flex-col gap-2 rounded-md border bg-surface p-4 shadow-card',
              currency === selected ? 'border-primary/50 ring-1 ring-primary/20' : 'border-border',
            )}
          >
            <span className="text-xs/5 font-medium text-primary-text">
              {t('capitalAnalysis.summary.capitalOf', { currency: t(`capitalAnalysis.currencies.${currency}`) })}
            </span>
            {capital === null ? (
              <Skeleton height={28} />
            ) : (
              <Amount value={capital} currency={unit} tone="capital" size="xl" animate={false} />
            )}
            <span className="flex flex-wrap items-baseline gap-1.5 text-xs/5 text-text-muted">
              {t('capitalAnalysis.summary.distributed')}
              {distributed === null ? '…' : <Amount value={distributed} currency={unit} tone="profit" size="sm" animate={false} />}
            </span>
          </section>
        );
      })}
    </div>
  );
}
