import { useMemo, useState, type ChangeEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import {
  Amount,
  Button,
  DatePicker,
  EmptyState,
  Pagination,
  ResponsiveDataTable,
  SearchInput,
  Select,
  type ResponsiveColumn,
} from '@/ui';
import { AsyncState } from '@/components';
import { env } from '@/configs/env';
import { PERM } from '@/configs/permissions';
import { useCan } from '@/hooks/useCan';
import { usePagination } from '@/hooks/usePagination';
import { currencyLabel } from '@/utils';
import { AuditLogDetailDrawer } from '../components/AuditLogDetailDrawer.tsx';
import { AuditLogsSkeleton } from '../components/AuditLogsSkeleton.tsx';
import { getAuditActions, getAuditLogs } from '../services/auditLogsApi.ts';
import type { AuditActionType, AuditLogEntry } from '../types/auditLogs.types.ts';

type ActionFilter = string;

const ACTION_OPTIONS: AuditActionType[] = [
  'capital_deposit',
  'shareholder_create',
  'admin_invite',
  'phone_change',
  'shareholder_suspend',
  'permissions_change',
  'admin_suspend',
  'profit_distribute',
  'request_approve',
];

function renderSummaryChange(entry: AuditLogEntry, capitalPrefix: string, isRtl: boolean) {
  const { summary } = entry;
  if (summary.kind === 'money_add' && summary.amount && summary.currency) {
    return (
      <Amount
        value={summary.amount}
        currency={currencyLabel(summary.currency)}
        showSign
        tone="profit"
        className="font-medium"
      />
    );
  }
  if (summary.kind === 'capital_init' && summary.amount && summary.currency) {
    return (
      <span className="inline-flex flex-wrap items-baseline gap-1 font-medium text-success">
        <span>{capitalPrefix}</span>
        <Amount
          value={summary.amount}
          currency={currencyLabel(summary.currency)}
          tone="profit"
          className="font-medium"
        />
      </span>
    );
  }
  if (summary.kind === 'added_text' && summary.after) {
    return <span className="font-medium text-success">{summary.after}</span>;
  }

  const arrow = isRtl ? '←' : '→';
  const beforePill =
    'inline-flex items-center rounded-full border border-border bg-surface-2 px-2.5 py-0.5 text-xs/5 font-medium text-text-muted';
  const afterPill =
    'inline-flex items-center rounded-full bg-success-soft px-2.5 py-0.5 text-xs/5 font-semibold text-success';

  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {summary.before &&
        (summary.isLtr ? (
          <bdi dir="ltr" className={`${beforePill} tabular-nums`}>
            {summary.before}
          </bdi>
        ) : (
          <span className={beforePill}>{summary.before}</span>
        ))}
      {summary.before && summary.after && (
        <span className="text-xs text-text-muted/80" aria-hidden="true">
          {arrow}
        </span>
      )}
      {summary.after &&
        (summary.isLtr ? (
          <bdi dir="ltr" className={`${afterPill} tabular-nums`}>
            {summary.after}
          </bdi>
        ) : (
          <span className={afterPill}>{summary.after}</span>
        ))}
    </span>
  );
}

/**
 * شاشة سجل التدقيق (/admin/audit-logs — F14):
 * للقراءة فقط، مع فلاتر البحث والعملية والفترة، ولوح جانبي يعرض القيم قبل وبعد
 */
