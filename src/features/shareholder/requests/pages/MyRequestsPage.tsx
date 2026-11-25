import { useMemo, useState } from 'react';
import { Banknote, ChevronLeft, ClipboardList, Landmark, TrendingUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { AsyncState } from '@/components';
import { Amount, ResponsiveDataTable, Skeleton, StatusBadge, cx, type ResponsiveColumn } from '@/ui';
import { usePortfolio, type ShareholderOutletContext } from '@/features/shareholder/wallet';
import { CancelRequestDialog } from '../components/CancelRequestDialog.tsx';
import { CapitalRequestDrawer } from '../components/CapitalRequestDrawer.tsx';
import { useShareholderRequests } from '../hooks/useShareholderRequests.ts';
import { canCancelRequest, isActiveRequestStatus } from '../services/requestsService.ts';
import type { ShareholderRequestItem } from '../types/requests.types.ts';

type RequestsTab = 'current' | 'past';

function RequestsSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Skeleton height={32} width={160} />
        <Skeleton height={38} width={190} />
      </div>
      <div className="flex flex-col gap-3 rounded-md border border-border bg-surface p-5 shadow-card">
        <Skeleton height={52} />
        <Skeleton height={52} />
        <Skeleton height={52} />
      </div>
    </div>
  );
}

function RequestLeadingBadge({ item }: { item: ShareholderRequestItem }) {
  if (item.kind === 'capital_withdrawal' && isActiveRequestStatus(item.status) && item.daysRemaining != null) {
    return (
      <span
        aria-hidden="true"
        className="flex size-10 shrink-0 flex-col items-center justify-center rounded-full border-2 border-capital bg-surface leading-none"
      >
        <bdi dir="ltr" className="text-xs/3.5 font-semibold text-heading tabular-nums">
          {item.daysRemaining}
        </bdi>
      </span>
    );
  }
  if (item.kind === 'profit_withdrawal') {
    return (
      <span aria-hidden="true" className="inline-flex size-10 shrink-0 items-center justify-center rounded-sm bg-success-soft text-success">
        <Banknote size={18} strokeWidth={1.5} />
      </span>
    );
  }
  if (item.kind === 'reinvest') {
    return (
      <span aria-hidden="true" className="inline-flex size-10 shrink-0 items-center justify-center rounded-sm bg-capital-soft text-capital">
        <TrendingUp size={18} strokeWidth={1.5} />
      </span>
    );
  }
  return (
    <span aria-hidden="true" className="inline-flex size-10 shrink-0 items-center justify-center rounded-sm bg-capital-soft text-capital">
      <Landmark size={18} strokeWidth={1.5} />
    </span>
  );
}

