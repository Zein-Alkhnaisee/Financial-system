import { useEffect, useMemo, useState } from 'react';
import { ClipboardList } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AsyncState } from '@/components';
import { env } from '@/configs/env';
import { PATHS, adminRequestPath } from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import { useCan } from '@/hooks/useCan';
import { usePagination } from '@/hooks/usePagination';
import {
  Alert,
  Amount,
  Button,
  DatePicker,
  EmptyState,
  Pagination,
  ResponsiveDataTable,
  SearchInput,
  Select,
  Skeleton,
  StatusBadge,
  Tabs,
  Toast,
  cx,
  formatAmount,
  type ResponsiveColumn,
} from '@/ui';
import { currencyLabel } from '@/utils';
import {
  ApproveRequestDialog,
  ConfirmDeliveryDialog,
  RejectRequestDialog,
  RequestDetailsDialog,
  ShortenGraceDialog,
} from '../components/RequestActionDialogs.tsx';
import { RequestsSummaryCards } from '../components/RequestsSummaryCards.tsx';
import { createIdempotencyKey, useAdminRequests } from '../hooks/useAdminRequests.ts';
import {
  computeAdminRequestsSummary,
  isAwaitingReceipt,
  isCapitalInGrace,
  isOpenRequestStatus,
  isReadyForDelivery,
} from '../services/adminRequestsApi.ts';
import type {
  AdminRequestRecord,
  AdminRequestStatusFilter,
  AdminRequestType,
  AdminRequestsScenario,
} from '../types/adminRequests.types.ts';

type TypeTab = 'all' | AdminRequestType;

interface ToastNotice {
  tone: 'success' | 'danger';
  message: string;
}

function RequestsPageSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Skeleton height={86} />
        <Skeleton height={86} />
        <Skeleton height={86} />
        <Skeleton height={86} />
      </div>
      <div className="flex flex-col gap-4 rounded-md border border-border bg-surface p-5 shadow-card">
        <Skeleton height={38} width={320} />
        <Skeleton height={44} />
        <Skeleton height={56} />
        <Skeleton height={56} />
        <Skeleton height={56} />
      </div>
    </div>
  );
}

const TYPE_DOT: Record<AdminRequestType, string> = {
  profit_withdrawal: 'bg-success',
  capital_withdrawal: 'bg-capital',
  reinvest: 'bg-primary',
  capital_increase: 'bg-primary',
};

const STATUS_BADGE_MAP: Record<AdminRequestRecord['status'], string> = {
  pending: 'pending',
  approved: 'processing',
  ready: 'completed',
  completed: 'completed',
  rejected: 'rejected',
  cancelled: 'closed',
};

/**
 * شاشة الطلبات للأدمن (/admin/requests — القسم 4.3 و6 وF19):
 * - متاحة فقط لمن يملك صلاحية requests.process.
 * - بطاقات ملخص (بانتظار المراجعة، جاهز للتسليم، رأس مال في المهلة، مستحق خلال 30 يومًا).
 * - تبويبات النوع + فلتر الحالة (افتراضيًا المفتوحة) والبحث بالمساهم والتاريخ.
 * - أزرار الإجراءات حسب الحالة والنوع فقط، ونوافذ التأكيد والتسليم والرفض وتقصير المهلة.
 */
