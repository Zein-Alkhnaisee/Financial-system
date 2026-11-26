import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Check, Copy, Eye, FileDown, Printer } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AsyncState } from '@/components';
import { PATHS } from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import { useCan } from '@/hooks/useCan';
import { useHeaderActions, useHeaderMeta } from '@/layouts/DashboardLayout';
import { useAuthStore } from '@/store/authStore';
import type { Currency } from '@/types/money';
import {
  Alert,
  Amount,
  Button,
  DatePicker,
  DropdownMenu,
  EmptyState,
  ResponsiveDataTable,
  Select,
  Skeleton,
  StatusBadge,
  Tabs,
  Toast,
  type ResponsiveColumn,
} from '@/ui';
import { currencyLabel } from '@/utils';
import { addAmounts } from '@/features/shareholder/requests/utils/moneyMath';
import '@/features/admin/statements/components/statements.print.css';
import { PrintableStatementSheet } from '../components/PrintableStatementSheet.tsx';
import {
  DepositCapitalDialog,
  EditShareholderDialog,
  ShareholderStatusDialog,
  type DepositCapitalPayload,
} from '../components/ShareholderDialogs.tsx';
import { ShareholderWalletCard } from '../components/ShareholderWalletCard.tsx';
import { StatementExportDialog } from '../components/StatementExportDialog.tsx';
import {
  buildPrintableStatement,
  currencyLongName,
  getShareholderDetails,
} from '../services/shareholderDetailsApi.ts';
import type {
  ShareholderDetailsData,
  ShareholderProfileRequest,
  ShareholderStatementTx,
  ShareholderStatementTxType,
} from '../types/shareholderDetails.types.ts';
import type { ShareholderRecord, ShareholderStatus } from '../types/shareholders.types.ts';

type ProfileTab = 'requests' | 'statement' | 'info';

const STATUS_BADGE_MAP: Record<ShareholderProfileRequest['status'], string> = {
  pending: 'pending',
  approved: 'processing',
  ready: 'completed',
  completed: 'completed',
  rejected: 'rejected',
  cancelled: 'closed',
};

function ShareholderDetailsSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-5">
      <Skeleton height={110} />
      <Skeleton height={210} />
      <Skeleton height={260} />
    </div>
  );
}

/**
 * صفحة تفاصيل المساهم (/admin/shareholders/:shareholderId — F12 + تبويب الطلبات F19 + كشف الحساب A4):
 * - بطاقة بيانات الهوية (رقم الحساب مع نسخ، الحالة، العملة، الهاتف، تاريخ الانضمام، أضافه).
 * - بطاقة محفظة لكل عملة (رأس المال، الربح المتاح، المتاح للسحب الآن مع المحجوز، وإجمالي الرصيد).
 * - تبويبات: الطلبات (مع رابط معالجة الطلبات)، كشف الحساب (مع الفلاتر وطباعة/تصدير/معاينة A4)، والبيانات.
 */