export function AuditLogsPage() {
  const { t, i18n } = useTranslation();
  const can = useCan();
  const [params, setParams] = useSearchParams();

  const canView = can(PERM.auditView);
  const preview = env.useMocks ? params.get('preview') : null;
  const isRtl = i18n.dir() === 'rtl';

  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState<ActionFilter>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [selectedEntry, setSelectedEntry] = useState<AuditLogEntry | null>(null);

  // الفعل والفترة يُرسلان للخادم، والبحث النصي يبقى على المحمّل
  const serverFilters = useMemo(
    () => ({ action: actionFilter === 'all' ? undefined : actionFilter, from: fromDate || undefined, to: toDate || undefined }),
    [actionFilter, fromDate, toDate],
  );
  const query = useQuery({
    queryKey: ['admin', 'audit-logs', preview, serverFilters],
    queryFn: () => getAuditLogs(preview, serverFilters),
    enabled: canView && preview !== 'loading',
    placeholderData: (prev) => prev,
  });
  const actionsQuery = useQuery({ queryKey: ['admin', 'audit-actions'], queryFn: getAuditActions, enabled: canView, staleTime: 5 * 60_000 });
  const actionOptions = actionsQuery.data
    ? actionsQuery.data.map((a) => ({ value: a.action, label: a.label }))
    : ACTION_OPTIONS.map((a) => ({ value: a, label: t(`auditLogs.actions.${a}`) }));

  const allItems = useMemo(() => query.data?.items ?? [], [query.data]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allItems.filter((item) => {
      if (actionFilter !== 'all' && item.action !== actionFilter) return false;
      if (fromDate && item.dateOnly < fromDate) return false;
      if (toDate && item.dateOnly > toDate) return false;
      if (q) {
        const hay = `${item.actorName} ${item.targetLabel} ${item.reference}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allItems, search, actionFilter, fromDate, toDate]);

  const pager = usePagination(filteredItems, { initialPerPage: 25 });
  const hasFilters = Boolean(search.trim() || actionFilter !== 'all' || fromDate || toDate);

  function clearFilters() {
    setSearch('');
    setActionFilter('all');
    setFromDate('');
    setToDate('');
    if (params.get('preview') === 'empty') {
      const next = new URLSearchParams(params);
      next.delete('preview');
      setParams(next, { replace: true });
    }
  }

  const columns = useMemo<ResponsiveColumn<AuditLogEntry>[]>(
    () => [
      {
        key: 'occurredAt',
        label: t('auditLogs.columns.time'),
        render: (row) => (
          <bdi dir="ltr" className="text-xs/5 whitespace-nowrap text-text-muted tabular-nums">
            {row.occurredAt}
          </bdi>
        ),
      },
      {
        key: 'actorName',
        label: t('auditLogs.columns.actor'),
        render: (row) => <span className="font-semibold text-heading">{row.actorName}</span>,
      },
      {
        key: 'action',
        label: t('auditLogs.columns.action'),
        render: (row) => (
          <span className="font-medium text-primary-text">
            {row.actionLabel ?? t(`auditLogs.actions.${row.action}`)}
          </span>
        ),
      },
      {
        key: 'targetLabel',
        label: t('auditLogs.columns.target'),
        render: (row) =>
          row.targetIsLtr ? (
            <bdi dir="ltr" className="text-text">
              {row.targetLabel}
            </bdi>
          ) : (
            <span className="text-text">{row.targetLabel}</span>
          ),
      },
      {
        key: 'change',
        label: t('auditLogs.columns.change'),
        render: (row) => renderSummaryChange(row, t('auditLogs.capitalPrefix'), isRtl),
      },
    ],
    [t, isRtl],
  );

  if (!canView) {
    return (
      <section className="rounded-md border border-border bg-surface p-6 shadow-card">
        <EmptyState
          title={t('auditLogs.guardTitle')}
          description={t('auditLogs.guardBody')}
        />
      </section>
    );
  }

  const isLoading = preview === 'loading' || query.isLoading;

  return (
    <div className="flex flex-1 flex-col gap-4">
      <p className="m-0 text-center text-sm/5.5 text-text-muted">{t('auditLogs.subtitle')}</p>

      {/* شريط الفلاتر */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
        <div className="min-w-0 flex-1">
          <SearchInput
            id="audit-search"
            label={t('auditLogs.filters.searchLabel')}
            placeholder={t('auditLogs.filters.searchPlaceholder')}
            value={search}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:flex lg:flex-wrap lg:items-end">
          <div className="lg:w-36">
            <Select
              id="audit-action"
              label={t('auditLogs.filters.actionLabel')}
              value={actionFilter}
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                setActionFilter(e.target.value as ActionFilter)
              }
              options={[
                { value: 'all', label: t('auditLogs.filters.allActions') },
                ...actionOptions,
              ]}
            />
          </div>

          <div className="lg:w-40">
            <DatePicker
              id="audit-from"
              label={t('auditLogs.filters.fromDate')}
              value={fromDate}
              max={toDate || undefined}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setFromDate(e.target.value)}
            />
          </div>

          <div className="lg:w-40">
            <DatePicker
              id="audit-to"
              label={t('auditLogs.filters.toDate')}
              value={toDate}
              min={fromDate || undefined}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setToDate(e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 lg:pb-2">
          <span className="text-xs/5 whitespace-nowrap text-text-muted tabular-nums">
            {t('auditLogs.filters.count', { count: filteredItems.length })}
          </span>
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              {t('auditLogs.filters.clear')}
            </Button>
          )}
        </div>
      </div>

      <AsyncState
        isLoading={isLoading}
        isError={query.isError}
        isEmpty={false}
        loadingFallback={<AuditLogsSkeleton />}
        errorTitle={t('auditLogs.error.title')}
        errorMessage={
          <>
            {t('auditLogs.error.bodyPrefix')}{' '}
            <bdi dir="ltr" className="font-mono font-medium">
              ERR-500-7F3A
            </bdi>
            .
          </>
        }
        onRetry={() => query.refetch()}
      >
        {filteredItems.length === 0 ? (
          <section className="rounded-md border border-border bg-surface p-6 shadow-card">
            <EmptyState
              title={t('auditLogs.noMatchTitle')}
              description={t('auditLogs.noMatchBody')}
              action={
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  {t('auditLogs.filters.clear')}
                </Button>
              }
            />
          </section>
        ) : (
          <div className="flex flex-col gap-3">
            <ResponsiveDataTable
              columns={columns}
              rows={pager.pageItems}
              primaryKey="action"
              onRowClick={(row: AuditLogEntry) => setSelectedEntry(row)}
            />

            <Pagination
              page={pager.page}
              lastPage={pager.lastPage}
              total={pager.total}
              perPage={pager.perPage}
              onChange={pager.setPage}
              onPerPageChange={pager.setPerPage}
            />
          </div>
        )}
      </AsyncState>

      <AuditLogDetailDrawer
        entry={selectedEntry}
        onClose={() => setSelectedEntry(null)}
      />
    </div>
  );
}
