import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Calendar,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useOutletContext } from 'react-router-dom';
import { AsyncState } from '@/components';
import {
  Amount,
  Button,
  DatePicker,
  ResponsiveDataTable,
  Skeleton,
  cx,
  type ResponsiveColumn,
} from '@/ui';
import type { ShareholderOutletContext } from '@/features/shareholder/wallet';
import { useShareholderTransactions } from '../hooks/useShareholderTransactions.ts';
import type { ShareholderTransaction, TransactionPeriod } from '../types/transactions.types.ts';

const PERIODS: readonly TransactionPeriod[] = [
  'this_month',
  'last_3_months',
  'this_year',
  'all',
  'custom',
];

function TransactionsSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Skeleton height={84} />
        <Skeleton height={84} />
        <Skeleton height={84} />
      </div>
      <div className="flex flex-col gap-3 rounded-md border border-border bg-surface p-5 shadow-card">
        <Skeleton height={48} />
        <Skeleton height={48} />
        <Skeleton height={48} />
      </div>
    </div>
  );
}

function TransactionIcon({ tx }: { tx: ShareholderTransaction }) {
  if (tx.type === 'profit_distributed') {
    return (
      <span
        aria-hidden="true"
        className="inline-flex size-9 shrink-0 items-center justify-center rounded-sm bg-success-soft text-success"
      >
        <Sparkles size={16} strokeWidth={1.5} />
      </span>
    );
  }
  if (tx.type === 'capital_deposit') {
    return (
      <span
        aria-hidden="true"
        className="inline-flex size-9 shrink-0 items-center justify-center rounded-sm bg-capital-soft text-capital"
      >
        <ArrowDownLeft size={16} strokeWidth={1.5} />
      </span>
    );
  }
  if (tx.type === 'profit_reinvest') {
    return (
      <span
        aria-hidden="true"
        className="inline-flex size-9 shrink-0 items-center justify-center rounded-sm bg-capital-soft text-capital"
      >
        <TrendingUp size={16} strokeWidth={1.5} />
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className="inline-flex size-9 shrink-0 items-center justify-center rounded-sm bg-danger-soft text-danger"
    >
      <ArrowUpRight size={16} strokeWidth={1.5} />
    </span>
  );
}

/** شاشة «الحركات» (/app/transactions): فلاتر الفترة، ملخص الدخل والخرج والرصيد، وجدول الحركات */
export function TransactionsPage() {
  const { t } = useTranslation();
  const hidden = (useOutletContext() as ShareholderOutletContext | undefined)?.hidden ?? false;

  const [period, setPeriod] = useState<TransactionPeriod>('last_3_months');
  const [customFrom, setCustomFrom] = useState('2026-01-01');
  const [customTo, setCustomTo] = useState('2026-11-30');

  const query = useShareholderTransactions({
    period,
    from: period === 'custom' ? customFrom : undefined,
    to: period === 'custom' ? customTo : undefined,
  });

  const summary = query.data;
  const rows = summary?.items ?? [];

  const columns = useMemo<ResponsiveColumn<ShareholderTransaction>[]>(
    () => [
      {
        key: 'date',
        label: t('shareholderTransactions.columns.date'),
        render: (row) => (
          <bdi dir="ltr" className="text-sm/5 text-text-muted tabular-nums">
            {row.date}
          </bdi>
        ),
      },
      {
        key: 'narration',
        label: t('shareholderTransactions.columns.narration'),
        render: (row) => (
          <div className="flex items-center gap-3">
            <TransactionIcon tx={row} />
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-sm/5 font-semibold text-heading">{row.title}</span>
              <span className="text-xs/4.5 text-text-muted">{row.narration}</span>
            </div>
          </div>
        ),
      },
      {
        key: 'documentNo',
        label: t('shareholderTransactions.columns.documentNo'),
        render: (row) => (
          <bdi dir="ltr" className="text-sm/5 text-text-muted tabular-nums">
            {row.documentNo}
          </bdi>
        ),
      },
      {
        key: 'bucket',
        label: t('shareholderTransactions.columns.bucket'),
        render: (row) => (
          <span
            className={cx(
              'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs/4.5 font-medium',
              row.bucket === 'profit'
                ? 'bg-success-soft text-success'
                : 'bg-capital-soft text-capital',
            )}
          >
            {t(`shareholderTransactions.buckets.${row.bucket}`)}
          </span>
        ),
      },
      {
        key: 'amount',
        label: t('shareholderTransactions.columns.amount'),
        align: 'end',
        render: (row) => {
          if (hidden) {
            return (
              <bdi dir="ltr" className="text-sm/5 text-text-muted tabular-nums">
                ••••
              </bdi>
            );
          }
          const signedValue = row.direction === 'debit' ? `-${row.amount}` : row.amount;
          const tone =
            row.direction === 'debit'
              ? 'negative'
              : row.bucket === 'capital'
                ? 'capital'
                : 'profit';
          return (
            <Amount
              value={signedValue}
              currency={row.currency}
              showSign
              tone={tone}
              className="font-semibold"
            />
          );
        },
      },
    ],
    [t, hidden],
  );

  const maskValue = (
    <bdi dir="ltr" className="text-lg/7 font-semibold text-text-muted tabular-nums">
      ••••
    </bdi>
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-2xl/8 font-semibold text-heading">
          {t('shareholderTransactions.title')}
        </h1>
        <p className="m-0 text-sm/5.5 text-text-muted">
          {t('shareholderTransactions.subtitle')}
        </p>
      </div>

      {/* فلاتر الفترة */}
      <div className="flex flex-col gap-3">
        <div
          role="group"
          aria-label={t('shareholderTransactions.periodsLabel')}
          className="flex flex-wrap items-center gap-2"
        >
          {PERIODS.map((key) => {
            const active = period === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => setPeriod(key)}
                className={cx(
                  'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-sm px-3.5 text-sm/5 transition-colors',
                  active
                    ? 'border border-primary bg-primary font-semibold text-on-primary'
                    : 'border border-border bg-surface font-medium text-text hover:bg-surface-2',
                )}
              >
                {key === 'custom' && <Calendar size={14} strokeWidth={1.5} aria-hidden="true" />}
                <span>{t(`shareholderTransactions.periods.${key}`)}</span>
              </button>
            );
          })}
        </div>

        {period === 'custom' && (
          <div className="grid grid-cols-1 gap-3 rounded-md border border-border bg-surface p-4 shadow-card sm:grid-cols-2 md:max-w-lg">
            <DatePicker
              id="tx-custom-from"
              label={t('shareholderTransactions.customFrom')}
              value={customFrom}
              max={customTo || undefined}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCustomFrom(e.target.value)}
            />
            <DatePicker
              id="tx-custom-to"
              label={t('shareholderTransactions.customTo')}
              value={customTo}
              min={customFrom || undefined}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCustomTo(e.target.value)}
            />
          </div>
        )}
      </div>

      {/* بطاقات الملخص الثلاث */}
      {summary && !query.isLoading && !query.isError && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex items-center gap-3.5 rounded-md border border-border bg-surface px-4 py-3.5 shadow-card sm:px-5 sm:py-4">
            <span
              aria-hidden="true"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-sm bg-success-soft text-success"
            >
              <ArrowDownLeft size={18} strokeWidth={1.75} />
            </span>
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-xs/4.5 text-text-muted">
                {t('shareholderTransactions.summary.totalIn')}
              </span>
              {hidden ? (
                maskValue
              ) : (
                <Amount
                  value={summary.totalIn}
                  currency={summary.currency}
                  showSign={summary.totalIn !== '0.00'}
                  tone={summary.totalIn === '0.00' ? 'heading' : 'profit'}
                  size="lg"
                />
              )}
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-md border border-border bg-surface px-4 py-3.5 shadow-card sm:px-5 sm:py-4">
            <span
              aria-hidden="true"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-sm bg-surface-2 text-text-muted"
            >
              <ArrowUpRight size={18} strokeWidth={1.75} />
            </span>
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-xs/4.5 text-text-muted">
                {t('shareholderTransactions.summary.totalOut')}
              </span>
              {hidden ? (
                maskValue
              ) : (
                <Amount
                  value={summary.totalOut}
                  currency={summary.currency}
                  tone={summary.totalOut === '0.00' ? 'heading' : 'negative'}
                  size="lg"
                />
              )}
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-md border border-border bg-surface px-4 py-3.5 shadow-card sm:px-5 sm:py-4">
            <span
              aria-hidden="true"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-sm bg-primary-soft text-primary-text"
            >
              <Wallet size={18} strokeWidth={1.75} />
            </span>
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-xs/4.5 text-text-muted">
                {t('shareholderTransactions.summary.currentBalance')}
              </span>
              {hidden ? (
                maskValue
              ) : (
                <Amount
                  value={summary.currentBalance}
                  currency={summary.currency}
                  tone="heading"
                  size="lg"
                />
              )}
            </div>
          </div>
        </div>
      )}

      <AsyncState
        isLoading={query.isLoading}
        isError={query.isError}
        isEmpty={rows.length === 0}
        onRetry={() => void query.refetch()}
        loadingFallback={<TransactionsSkeleton />}
        empty={{
          icon: <ArrowLeftRight size={36} strokeWidth={1.5} />,
          title: t('shareholderTransactions.emptyTitle'),
          description: t('shareholderTransactions.emptyDesc'),
          action:
            period !== 'all' ? (
              <Button variant="secondary" onClick={() => setPeriod('all')}>
                {t('shareholderTransactions.showAll')}
              </Button>
            ) : undefined,
        }}
      >
        <ResponsiveDataTable
          columns={columns}
          rows={rows}
          primaryKey="narration"
        />
      </AsyncState>
    </div>
  );
}
