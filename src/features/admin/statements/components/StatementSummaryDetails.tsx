import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Amount, Skeleton } from '@/ui';
import { currencyLabel } from '@/utils';
import type { AccountStatementSummary } from '../types/statements.types.ts';

const ROW_TONE = { capital: 'capital', profit: 'profit', withdrawal: 'warning' } as const;

function Tile({
  label,
  children,
  highlight,
}: {
  label: string;
  children: ReactNode;
  highlight?: boolean;
}) {
  return (
    <div
      className={`flex flex-col gap-1 rounded-md border bg-surface px-4 py-3 shadow-card ${
        highlight ? 'border-primary-text/30' : 'border-border'
      }`}
    >
      <span className="text-xs/5 text-text-muted">{label}</span>
      {children}
    </div>
  );
}

export function StatementSummarySkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="loading">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} height={68} radius={12} />
        ))}
      </div>
      <Skeleton height={180} radius={12} />
    </div>
  );
}

/** بطاقات الأرصدة الأربع وسجل الحركات (02.07)، للشاشة وللطباعة */
export function StatementSummaryDetails({ summary }: { summary: AccountStatementSummary }) {
  const { t } = useTranslation();
  const unit = currencyLabel(summary.currency);
  const columns = ['date', 'reference', 'description', 'credit', 'debit', 'balance'] as const;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label={t('statements.summary.opening')}>
          <Amount value={summary.openingBalance} currency={unit} size="md" />
        </Tile>
        <Tile label={t('statements.summary.credit')}>
          <Amount value={summary.totalCredit} currency={unit} size="md" tone="profit" showSign />
        </Tile>
        <Tile label={t('statements.summary.debit')}>
          <Amount value={`-${summary.totalDebit}`} currency={unit} size="md" tone="warning" />
        </Tile>
        <Tile label={t('statements.summary.closing')} highlight>
          <Amount value={summary.closingBalance} currency={unit} size="md" className="font-bold text-primary-text!" />
        </Tile>
      </div>

      {summary.movementsCount === 0 ? (
        <Alert tone="info" title={t('statements.summary.noMovementsTitle')}>
          {t('statements.summary.noMovementsBody')}
        </Alert>
      ) : (
        <div className="overflow-x-auto rounded-md border border-border bg-surface shadow-card">
          <table className="w-full border-collapse text-sm/5">
            <thead>
              <tr className="bg-surface-2 text-xs/5 text-text-muted">
                {columns.map((key) => (
                  <th key={key} className="px-4 py-2.5 text-start font-medium whitespace-nowrap">
                    {t(`statements.ledger.${key}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {summary.rows.map((row) => (
                <tr key={row.id} className="border-t border-border transition-colors even:bg-row-stripe hover:bg-row-hover">
                  <td className="px-4 py-3 whitespace-nowrap text-text-muted tabular-nums">
                    <bdi dir="ltr">{row.date}</bdi>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <bdi dir="ltr" className="text-xs font-medium text-primary-text tabular-nums">
                      {row.reference}
                    </bdi>
                  </td>
                  <td className="px-4 py-3 text-heading">{row.description}</td>
                  {[row.credit, row.debit].map((value, i) => (
                    <td key={i} className="px-4 py-3">
                      {value ? (
                        <Amount value={value} tone={ROW_TONE[row.kind]} />
                      ) : (
                        <span className="text-text-muted">—</span>
                      )}
                    </td>
                  ))}
                  <td className="px-4 py-3">
                    <Amount value={row.balance} currency={unit} className="font-semibold" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