export function ShareholderDetailsPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { shareholderId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const can = useCan();
  const currentUser = useAuthStore((s) => s.user);

  const isSuper = can(PERM.securityView);
  const canDeposit = can(PERM.capitalDeposit) || isSuper;
  const canEdit = can(PERM.shareholdersEdit) || isSuper;
  const canSuspend = can(PERM.shareholdersSuspend) || isSuper;
  const canProcessRequests = can(PERM.requestsProcess) || isSuper;

  const queryKey = useMemo(() => ['admin', 'shareholder-details', shareholderId] as const, [shareholderId]);
  const query = useQuery({
    queryKey,
    queryFn: () => getShareholderDetails(shareholderId),
    enabled: Boolean(shareholderId),
  });

  const details = query.data ?? null;
  const shareholder = details?.shareholder ?? null;

  const tabParam = searchParams.get('tab');
  const activeTab: ProfileTab =
    tabParam === 'statement' || tabParam === 'info' || tabParam === 'requests'
      ? tabParam
      : 'requests';

  const setActiveTab = (next: ProfileTab) => {
    setSearchParams(
      (prev) => {
        const updated = new URLSearchParams(prev);
        updated.set('tab', next);
        return updated;
      },
      { replace: true },
    );
  };
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [depositOpen, setDepositOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // فلاتر تبويب كشف الحساب
  const [txCurrency, setTxCurrency] = useState<'all' | Currency>('all');
  const [txType, setTxType] = useState<'all' | ShareholderStatementTxType>('all');
  const [txFrom, setTxFrom] = useState('2026-06-01');
  const [txTo, setTxTo] = useState('2026-11-18');
  const [showA4Preview, setShowA4Preview] = useState(false);
  const [exportModal, setExportModal] = useState<'print' | 'pdf' | null>(null);

  useEffect(() => {
    if (!copiedAccount) return undefined;
    const id = window.setTimeout(() => setCopiedAccount(false), 2000);
    return () => window.clearTimeout(id);
  }, [copiedAccount]);

  useEffect(() => {
    if (!toastMessage) return undefined;
    const id = window.setTimeout(() => setToastMessage(null), 4500);
    return () => window.clearTimeout(id);
  }, [toastMessage]);

  useHeaderMeta(
    shareholder
      ? {
          title: shareholder.name,
          breadcrumb: [
            { label: t('nav.shareholders'), href: `#${PATHS.admin.shareholders}` },
            { label: shareholder.name },
          ],
        }
      : null,
  );

  const isSuspended = shareholder?.status === 'suspended';

  const headerActions = useMemo(() => {
    if (!shareholder) return null;
    const menuItems: Array<{
      key: string;
      label: string;
      tone?: 'danger';
      onSelect: () => void;
    }> = [];
    if (canEdit) {
      menuItems.push({
        key: 'edit',
        label: t('shareholders.actions.edit'),
        onSelect: () => setEditOpen(true),
      });
    }
    if (canSuspend) {
      menuItems.push({
        key: 'toggle-status',
        label:
          shareholder.status === 'active'
            ? t('shareholders.actions.suspend')
            : t('shareholders.actions.reactivate'),
        tone: shareholder.status === 'active' ? 'danger' : undefined,
        onSelect: () => setStatusOpen(true),
      });
    }

    return (
      <div className="flex items-center gap-2">
        {canDeposit && !isSuspended && (
          <Button variant="accent" size="sm" onClick={() => setDepositOpen(true)}>
            {t('shareholders.details.depositButton')}
          </Button>
        )}
        {menuItems.length > 0 && (
          <DropdownMenu
            label={t('shareholders.details.moreActions')}
            items={menuItems}
          />
        )}
      </div>
    );
  }, [shareholder, canDeposit, canEdit, canSuspend, isSuspended, t]);

  useHeaderActions(headerActions);

  async function handleCopyAccount(accountNumber: string) {
    try {
      await navigator.clipboard?.writeText(accountNumber);
    } catch {
      /* الحافظة قد لا تتوفر في بعض البيئات */
    }
    setCopiedAccount(true);
  }

  function handleConfirmDeposit(payload: DepositCapitalPayload) {
    queryClient.setQueryData<ShareholderDetailsData | null>(queryKey, (old) => {
      if (!old) return old;
      const nextWallets = old.wallets.map((w) => {
        if (w.currency !== payload.currency) return w;
        const nextCapital = addAmounts(w.capital, payload.amount);
        return {
          ...w,
          capital: nextCapital,
          totalBalance: addAmounts(nextCapital, w.profit),
        };
      });
      const nextShareholderWallets = old.shareholder.wallets.map((w) =>
        w.currency === payload.currency
          ? { ...w, capital: addAmounts(w.capital, payload.amount) }
          : w,
      );
      const updatedWallet = nextWallets.find((w) => w.currency === payload.currency);
      const newTx: ShareholderStatementTx = {
        id: `tx-dep-${Date.now()}`,
        serialNo: (old.transactions[old.transactions.length - 1]?.serialNo ?? 1161) + 1,
        documentNo: `DEP-2026-000${Math.floor(400 + Math.random() * 500)}`,
        effectiveDate: payload.date,
        type: 'capital_deposit',
        bucket: 'capital',
        narration: payload.note,
        currency: payload.currency,
        debit: null,
        credit: payload.amount,
        balanceAfter: updatedWallet?.totalBalance ?? payload.amount,
        createdBy: currentUser?.name ?? old.addedBy,
      };
      return {
        ...old,
        shareholder: { ...old.shareholder, wallets: nextShareholderWallets },
        wallets: nextWallets,
        transactions: [...old.transactions, newTx],
      };
    });
    setDepositOpen(false);
    setToastMessage(t('shareholders.depositDialog.successToast'));
  }

  function handleSaveEdit(_id: string, patch: { name: string; phone: string; notes: string }) {
    queryClient.setQueryData<ShareholderDetailsData | null>(queryKey, (old) => {
      if (!old) return old;
      return {
        ...old,
        shareholder: { ...old.shareholder, ...patch },
      };
    });
    setEditOpen(false);
    setToastMessage(t('shareholders.editDialog.savedToast'));
  }

  function handleConfirmStatus(target: ShareholderRecord) {
    const nextStatus: ShareholderStatus = target.status === 'active' ? 'suspended' : 'active';
    queryClient.setQueryData<ShareholderDetailsData | null>(queryKey, (old) => {
      if (!old) return old;
      return {
        ...old,
        shareholder: { ...old.shareholder, status: nextStatus },
      };
    });
    setStatusOpen(false);
    setToastMessage(
      nextStatus === 'active'
        ? t('shareholders.statusDialog.reactivatedToast', { name: target.name })
        : t('shareholders.statusDialog.suspendedToast', { name: target.name }),
    );
  }

  const openRequestsCount = useMemo(
    () =>
      (details?.requests ?? []).filter(
        (r) => r.status === 'pending' || r.status === 'approved' || r.status === 'ready',
      ).length,
    [details],
  );

  const filteredTransactions = useMemo(() => {
    const list = details?.transactions ?? [];
    return list.filter((tx) => {
      if (txCurrency !== 'all' && tx.currency !== txCurrency) return false;
      if (txType !== 'all' && tx.type !== txType) return false;
      if (txFrom && tx.effectiveDate < txFrom) return false;
      if (txTo && tx.effectiveDate > txTo) return false;
      return true;
    });
  }, [details, txCurrency, txType, txFrom, txTo]);

  const primaryCurrency: Currency = details?.wallets[0]?.currency ?? 'USD';
  const statementCurrency: Currency = txCurrency === 'all' ? primaryCurrency : txCurrency;

  const printableStatement = useMemo(() => {
    if (!details) return null;
    return buildPrintableStatement(
      details,
      statementCurrency,
      txFrom,
      txTo,
      currentUser?.name ?? details.addedBy,
    );
  }, [details, statementCurrency, txFrom, txTo, currentUser?.name]);

  const requestColumns = useMemo<ResponsiveColumn<ShareholderProfileRequest>[]>(
    () => [
      {
        key: 'request',
        label: t('shareholders.details.requestsTab.columns.request'),
        render: (row) => (
          <div className="flex flex-col gap-0.5">
            <span className="font-semibold text-heading">
              {t(`adminRequests.types.${row.type}`)}
            </span>
            <bdi dir="ltr" className="w-fit text-xs/4.5 text-text-muted tabular-nums">
              {row.reference}
            </bdi>
          </div>
        ),
      },
      {
        key: 'amount',
        label: t('shareholders.details.requestsTab.columns.amount'),
        render: (row) => (
          <Amount
            value={row.amount}
            currency={currencyLabel(row.currency)}
            tone={row.type === 'capital_withdrawal' ? 'capital' : 'heading'}
            className="font-semibold"
          />
        ),
      },
      {
        key: 'date',
        label: t('shareholders.details.requestsTab.columns.date'),
        render: (row) => (
          <bdi dir="ltr" className="text-sm/5 text-text-muted tabular-nums">
            {row.createdAt}
          </bdi>
        ),
      },
      {
        key: 'status',
        label: t('shareholders.details.requestsTab.columns.status'),
        render: (row) => (
          <div className="flex flex-col items-start gap-1">
            <StatusBadge
              status={STATUS_BADGE_MAP[row.status]}
              label={t(`adminRequests.statuses.${row.status}`)}
            />
            {row.status === 'pending' && (
              <span className="text-xs/4.5 text-text-muted">
                {row.type === 'capital_withdrawal'
                  ? t('shareholders.details.requestsTab.reservedFromCapital')
                  : t('shareholders.details.requestsTab.reservedFromProfit')}
              </span>
            )}
            {row.status === 'completed' && row.deliveryReference && row.deliveryMethod && (
              <span className="text-xs/4.5 text-text-muted">
                {t('shareholders.details.requestsTab.deliveredDetail', {
                  method: t(`adminRequests.deliveryMethods.${row.deliveryMethod}`),
                  reference: row.deliveryReference,
                  date: row.deliveredAt ?? row.createdAt.slice(0, 10),
                })}
              </span>
            )}
            {row.type === 'capital_withdrawal' && row.status === 'approved' && row.dueDate && (
              <span className="text-xs/4.5 text-text-muted">
                {t('adminRequests.meta.daysRemaining', {
                  days: row.daysRemaining ?? 0,
                  date: row.dueDate,
                })}
              </span>
            )}
          </div>
        ),
      },
    ],
    [t],
  );

  const transactionColumns = useMemo<ResponsiveColumn<ShareholderStatementTx>[]>(
    () => [
      {
        key: 'date',
        label: t('shareholders.details.statementTab.columns.date'),
        render: (row) => (
          <bdi dir="ltr" className="text-sm/5 text-text-muted tabular-nums">
            {row.effectiveDate}
          </bdi>
        ),
      },
      {
        key: 'documentNo',
        label: t('shareholders.details.statementTab.columns.documentNo'),
        render: (row) => (
          <bdi dir="ltr" className="text-sm/5 text-text-muted tabular-nums">
            {row.documentNo}
          </bdi>
        ),
      },
      {
        key: 'type',
        label: t('shareholders.details.statementTab.columns.type'),
        render: (row) => (
          <div className="flex flex-col gap-0.5">
            <span className="font-medium text-heading">{row.narration}</span>
            <span className="text-xs/4.5 text-text-muted">
              {t(`shareholders.details.statementTab.types.${row.type}`)}
            </span>
          </div>
        ),
      },
      {
        key: 'debit',
        label: t('shareholders.details.statementTab.columns.debit'),
        align: 'end',
        render: (row) =>
          row.debit ? (
            <Amount value={`-${row.debit}`} currency={currencyLabel(row.currency)} tone="negative" />
          ) : (
            <span className="text-text-muted">—</span>
          ),
      },
      {
        key: 'credit',
        label: t('shareholders.details.statementTab.columns.credit'),
        align: 'end',
        render: (row) =>
          row.credit ? (
            <Amount
              value={row.credit}
              currency={currencyLabel(row.currency)}
              showSign
              tone={row.bucket === 'capital' ? 'capital' : 'profit'}
            />
          ) : (
            <span className="text-text-muted">—</span>
          ),
      },
      {
        key: 'balanceAfter',
        label: t('shareholders.details.statementTab.columns.balanceAfter'),
        align: 'end',
        render: (row) => (
          <Amount
            value={row.balanceAfter}
            currency={currencyLabel(row.currency)}
            tone="heading"
            className="font-semibold"
          />
        ),
      },
      {
        key: 'createdBy',
        label: t('shareholders.details.statementTab.columns.createdBy'),
        render: (row) => <span className="text-sm/5 text-text-muted">{row.createdBy}</span>,
      },
    ],
    [t],
  );

  function handleExportSubmit(params: {
    currency: Currency;
    from: string;
    to: string;
    mode: 'print' | 'pdf';
  }) {
    setTxCurrency(params.currency);
    setTxFrom(params.from);
    setTxTo(params.to);
    setExportModal(null);
    if (params.mode === 'print') {
      window.setTimeout(() => window.print(), 50);
    } else if (shareholder) {
      const filename = `كشف-حساب-${shareholder.accountNumber}-${params.currency}-${params.to || 'today'}.pdf`;
      setToastMessage(t('shareholders.details.statementTab.exportSavedToast', { filename }));
    }
  }

  return (
    <AsyncState
      isLoading={query.isLoading}
      isError={query.isError}
      isEmpty={!query.isLoading && !details}
      onRetry={() => void query.refetch()}
      loadingFallback={<ShareholderDetailsSkeleton />}
      empty={{
        title: t('shareholders.details.notFoundTitle'),
        description: t('shareholders.details.notFoundBody'),
        action: (
          <Button variant="secondary" onClick={() => navigate(PATHS.admin.shareholders)}>
            {t('shareholders.details.backToList')}
          </Button>
        ),
      }}
    >
      {details && shareholder && (
        <div className="flex flex-1 flex-col gap-5">
          {isSuspended && (
            <Alert tone="warning" title={t('shareholders.details.suspendedBannerTitle')}>
              {t('shareholders.details.suspendedBannerBody')}
            </Alert>
          )}

          {/* بطاقة بيانات الهوية */}
          <section className="flex flex-col gap-4 rounded-md border border-border bg-surface p-4 shadow-card sm:p-6">
            <dl className="m-0 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              <div className="flex flex-col gap-1">
                <dt className="text-xs/4.5 text-text-muted">
                  {t('shareholders.details.accountNumber')}
                </dt>
                <dd className="m-0 inline-flex items-center gap-1.5">
                  <bdi dir="ltr" className="text-sm/5 font-semibold text-heading tabular-nums">
                    {shareholder.accountNumber}
                  </bdi>
                  <button
                    type="button"
                    aria-label={
                      copiedAccount
                        ? t('shareholders.details.copiedAccount')
                        : t('shareholders.details.copyAccount')
                    }
                    onClick={() => void handleCopyAccount(shareholder.accountNumber)}
                    className="inline-flex size-6 cursor-pointer items-center justify-center rounded-sm border-0 bg-transparent text-text-muted transition-colors hover:bg-surface-2 hover:text-text"
                  >
                    {copiedAccount ? (
                      <Check size={13} strokeWidth={2} className="text-success" aria-hidden="true" />
                    ) : (
                      <Copy size={13} strokeWidth={1.5} aria-hidden="true" />
                    )}
                  </button>
                </dd>
              </div>

              <div className="flex flex-col gap-1">
                <dt className="text-xs/4.5 text-text-muted">
                  {t('shareholders.details.status')}
                </dt>
                <dd className="m-0">
                  <StatusBadge
                    status={shareholder.status}
                    label={t(`status.${shareholder.status}`)}
                  />
                </dd>
              </div>

              <div className="flex flex-col gap-1">
                <dt className="text-xs/4.5 text-text-muted">
                  {t('shareholders.details.currency')}
                </dt>
                <dd className="m-0 flex flex-wrap gap-1.5">
                  {details.wallets.map((w) => (
                    <span
                      key={w.currency}
                      className="inline-flex items-center rounded-sm bg-surface-2 px-2 py-0.5 text-xs/5 font-medium text-heading"
                    >
                      {currencyLongName(w.currency, i18n.language)}&nbsp;
                      <bdi dir="ltr">{w.currency}</bdi>
                    </span>
                  ))}
                </dd>
              </div>

              <div className="flex flex-col gap-1">
                <dt className="text-xs/4.5 text-text-muted">
                  {t('shareholders.details.phone')}
                </dt>
                <dd className="m-0">
                  <bdi dir="ltr" className="text-sm/5 font-medium text-heading tabular-nums">
                    {shareholder.phone}
                  </bdi>
                </dd>
              </div>

              <div className="flex flex-col gap-1">
                <dt className="text-xs/4.5 text-text-muted">
                  {t('shareholders.details.joinedAt')}
                </dt>
                <dd className="m-0">
                  <bdi dir="ltr" className="text-sm/5 font-medium text-heading tabular-nums">
                    {shareholder.joinedAt}
                  </bdi>
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border pt-3 text-xs/5">
              <div className="flex flex-col gap-0.5">
                <span className="text-text-muted">{t('shareholders.details.addedBy')}</span>
                <span className="font-medium text-heading">{details.addedBy}</span>
              </div>
              {shareholder.notes && (
                <div className="flex flex-col gap-0.5">
                  <span className="text-text-muted">{t('shareholders.details.notes')}</span>
                  <span className="text-text">{shareholder.notes}</span>
                </div>
              )}
            </div>
          </section>

          {/* بطاقات المحافظ لكل عملة على حدة */}
          {details.wallets.length === 0 ? (
            <section className="rounded-md border border-border bg-surface shadow-card">
              <EmptyState
                title={t('shareholders.details.noWalletsTitle')}
                description={t('shareholders.details.noWalletsBody')}
                action={
                  canDeposit && !isSuspended ? (
                    <Button variant="accent" onClick={() => setDepositOpen(true)}>
                      {t('shareholders.details.depositButton')}
                    </Button>
                  ) : undefined
                }
              />
            </section>
          ) : (
            <div className="flex flex-col gap-4">
              {details.wallets.map((wallet) => (
                <ShareholderWalletCard key={wallet.currency} wallet={wallet} />
              ))}
            </div>
          )}

          {/* القسم السفلي بالتبويبات: الطلبات · كشف الحساب · البيانات */}
          <section className="flex flex-col rounded-md border border-border bg-surface shadow-card">
            <div className="px-2 pt-2 sm:px-4 sm:pt-3">
              <Tabs
                id="shareholder-details-tabs"
                label={t('shareholders.details.tabs.label')}
                activeKey={activeTab}
                onChange={(key: string) => setActiveTab(key as ProfileTab)}
                tabs={[
                  {
                    key: 'requests',
                    label: t('shareholders.details.tabs.requests'),
                    count: openRequestsCount > 0 ? openRequestsCount : undefined,
                  },
                  {
                    key: 'statement',
                    label: t('shareholders.details.tabs.statement'),
                    count: details.transactions.length,
                  },
                  {
                    key: 'info',
                    label: t('shareholders.details.tabs.info'),
                  },
                ]}
              />
            </div>

            <div className="flex flex-col gap-4 p-4 sm:p-5">
              {activeTab === 'requests' && (
                <>
                  {details.requests.length === 0 ? (
                    <EmptyState
                      title={t('shareholders.details.requestsTab.emptyTitle')}
                      description={t('shareholders.details.requestsTab.emptyBody')}
                    />
                  ) : (
                    <ResponsiveDataTable
                      columns={requestColumns}
                      rows={details.requests}
                      primaryKey="request"
                    />
                  )}

                  {canProcessRequests && (
                    <div className="pt-1">
                      <Link
                        to={`${PATHS.admin.requests}?search=${encodeURIComponent(shareholder.name)}`}
                        className="inline-flex items-center gap-1.5 text-sm/5 font-medium text-primary-text no-underline hover:underline"
                      >
                        <span>{t('shareholders.details.requestsTab.processLink')}</span>
                        <ArrowLeft size={15} className="ltr:rotate-180" aria-hidden="true" />
                      </Link>
                    </div>
                  )}
                </>
              )}

              {activeTab === 'statement' && (
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end">
                      {details.wallets.length > 1 && (
                        <div className="lg:w-40">
                          <Select
                            id="sh-tx-currency"
                            label={t('shareholders.details.currency')}
                            value={txCurrency}
                            onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                              setTxCurrency(e.target.value as 'all' | Currency)
                            }
                            options={[
                              { value: 'all', label: t('shareholders.details.statementTab.allCurrencies') },
                              ...details.wallets.map((w) => ({
                                value: w.currency,
                                label: w.currency,
                              })),
                            ]}
                          />
                        </div>
                      )}

                      <div className="lg:w-48">
                        <Select
                          id="sh-tx-type"
                          label={t('shareholders.details.statementTab.columns.type')}
                          value={txType}
                          onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                            setTxType(e.target.value as 'all' | ShareholderStatementTxType)
                          }
                          options={[
                            { value: 'all', label: t('shareholders.details.statementTab.allTypes') },
                            { value: 'capital_deposit', label: t('shareholders.details.statementTab.types.capital_deposit') },
                            { value: 'profit_distributed', label: t('shareholders.details.statementTab.types.profit_distributed') },
                            { value: 'profit_withdrawal', label: t('shareholders.details.statementTab.types.profit_withdrawal') },
                            { value: 'profit_reinvest', label: t('shareholders.details.statementTab.types.profit_reinvest') },
                            { value: 'capital_withdrawal', label: t('shareholders.details.statementTab.types.capital_withdrawal') },
                            { value: 'adjustment', label: t('shareholders.details.statementTab.types.adjustment') },
                          ]}
                        />
                      </div>

                      <div className="lg:w-40">
                        <DatePicker
                          id="sh-tx-from"
                          label={t('shareholders.details.statementTab.fromDate')}
                          value={txFrom}
                          max={txTo || undefined}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTxFrom(e.target.value)}
                        />
                      </div>

                      <div className="lg:w-40">
                        <DatePicker
                          id="sh-tx-to"
                          label={t('shareholders.details.statementTab.toDate')}
                          value={txTo}
                          min={txFrom || undefined}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTxTo(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowA4Preview((v) => !v)}
                      >
                        <Eye size={15} aria-hidden="true" />
                        {showA4Preview
                          ? t('shareholders.details.statementTab.hideA4')
                          : t('shareholders.details.statementTab.previewA4')}
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setExportModal('print')}
                      >
                        <Printer size={15} aria-hidden="true" />
                        {t('shareholders.details.statementTab.print')}
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setExportModal('pdf')}
                      >
                        <FileDown size={15} aria-hidden="true" />
                        {t('shareholders.details.statementTab.exportPdf')}
                      </Button>
                    </div>
                  </div>

                  {filteredTransactions.length === 0 ? (
                    <EmptyState
                      title={t('shareholders.details.statementTab.emptyTitle')}
                      description={t('shareholders.details.statementTab.emptyBody')}
                    />
                  ) : (
                    <ResponsiveDataTable
                      columns={transactionColumns}
                      rows={filteredTransactions}
                      primaryKey="type"
                    />
                  )}

                  {showA4Preview && printableStatement && (
                    <div className="mt-2 rounded-md border border-border bg-surface-2 p-3 sm:p-6">
                      <PrintableStatementSheet statement={printableStatement} />
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'info' && (
                <dl className="m-0 grid grid-cols-1 gap-4 text-sm/5.5 sm:grid-cols-2">
                  <div className="flex flex-col gap-1">
                    <dt className="text-xs/4.5 text-text-muted">{t('shareholders.editDialog.fullNameLabel')}</dt>
                    <dd className="m-0 font-semibold text-heading">{shareholder.name}</dd>
                  </div>
                  <div className="flex flex-col gap-1">
                    <dt className="text-xs/4.5 text-text-muted">{t('shareholders.details.accountNumber')}</dt>
                    <dd className="m-0">
                      <bdi dir="ltr" className="font-semibold text-heading tabular-nums">
                        {shareholder.accountNumber}
                      </bdi>
                    </dd>
                  </div>
                  <div className="flex flex-col gap-1">
                    <dt className="text-xs/4.5 text-text-muted">{t('shareholders.details.phone')}</dt>
                    <dd className="m-0">
                      <bdi dir="ltr" className="font-medium text-heading tabular-nums">
                        {shareholder.phone}
                      </bdi>
                    </dd>
                  </div>
                  <div className="flex flex-col gap-1">
                    <dt className="text-xs/4.5 text-text-muted">{t('shareholders.details.joinedAt')}</dt>
                    <dd className="m-0">
                      <bdi dir="ltr" className="font-medium text-heading tabular-nums">
                        {shareholder.joinedAt}
                      </bdi>
                    </dd>
                  </div>
                  <div className="flex flex-col gap-1">
                    <dt className="text-xs/4.5 text-text-muted">{t('shareholders.details.addedBy')}</dt>
                    <dd className="m-0 font-medium text-heading">{details.addedBy}</dd>
                  </div>
                  <div className="flex flex-col gap-1">
                    <dt className="text-xs/4.5 text-text-muted">{t('shareholders.details.notes')}</dt>
                    <dd className="m-0 text-text">
                      {shareholder.notes || t('shareholders.details.noNotes')}
                    </dd>
                  </div>
                </dl>
              )}
            </div>
          </section>

          {/* نسخة الطباعة الرسمية A4 (تظهر تلقائيًا عند استدعاء window.print()) */}
          {printableStatement && (
            <div className="statement-print hidden print:block" aria-hidden="true">
              <PrintableStatementSheet statement={printableStatement} />
            </div>
          )}

          <DepositCapitalDialog
            key={depositOpen ? `dep-${shareholder.id}` : 'dep-closed'}
            shareholder={depositOpen ? shareholder : null}
            onCancel={() => setDepositOpen(false)}
            onConfirmDeposit={handleConfirmDeposit}
          />

          <EditShareholderDialog
            key={editOpen ? `edit-${shareholder.id}` : 'edit-closed'}
            shareholder={editOpen ? shareholder : null}
            onCancel={() => setEditOpen(false)}
            onSave={handleSaveEdit}
          />

          <ShareholderStatusDialog
            key={statusOpen ? `status-${shareholder.id}` : 'status-closed'}
            shareholder={statusOpen ? shareholder : null}
            onCancel={() => setStatusOpen(false)}
            onConfirm={handleConfirmStatus}
          />

          <StatementExportDialog
            key={exportModal ?? 'export-closed'}
            open={exportModal != null}
            mode={exportModal ?? 'pdf'}
            currencies={details.wallets.map((w) => w.currency)}
            initialCurrency={statementCurrency}
            initialFrom={txFrom}
            initialTo={txTo}
            onCancel={() => setExportModal(null)}
            onSubmit={handleExportSubmit}
          />

          {toastMessage && (
            <div className="fixed inset-x-4 bottom-4 z-(--z-toast) sm:inset-x-auto sm:bottom-6 sm:end-6">
              <Toast tone="success" message={toastMessage} onClose={() => setToastMessage(null)} />
            </div>
          )}
        </div>
      )}
    </AsyncState>
  );
}
