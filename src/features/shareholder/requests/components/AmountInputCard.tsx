import { CircleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Amount, cx } from '@/ui';
import { percentOfAmount } from '../utils/moneyMath.ts';

interface AmountInputCardProps {
  id: string;
  question: string;
  ariaLabel: string;
  value: string;
  onChange: (next: string) => void;
  available: string;
  currency: string;
  error?: ReactNode;
  disabled?: boolean;
}

const PRESETS = [
  { key: 'quarter', percent: 25 },
  { key: 'half', percent: 50 },
  { key: 'all', percent: 100 },
] as const;

/** بطاقة إدخال المبلغ المركزي للطلبات المالية + أزرار النسب السريعة (25%، 50%، الكل) */
export function AmountInputCard({
  id,
  question,
  ariaLabel,
  value,
  onChange,
  available,
  currency,
  error,
  disabled = false,
}: AmountInputCardProps) {
  const { t } = useTranslation();
  const hasError = Boolean(error);

  return (
    <div
      className={cx(
        'flex flex-col items-center gap-3 rounded-md border p-5 text-center transition-colors sm:p-6',
        hasError ? 'border-danger bg-danger-soft' : 'border-border bg-surface-2',
      )}
    >
      <label htmlFor={id} className="text-xs/4.5 font-medium text-text-muted">
        {question}
      </label>

      <div className="flex w-full items-baseline justify-center gap-2" dir="ltr">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          disabled={disabled}
          aria-label={ariaLabel}
          aria-invalid={hasError ? true : undefined}
          aria-describedby={hasError ? `${id}-error` : `${id}-available`}
          placeholder="0.00"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cx(
            'w-40 max-w-full border-0 bg-transparent text-center text-3xl/9.5 font-semibold tabular-nums placeholder:text-text-muted/50 focus-visible:rounded-sm sm:w-48',
            hasError ? 'text-danger' : 'text-heading',
          )}
        />
        <span className={cx('text-sm/5 font-medium', hasError ? 'text-danger' : 'text-text-muted')}>
          {currency}
        </span>
      </div>

      {hasError ? (
        <div
          id={`${id}-error`}
          role="alert"
          className="inline-flex flex-wrap items-center justify-center gap-1.5 text-xs/4.5 font-medium text-danger"
        >
          <CircleAlert size={14} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : (
        <div id={`${id}-available`} className="inline-flex flex-wrap items-center justify-center gap-1.5 text-xs/4.5 text-text-muted">
          <span>{t('shareholderRequests.amount.available')}</span>
          <Amount value={available} currency={currency} size="sm" tone="neutral" />
        </div>
      )}

      <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
        {PRESETS.map(({ key, percent }) => {
          const presetValue = percentOfAmount(available, percent);
          return (
            <button
              key={key}
              type="button"
              disabled={disabled}
              onClick={() => onChange(presetValue)}
              className="h-8 min-w-14 cursor-pointer rounded-sm border border-border-control bg-surface px-3 text-xs/4.5 font-medium text-text transition-colors hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-55"
            >
              <bdi dir="ltr">{t(`shareholderRequests.presets.${key}`)}</bdi>
            </button>
          );
        })}
      </div>
    </div>
  );
}