export function AdminRequestsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const can = useCan();
  const [params] = useSearchParams();

  const canProcess = can(PERM.requestsProcess);
  const preview = env.useMocks ? params.get('preview') : null;
  const scenario: AdminRequestsScenario | undefined =
    preview === 'empty' || preview === 'error' ? preview : undefined;

  const initialTabParam = params.get('type') as TypeTab | null;
  const initialStatusParam = params.get('status') as AdminRequestStatusFilter | null;

  const [typeTab, setTypeTab] = useState<TypeTab>(
    initialTabParam &&
      ['all', 'profit_withdrawal', 'capital_withdrawal', 'reinvest', 'capital_increase'].includes(initialTabParam)
      ? initialTabParam
      : 'all',
  );
  const [statusFilter, setStatusFilter] = useState<AdminRequestStatusFilter>(
    initialStatusParam &&
      ['open', 'all', 'pending', 'approved', 'ready', 'completed', 'rejected', 'cancelled'].includes(
        initialStatusParam,
      )
      ? initialStatusParam
      : 'open',
  );
  const [search, setSearch] = useState(() => params.get('search') ?? '');
  const [fromDate, setFromDate] = useState('');

  const [approveTarget, setApproveTarget] = useState<AdminRequestRecord | null>(null);
  const [rejectTarget, setRejectTarget] = useState<AdminRequestRecord | null>(null);
  const [deliveryTarget, setDeliveryTarget] = useState<AdminRequestRecord | null>(null);
  const [detailsTarget, setDetailsTarget] = useState<AdminRequestRecord | null>(null);
  const [shortenTarget, setShortenTarget] = useState<AdminRequestRecord | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  useEffect(() => {
    if (!toast) return undefined;
    const id = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(id);
  }, [toast]);

  const { query, approveMutation, rejectMutation, deliverMutation, shortenMutation } =
    useAdminRequests(canProcess && preview !== 'loading', scenario);

  const allItems = useMemo(() => query.data ?? [], [query.data]);
  const summary = useMemo(() => computeAdminRequestsSummary(allItems), [allItems]);

  // الطلبات المطابقة لفلتر الحالة والبحث والتاريخ (قبل تبويب النوع لحساب عدادات التبويبات بدقة)
  const baseFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allItems.filter((item) => {
      if (statusFilter === 'open' && !isOpenRequestStatus(item.status)) return false;
      if (statusFilter !== 'open' && statusFilter !== 'all' && item.status !== statusFilter) {
        return false;
      }
      if (fromDate && item.createdAt.slice(0, 10) < fromDate) return false;
      if (q) {
        const hitName = item.shareholderName.toLowerCase().includes(q);
        const hitAcc = item.accountNumber.toLowerCase().includes(q);
        const hitRef = item.reference.toLowerCase().includes(q);
        if (!hitName && !hitAcc && !hitRef) return false;
      }
      return true;
    });
  }, [allItems, statusFilter, search, fromDate]);

  const tabCounts = useMemo(
    () => ({
      all: baseFiltered.length,
      profit_withdrawal: baseFiltered.filter((r) => r.type === 'profit_withdrawal').length,
      capital_withdrawal: baseFiltered.filter((r) => r.type === 'capital_withdrawal').length,
      reinvest: baseFiltered.filter((r) => r.type === 'reinvest').length,
      capital_increase: baseFiltered.filter((r) => r.type === 'capital_increase').length,
    }),
    [baseFiltered],
  );

  const visibleRows = useMemo(
    () => (typeTab === 'all' ? baseFiltered : baseFiltered.filter((r) => r.type === typeTab)),
    [baseFiltered, typeTab],
  );

  const pager = usePagination(visibleRows, { initialPerPage: 10 });

  const formatDaysLeft = (days: number, date: string) => {
    if (days === 1) return t('adminRequests.meta.daysRemainingOne', { date });
    if (days === 2) return t('adminRequests.meta.daysRemainingTwo', { date });
    return t('adminRequests.meta.daysRemaining', { days, date });
  };

  const columns = useMemo<ResponsiveColumn<AdminRequestRecord>[]>(
    () => [
      {
        key: 'request',
        label: t('adminRequests.columns.request'),
        render: (row) => (
          <div className="flex flex-col gap-0.5">
            <span className="inline-flex items-center gap-2 text-sm/5 font-semibold text-heading">
              <span
                aria-hidden="true"
                className={cx('size-2 shrink-0 rounded-full', TYPE_DOT[row.type])}
              />
              <span>{t(`adminRequests.types.${row.type}`)}</span>
            </span>
            <Link to={adminRequestPath(row.id)} className="w-fit text-xs/4.5 text-primary-text">
              <bdi dir="ltr" className="tabular-nums">
                {row.reference}
              </bdi>
            </Link>
          </div>
        ),
      },
      {
        key: 'shareholder',
        label: t('adminRequests.columns.shareholder'),
        render: (row) => (
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="font-semibold text-heading">{row.shareholderName}</span>
            <bdi dir="ltr" className="w-fit text-xs/4.5 text-text-muted tabular-nums">
              {row.accountNumber}
            </bdi>
          </div>
        ),
      },
      {
        key: 'amount',
        label: t('adminRequests.columns.amount'),
        render: (row) => {
          const unit = currencyLabel(row.currency);
          const tone = row.type === 'capital_withdrawal' || row.type === 'capital_increase' ? 'capital' : 'profit';
          let hintText: string;
          if (row.type === 'profit_withdrawal') {
            hintText = t('adminRequests.balanceHints.availableProfit', {
              amount: formatAmount(row.shareholderAvailableProfit).text,
            });
          } else if (row.type === 'capital_increase') {
            const method = row.deliveryMethod ? t(`adminRequests.deliveryMethods.${row.deliveryMethod}`) : '';
            hintText = row.receiptDeadline
              ? t('adminRequests.balanceHints.increaseDeadline', { method, date: row.receiptDeadline })
              : t('adminRequests.balanceHints.increaseIntent', { method });
          } else if (row.type === 'reinvest') {
            hintText = t('adminRequests.balanceHints.reinvestBoth', {
              profit: formatAmount(row.shareholderAvailableProfit).text,
              capital: formatAmount(row.shareholderCapital).text,
            });
          } else {
            const capText =
              row.currency === 'GOLD'
                ? `${formatAmount(row.shareholderCapital).text.replace(/\.00$/, '')} ${unit}`
                : `${formatAmount(row.shareholderCapital).text} ${unit}`;
            hintText = t('adminRequests.balanceHints.capital', { amount: capText });
          }

          return (
            <div className="flex flex-col items-start gap-0.5">
              <Amount value={row.amount} currency={unit} tone={tone} className="font-semibold" />
              <span className="text-xs/4.5 text-text-muted">{hintText}</span>
            </div>
          );
        },
      },
      {
        key: 'createdAt',
        label: t('adminRequests.columns.createdAt'),
        render: (row) => (
          <bdi dir="ltr" className="text-sm/5 text-text-muted tabular-nums">
            {row.createdAt}
          </bdi>
        ),
      },
      {
        key: 'status',
        label: t('adminRequests.columns.status'),
        render: (row) => (
          <div className="flex flex-col items-start gap-1">
            <StatusBadge
              status={STATUS_BADGE_MAP[row.status]}
              label={isAwaitingReceipt(row) ? t('adminRequests.meta.awaitingReceipt') : t(`adminRequests.statuses.${row.status}`)}
            />
            {row.type === 'capital_withdrawal' && row.status === 'ready' && row.dueDate && (
              <span className="text-xs/4.5 text-text-muted">
                {t('adminRequests.meta.maturedOn', { date: row.dueDate })}
              </span>
            )}
            {isCapitalInGrace(row) && row.dueDate && (
              <span className="inline-flex items-center rounded-sm bg-surface-2 px-2 py-0.5 text-xs/4.5 text-text-muted tabular-nums">
                {formatDaysLeft(row.daysRemaining ?? 0, row.dueDate)}
              </span>
            )}
            {row.status === 'completed' && row.deliveryReference && row.deliveryMethod && (
              <span className="text-xs/4.5 text-text-muted">
                {t('adminRequests.meta.deliveredInfo', {
                  method: t(`adminRequests.deliveryMethods.${row.deliveryMethod}`),
                  reference: row.deliveryReference,
                })}
              </span>
            )}
            {row.status === 'rejected' && row.rejectionReason && (
              <span className="max-w-56 truncate text-xs/4.5 text-danger" title={row.rejectionReason}>
                {t('adminRequests.meta.rejectedReason', { reason: row.rejectionReason })}
              </span>
            )}
          </div>
        ),
      },
      {
        key: 'actions',
        label: '',
        align: 'end',
        render: (row) => {
          const details = row.type === 'capital_increase' && (
            <Button variant="ghost" size="sm" onClick={() => setDetailsTarget(row)}>
              {t('adminRequests.actions.details')}
            </Button>
          );

          if (row.status === 'pending') {
            return (
              <div className="inline-flex items-center justify-end gap-1.5">
                <Button variant="primary" size="sm" onClick={() => setApproveTarget(row)}>
                  {t('adminRequests.actions.approve')}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-danger enabled:hover:bg-danger-soft"
                  onClick={() => setRejectTarget(row)}
                >
                  {t('adminRequests.actions.reject')}
                </Button>
                {details}
              </div>
            );
          }

          if (isAwaitingReceipt(row)) {
            return (
              <div className="inline-flex items-center justify-end gap-1.5">
                <Button variant="accent" size="sm" onClick={() => setDeliveryTarget(row)}>
                  {t('adminRequests.actions.confirmReceipt')}
                </Button>
                {details}
              </div>
            );
          }

          if (isReadyForDelivery(row)) {
            return (
              <Button variant="accent" size="sm" onClick={() => setDeliveryTarget(row)}>
                {t('adminRequests.actions.confirmDelivery')}
              </Button>
            );
          }

          if (isCapitalInGrace(row)) {
            return (
              <Button variant="secondary" size="sm" onClick={() => setShortenTarget(row)}>
                {t('adminRequests.actions.shortenGrace')}
              </Button>
            );
          }

          return <span className="text-xs text-text-muted">—</span>;
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t],
  );

  if (!canProcess) {
    return (
      <Alert
        tone="warning"
        title={t('adminRequests.guard.title')}
        action={
          <Button variant="secondary" size="sm" onClick={() => navigate(PATHS.admin.home)}>
            {t('common.backToHome')}
          </Button>
        }
      >
        {t('adminRequests.guard.body')}
      </Alert>
    );
  }

  const isLoading = preview === 'loading' || query.isLoading;
  const isError = !isLoading && (preview === 'error' || query.isError);
  const hasSecondaryFilters = search.trim().length > 0 || fromDate.length > 0 || statusFilter !== 'open';

  async function handleConfirmApprove(req: AdminRequestRecord) {
    await approveMutation.mutateAsync({
      requestId: req.id,
      idempotencyKey: createIdempotencyKey(),
    });
    setApproveTarget(null);
    setToast({
      tone: 'success',
      message:
        req.type === 'reinvest'
          ? t('adminRequests.approveDialog.toastReinvest', { reference: req.reference })
          : t('adminRequests.approveDialog.toast', { reference: req.reference }),
    });
  }

  async function handleConfirmReject(req: AdminRequestRecord, reason: string) {
    await rejectMutation.mutateAsync({
      requestId: req.id,
      reason,
      idempotencyKey: createIdempotencyKey(),
    });
    setRejectTarget(null);
    setToast({
      tone: 'success',
      message: t('adminRequests.rejectDialog.toast', { reference: req.reference }),
    });
  }

  async function handleConfirmDelivery(data: {
    request: AdminRequestRecord;
    method: 'cash_office' | 'bank_transfer' | 'company_transfer';
    reference: string;
    deliveredAt: string;
    note?: string;
  }) {
    await deliverMutation.mutateAsync({
      requestId: data.request.id,
      method: data.method,
      reference: data.reference,
      deliveredAt: data.deliveredAt,
      note: data.note,
      idempotencyKey: createIdempotencyKey(),
    });
    setDeliveryTarget(null);
    setToast({
      tone: 'success',
      message: t(data.request.type === 'capital_increase' ? 'adminRequests.receiptDialog.toast' : 'adminRequests.deliveryDialog.toast', { reference: data.request.reference }),
    });
  }

  async function handleConfirmShorten(data: {
    request: AdminRequestRecord;
    newDueDate: string;
    reason: string;
  }) {
    const updated = await shortenMutation.mutateAsync({
      requestId: data.request.id,
      newDueDate: data.newDueDate,
      reason: data.reason,
      idempotencyKey: createIdempotencyKey(),
    });
    setShortenTarget(null);
    setToast({
      tone: 'success',
      message:
        updated.status === 'ready'
          ? t('adminRequests.shortenDialog.toastReady', { reference: data.request.reference })
          : t('adminRequests.shortenDialog.toast', {
              reference: data.request.reference,
              date: data.newDueDate,
            }),
    });
  }

  return (
    <div className="flex flex-1 flex-col gap-5">
      <AsyncState
        isLoading={isLoading}
        isError={isError}
        isEmpty={false}
        onRetry={() => void query.refetch()}
        loadingFallback={<RequestsPageSkeleton />}
        errorTitle={t('adminRequests.error.title')}
        errorMessage={t('adminRequests.error.body')}
      >
        {allItems.length === 0 ? (
          <section className="rounded-md border border-border bg-surface shadow-card">
            <EmptyState
              title={t('adminRequests.empty.noRequestsTitle')}
              description={t('adminRequests.empty.noRequestsDescription')}
            />
          </section>
        ) : (
          <>
            <RequestsSummaryCards summary={summary} />

            <section className="flex flex-1 flex-col rounded-md border border-border bg-surface shadow-card">
          <div className="px-2 pt-2 sm:px-4 sm:pt-3">
            <Tabs
              id="admin-requests-type-tabs"
              label={t('adminRequests.tabs.label')}
              activeKey={typeTab}
              onChange={(key: string) => setTypeTab(key as TypeTab)}
              tabs={[
                { key: 'all', label: t('adminRequests.tabs.all'), count: tabCounts.all },
                {
                  key: 'profit_withdrawal',
                  label: t('adminRequests.tabs.profit_withdrawal'),
                  count: tabCounts.profit_withdrawal,
                },
                {
                  key: 'capital_withdrawal',
                  label: t('adminRequests.tabs.capital_withdrawal'),
                  count: tabCounts.capital_withdrawal,
                },
                {
                  key: 'reinvest',
                  label: t('adminRequests.tabs.reinvest'),
                  count: tabCounts.reinvest,
                },
                {
                  key: 'capital_increase',
                  label: t('adminRequests.tabs.capital_increase'),
                  count: tabCounts.capital_increase,
                },
              ]}
            />
          </div>

          {/* شريط الفلاتر وملاحظة القاعدة المالية */}
          <div className="flex flex-col gap-3 border-b border-border px-4 py-4 sm:px-5">
            <div
              role="search"
              className="flex flex-col gap-3"
            >
              <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:min-w-0 lg:flex-1 lg:flex-wrap lg:items-end">
                <div className="lg:w-52">
                  <Select
                    id="requests-status-filter"
                    label={t('adminRequests.filters.statusLabel')}
                    value={statusFilter}
                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                      setStatusFilter(e.target.value as AdminRequestStatusFilter)
                    }
                    options={[
                      { value: 'open', label: t('adminRequests.filters.statuses.open') },
                      { value: 'pending', label: t('adminRequests.filters.statuses.pending') },
                      { value: 'approved', label: t('adminRequests.filters.statuses.approved') },
                      { value: 'ready', label: t('adminRequests.filters.statuses.ready') },
                      { value: 'completed', label: t('adminRequests.filters.statuses.completed') },
                      { value: 'rejected', label: t('adminRequests.filters.statuses.rejected') },
                      { value: 'cancelled', label: t('adminRequests.filters.statuses.cancelled') },
                      { value: 'all', label: t('adminRequests.filters.statuses.all') },
                    ]}
                  />
                </div>

                <div className="lg:min-w-56 lg:flex-1">
                  <SearchInput
                    id="requests-search-input"
                    label={t('adminRequests.filters.searchLabel')}
                    placeholder={t('adminRequests.filters.searchPlaceholder')}
                    value={search}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
                  />
                </div>

                <div className="lg:w-44">
                  <DatePicker
                    id="requests-from-date"
                    label={t('adminRequests.filters.dateLabel')}
                    value={fromDate}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFromDate(e.target.value)}
                  />
                </div>

                {hasSecondaryFilters && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setStatusFilter('open');
                      setSearch('');
                      setFromDate('');
                    }}
                    className="w-fit lg:mb-1"
                  >
                    {t('adminRequests.filters.clear')}
                  </Button>
                )}
              </div>

              <p className="m-0 text-xs/5 text-text-muted ">
                {t('adminRequests.filters.policyNote')}
              </p>
            </div>
          </div>

          <div className="flex-1 p-3 sm:p-5">
            {visibleRows.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-10 text-center">
                <span className="text-text-muted" aria-hidden="true">
                  <ClipboardList size={36} strokeWidth={1.5} />
                </span>
                <h2 className="m-0 text-base/6 font-semibold text-heading">
                  {statusFilter === 'open' && !search && !fromDate && typeTab === 'all'
                    ? t('adminRequests.empty.openTitle')
                    : t('adminRequests.empty.title')}
                </h2>
                <p className="m-0 max-w-md text-sm/5.5 text-text-muted">
                  {statusFilter === 'open' && !search && !fromDate && typeTab === 'all'
                    ? t('adminRequests.empty.openDescription')
                    : t('adminRequests.empty.description')}
                </p>
              </div>
            ) : (
              <ResponsiveDataTable
                columns={columns}
                rows={pager.pageItems}
                primaryKey="request"
                actionsKey="actions"
                tableMinWidth={860}
              />
            )}
          </div>

          {pager.total > pager.perPage && (
            <Pagination
              embedded
              className="mt-auto"
              page={pager.page}
              lastPage={pager.lastPage}
              perPage={pager.perPage}
              total={pager.total}
              pageSizeOptions={[10, 20, 50]}
              onChange={pager.setPage}
              onPerPageChange={pager.setPerPage}
            />
          )}
        </section>
          </>
        )}
      </AsyncState>

      <ApproveRequestDialog
        key={approveTarget?.id ?? 'approve-closed'}
        request={approveTarget}
        loading={approveMutation.isPending}
        onCancel={() => setApproveTarget(null)}
        onConfirm={(req) => void handleConfirmApprove(req)}
      />

      <RejectRequestDialog
        key={rejectTarget?.id ?? 'reject-closed'}
        request={rejectTarget}
        loading={rejectMutation.isPending}
        onCancel={() => setRejectTarget(null)}
        onConfirm={(req, reason) => void handleConfirmReject(req, reason)}
      />

      <ConfirmDeliveryDialog
        key={deliveryTarget?.id ?? 'delivery-closed'}
        request={deliveryTarget}
        loading={deliverMutation.isPending}
        onCancel={() => setDeliveryTarget(null)}
        onConfirm={(data) => void handleConfirmDelivery(data)}
      />

      <RequestDetailsDialog request={detailsTarget} onClose={() => setDetailsTarget(null)} />

      <ShortenGraceDialog
        key={shortenTarget?.id ?? 'shorten-closed'}
        request={shortenTarget}
        loading={shortenMutation.isPending}
        onCancel={() => setShortenTarget(null)}
        onConfirm={(data) => void handleConfirmShorten(data)}
      />

      {toast && (
        <div className="fixed inset-x-4 bottom-4 z-(--z-toast) sm:inset-x-auto sm:bottom-6 sm:end-6">
          <Toast tone={toast.tone} message={toast.message} onClose={() => setToast(null)} />
        </div>
      )}
    </div>
  );
}
