import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Amount, ResponsiveDataTable, type ResponsiveColumn } from '@/ui';
import type { Currency } from '@/types/money';
import { currencyLabel, isoToDMY } from '@/utils';
import type { CapitalShareholderRow } from '../types/capitalAnalysis.types.ts';
import { chartSliceColor } from './chartPalette.ts';

interface CapitalShareholdersTableProps {
  currency: Currency;
  rows: CapitalShareholderRow[];
}

export function CapitalShareholdersTable({ currency, rows }: CapitalShareholdersTableProps) {
  const { t } = useTranslation();
  const unit = currencyLabel(currency);

  const columns = useMemo<ResponsiveColumn<CapitalShareholderRow>[]>(
    () => [
      {
        key: 'rank',
        label: t('capitalAnalysis.table.columns.rank'),
        render: (row) => (
          <span className="inline-flex items-center gap-2 font-medium text-text-muted tabular-nums">
            {row.colorIndex != null && (
              <span
                className="inline-block size-2 shrink-0 rounded-[2px]"
                style={{ backgroundColor: chartSliceColor(row.colorIndex) }}
                aria-hidden="true"
              />
            )}
            <span>{row.rank}</span>
          </span>
        ),
      },
      {
        key: 'shareholder',
        label: t('capitalAnalysis.table.columns.shareholder'),
        render: (row) => (
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="font-medium text-heading">{row.name}</span>
            <bdi dir="ltr" className="w-fit text-xs/4.5 text-text-muted tabular-nums">
              {row.accountNumber}
            </bdi>
          </div>
        ),
      },
      {
        key: 'capital',
        label: t('capitalAnalysis.table.columns.capital'),
        render: (row) => <Amount value={row.capital} currency={unit} tone="capital" />,
      },
      {
        key: 'sharePercent',
        label: t('capitalAnalysis.table.columns.sharePercent'),
        render: (row) => (
          <div className="flex items-center gap-3">
            <div className="h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-surface-2 sm:w-20" aria-hidden="true">
              <span
                className="block h-full rounded-full bg-primary"
                style={{ width: `${Math.max(row.relativeBarPercent, 2)}%` }}
              />
            </div>
            <bdi dir="ltr" className="min-w-13 font-semibold text-heading tabular-nums">
              {row.sharePercentText}
            </bdi>
          </div>
        ),
      },
      {
        key: 'inWithdrawalGrace',
        label: t('capitalAnalysis.table.columns.inWithdrawalGrace'),
        render: (row) =>
          row.inWithdrawalGrace ? (
            <div className="flex flex-col gap-0.5">
              <Amount
                value={row.inWithdrawalGrace.amount}
                currency={unit}
                tone="warning"
                className="font-medium"
              />
              <span className="text-xs/4.5 text-text-muted">
                {t('capitalAnalysis.table.maturesAt', {
                  date: isoToDMY(row.inWithdrawalGrace.maturesAt),
                })}
              </span>
            </div>
          ) : (
            <span className="text-text-muted">{t('capitalAnalysis.table.none')}</span>
          ),
      },
    ],
    [t, unit],
  );

  return (
    <section
      className="flex min-w-0 flex-col overflow-hidden rounded-md border border-border bg-surface shadow-card"
      aria-labelledby="capital-ranking-title"
    >
      <div className="flex flex-col gap-0.5 px-4 py-3.5 sm:px-6 sm:py-4">
        <h2 id="capital-ranking-title" className="m-0 text-lg/7 font-semibold text-heading">
          {t('capitalAnalysis.table.title')}
        </h2>
        <p className="m-0 text-xs/5 text-text-muted">{t('capitalAnalysis.table.subtitle')}</p>
      </div>

      <div className="max-md:p-4 max-md:pt-0 md:[&>div]:rounded-none md:[&>div]:border-x-0 md:[&>div]:border-b-0 md:[&>div_th]:rounded-none">
        <ResponsiveDataTable columns={columns} rows={rows} primaryKey="shareholder" tableMinWidth={600} />
      </div>
    </section>
  );
}
