import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Amount, Button, Skeleton } from '@/ui';
import { currencyLabel } from '@/utils';
import type { AccountStatementSummary } from '../types/statements.types.ts';

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-sm/6 sm:flex-nowrap">
      <dt className="w-20 flex-none text-text-muted">{label}</dt>
      <dd className="m-0 min-w-0 break-words text-heading">{children}</dd>
    </div>
  );
}

function Tile({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={`flex flex-col gap-1 rounded-sm bg-surface-2 px-4 py-3 ${wide ? 'sm:col-span-2' : ''}`}>
      <span className="text-xs/5 text-text-muted">{label}</span>
      {children}
    </div>
  );
}

export function StatementSummarySkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="loading">
      <div className="flex flex-col gap-2">
        <Skeleton height={10} width="75%" />
        <Skeleton height={10} width="60%" />
        <Skeleton height={10} width="85%" />
        <Skeleton height={10} width="50%" />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Skeleton height={52} radius={8} />
        <Skeleton height={52} radius={8} />
        <Skeleton height={52} radius={8} />
        <Skeleton height={52} radius={8} />
        <div className="sm:col-span-2">
          <Skeleton height={52} radius={8} />
        </div>
      </div>
    </div>
  );
}

interface StatementSummaryDetailsProps {
  summary: AccountStatementSummary;
  /** يظهر رابط المعاينة على الشاشة فقط، وليس في نسخة الطباعة */
  onPreview?: () => void;
}

export function StatementSummaryDetails({ summary, onPreview }: StatementSummaryDetailsProps) {
  const { t } = useTranslation();
  const unit = currencyLabel(summary.currency);

  return (
    <div className="flex flex-col gap-4">
      <dl className="m-0 flex flex-col gap-1">
        <Row label={t('statements.summary.shareholder')}>{summary.shareholder.name}</Row>
        <Row label={t('statements.summary.account')}>
          <bdi dir="ltr" className="font-semibold tabular-nums">
            {summary.shareholder.accountNumber}
          </bdi>
        </Row>
        <Row label={t('statements.summary.currency')}>{t(`statements.currency.names.${summary.currency}`)}</Row>
        <Row label={t('statements.summary.period')}>
          {t('statements.summary.periodValue', { from: summary.from, to: summary.to })}
        </Row>
      </dl>

      {summary.movementsCount === 0 && (
        <Alert tone="info" title={t('statements.summary.noMovementsTitle')}>
          {t('statements.summary.noMovementsBody')}
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Tile label={t('statements.summary.opening')}>
          <Amount value={summary.openingBalance} currency={unit} size="md" />
        </Tile>
        <Tile label={t('statements.summary.count')}>
          <bdi dir="ltr" className="w-fit text-[14px] font-medium tabular-nums text-text">
            {summary.movementsCount}
          </bdi>
        </Tile>
        <Tile label={t('statements.summary.debit')}>
          <Amount value={summary.totalDebit} currency={unit} size="md" />
        </Tile>
        <Tile label={t('statements.summary.credit')}>
          <Amount value={summary.totalCredit} currency={unit} size="md" />
        </Tile>
        <Tile label={t('statements.summary.closing')} wide>
          <Amount value={summary.closingBalance} currency={unit} size="lg" />
        </Tile>
      </div>

      {onPreview && (
        <div>
          <Button variant="ghost" size="sm" onClick={onPreview}>
            {t('statements.summary.previewAsPrinted')}
          </Button>
        </div>
      )}
    </div>
  );
}