/** شاشة «طلباتي» (/app/requests): الحالية والسابقة، تفاصيل طلب رأس المال في لوح جانبي، وإلغاء الطلب */
export function MyRequestsPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const hidden = (useOutletContext() as ShareholderOutletContext | undefined)?.hidden ?? false;
  const { query, cancelMutation } = useShareholderRequests();
  const portfolioQuery = usePortfolio();

  const [tab, setTab] = useState<RequestsTab>('current');
  const [selectedDrawerId, setSelectedDrawerId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<ShareholderRequestItem | null>(null);

  const items = query.data;
  const currentItems = useMemo(
    () => (items ?? []).filter((item) => isActiveRequestStatus(item.status)),
    [items],
  );
  const pastItems = useMemo(
    () => (items ?? []).filter((item) => !isActiveRequestStatus(item.status)),
    [items],
  );

  // يدعم الفتح المباشر من شاشة «طلب رأس مال قائم» عبر ?open=REQ-413
  const openParam = params.get('open');
  const drawerRequest = useMemo(() => {
    const all = items ?? [];
    if (selectedDrawerId) return all.find((i) => i.id === selectedDrawerId) ?? null;
    if (openParam) return all.find((i) => i.reference === openParam) ?? null;
    return null;
  }, [items, selectedDrawerId, openParam]);

  function closeDrawer() {
    setSelectedDrawerId(null);
    if (openParam) {
      const next = new URLSearchParams(params);
      next.delete('open');
      setParams(next, { replace: true });
    }
  }

  async function handleConfirmCancel() {
    if (!cancelTarget) return;
    const id = cancelTarget.id;
    await cancelMutation.mutateAsync(id);
    setCancelTarget(null);
    if (drawerRequest?.id === id) closeDrawer();
  }

  const visibleRows = tab === 'current' ? currentItems : pastItems;

  const columns = useMemo<ResponsiveColumn<ShareholderRequestItem>[]>(
    () => [
      {
        key: 'request',
        label: t('shareholderRequests.myRequests.columns.request'),
        render: (row) => (
          <div className="flex items-center gap-3">
            <RequestLeadingBadge item={row} />
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-sm/5 font-semibold text-heading">
                {t(`shareholderRequests.myRequests.kinds.${row.kind}`)}
              </span>
              <bdi dir="ltr" className="w-fit text-xs/4.5 text-text-muted tabular-nums">
                {row.reference}
              </bdi>
            </div>
          </div>
        ),
      },
      {
        key: 'date',
        label: t('shareholderRequests.myRequests.columns.date'),
        render: (row) => (
          <bdi dir="ltr" className="text-sm/5 text-text-muted tabular-nums">
            {row.createdDate}
          </bdi>
        ),
      },
      {
        key: 'amount',
        label: t('shareholderRequests.myRequests.columns.amount'),
        render: (row) =>
          hidden ? (
            <bdi dir="ltr" className="text-sm/5 text-text-muted tabular-nums">••••</bdi>
          ) : (
            <Amount
              value={row.amount}
              currency={row.currency}
              tone={row.kind === 'capital_withdrawal' ? 'capital' : 'heading'}
              className="font-semibold"
            />
          ),
      },
      {
        key: 'status',
        label: t('shareholderRequests.myRequests.columns.status'),
        render: (row) => {
          const badgeStatus =
            row.status === 'pending' || row.status === 'approved'
              ? 'pending'
              : row.status === 'ready'
                ? 'processing'
                : row.status === 'completed'
                  ? 'completed'
                  : row.status === 'rejected'
                    ? 'rejected'
                    : 'closed';
          const statusLabel =
            row.status === 'approved' && row.kind !== 'capital_withdrawal'
              ? t('shareholderRequests.myRequests.statuses.approvedProfit')
              : t(`shareholderRequests.myRequests.statuses.${row.status}`);
          return (
            <div className="flex flex-col items-start gap-1">
              <StatusBadge status={badgeStatus} label={statusLabel} />
              {row.kind === 'capital_withdrawal' && row.dueDate && isActiveRequestStatus(row.status) && (
                <span className="text-xs/4.5 text-text-muted">
                  {t('shareholderRequests.myRequests.dueLabel', { date: row.dueDate })}
                </span>
              )}
            </div>
          );
        },
      },
      {
        key: 'actions',
        label: '',
        align: 'end',
        render: (row) => {
          if (row.kind === 'capital_withdrawal' && isActiveRequestStatus(row.status)) {
            return (
              <button
                type="button"
                onClick={() => setSelectedDrawerId(row.id)}
                className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent px-2 py-1 text-sm/5 font-medium text-primary-text hover:underline"
              >
                <span>{t('shareholderRequests.myRequests.details')}</span>
                <ChevronLeft size={14} strokeWidth={1.5} className="ltr:rotate-180" aria-hidden="true" />
              </button>
            );
          }
          if (canCancelRequest(row)) {
            return (
              <button
                type="button"
                onClick={() => setCancelTarget(row)}
                className="cursor-pointer border-0 bg-transparent px-2 py-1 text-sm/5 font-medium text-danger hover:underline"
              >
                {t('shareholderRequests.myRequests.cancel')}
              </button>
            );
          }
          return null;
        },
      },
    ],
    [t, hidden],
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 text-2xl/8 font-semibold text-heading">
            {t('shareholderRequests.myRequests.title')}
          </h1>
          <p className="m-0 text-sm/5.5 text-text-muted">
            {t('shareholderRequests.myRequests.subtitle')}
          </p>
        </div>

        <div
          role="tablist"
          aria-label={t('shareholderRequests.myRequests.tabsLabel')}
          className="inline-flex w-fit items-center gap-1 rounded-md border border-border bg-surface-2 p-1"
        >
          {(
            [
              { key: 'current' as const, count: currentItems.length },
              { key: 'past' as const, count: pastItems.length },
            ]
          ).map(({ key, count }) => {
            const active = tab === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(key)}
                className={cx(
                  'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-sm border-0 px-3 text-sm/5 transition-colors',
                  active
                    ? 'bg-surface font-semibold text-heading shadow-card'
                    : 'bg-transparent font-medium text-text-muted hover:text-text',
                )}
              >
                <span>{t(`shareholderRequests.myRequests.tabs.${key}`)}</span>
                <bdi dir="ltr" className="text-xs/4.5 text-text-muted tabular-nums">{count}</bdi>
              </button>
            );
          })}
        </div>
      </div>

      <AsyncState
        isLoading={query.isLoading}
        isError={query.isError}
        isEmpty={visibleRows.length === 0}
        onRetry={() => void query.refetch()}
        loadingFallback={<RequestsSkeleton />}
        empty={{
          icon: <ClipboardList size={36} strokeWidth={1.5} />,
          title:
            tab === 'current'
              ? t('shareholderRequests.myRequests.emptyCurrentTitle')
              : t('shareholderRequests.myRequests.emptyPastTitle'),
          description:
            tab === 'current'
              ? t('shareholderRequests.myRequests.emptyCurrentDesc')
              : t('shareholderRequests.myRequests.emptyPastDesc'),
        }}
      >
        <ResponsiveDataTable
          columns={columns}
          rows={visibleRows}
          primaryKey="request"
          actionsKey="actions"
          onRowClick={(row) => {
            if (row.kind === 'capital_withdrawal' && isActiveRequestStatus(row.status)) {
              setSelectedDrawerId(row.id);
            }
          }}
        />
      </AsyncState>

      <CapitalRequestDrawer
        request={drawerRequest}
        totalCapital={portfolioQuery.data?.capital ?? '12000.00'}
        hidden={hidden}
        onClose={closeDrawer}
        onRequestCancel={(req) => setCancelTarget(req)}
      />

      <CancelRequestDialog
        request={cancelTarget}
        loading={cancelMutation.isPending}
        onCancel={() => setCancelTarget(null)}
        onConfirm={() => void handleConfirmCancel()}
      />
    </div>
  );
}
