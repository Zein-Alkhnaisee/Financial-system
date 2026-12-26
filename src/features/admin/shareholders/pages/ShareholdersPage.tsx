import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Alert,
  Amount,
  Button,
  DropdownMenu,
  EmptyState,
  Pagination,
  ResponsiveDataTable,
  SearchInput,
  Select,
  StatCard,
  StatusBadge,
  Toast,
} from '@/ui';
import { AsyncState } from '@/components';
import { env } from '@/configs/env';
import { PATHS, shareholderDetailsPath } from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import {
  centsToAmountString,
  parseAmountToCents,
} from '@/features/admin/profits/utils/profitMath';
import { useCan } from '@/hooks/useCan';
import { usePagination } from '@/hooks/usePagination';
import { useHeaderActions } from '@/layouts/DashboardLayout';
import type { Currency, Money } from '@/types/money';
import { currencyLabel } from '@/utils';
import {
  DepositCapitalDialog,
  EditShareholderDialog,
  ShareholderStatusDialog,
  type DepositCapitalPayload,
} from '../components/ShareholderDialogs.tsx';
import { getShareholdersOverview } from '../services/shareholdersApi.ts';
import type {
  ShareholderRecord,
  ShareholderStatus,
  ShareholdersOverviewData,
  ShareholdersScenario,
} from '../types/shareholders.types.ts';

type StatusFilter = 'all' | ShareholderStatus;
type CurrencyFilter = 'all' | Currency;

const MONEY_CARD = '@container';
const FLUID_AMOUNT = 'text-[clamp(1.25rem,12.5cqi,1.875rem)]!';

function addAmountStrings(a: string, b: string): string {
  const centsA = parseAmountToCents(a) ?? 0n;
  const centsB = parseAmountToCents(b) ?? 0n;
  return centsToAmountString(centsA + centsB);
}

function renderMoneyStatCard(label: string, items: Money[], tone: 'capital' | 'profit', hint: string) {
  const [first, ...rest] = items;
  return (
    <StatCard
      label={label}
      value={
        first ? (
          <Amount
            value={first.amount}
            currency={currencyLabel(first.currency)}
            tone={tone}
            size="xl"
            className={FLUID_AMOUNT}
          />
        ) : (
          <Amount value="0.00" currency="USD" tone="neutral" size="xl" className={FLUID_AMOUNT} />
        )
      }
      secondary={rest.map((m) => (
        <Amount
          key={m.currency}
          value={m.amount}
          currency={currencyLabel(m.currency)}
          tone={tone}
          size="sm"
        />
      ))}
      hint={hint}
      className={MONEY_CARD}
    />
  );
}

/**
 * صفحة المساهمين (/admin/shareholders):
 * - للسوبر أدمن (أو من يملك صلاحية shareholders.create): يظهر زر «إضافة مساهم» وإجراءات الإدارة ونوافذها.
 * - للأدمن بصلاحية عرض فقط: يظهر شريط التنبيه الأزرق بصلاحياته الحالية وتُخفى أزرار الإضافة والتعديل.
 */
export function ShareholdersPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const can = useCan();
  const [params] = useSearchParams();

  const isSuper = can(PERM.securityView);
  const canCreate = can(PERM.shareholdersCreate) || isSuper;
  const canEdit = can(PERM.shareholdersEdit) || isSuper;
  const canSuspend = can(PERM.shareholdersSuspend) || isSuper;
  const canDeposit = can(PERM.capitalDeposit) || isSuper;
  const canStatements = can(PERM.reportsView) || isSuper;

  const preview = env.useMocks ? params.get('preview') : null;
  const scenario: ShareholdersScenario = preview === 'empty' ? 'empty' : 'default';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [currencyFilter, setCurrencyFilter] = useState<CurrencyFilter>('all');

  const [depositTarget, setDepositTarget] = useState<ShareholderRecord | null>(null);
  const [editTarget, setEditTarget] = useState<ShareholderRecord | null>(null);
  const [statusTarget, setStatusTarget] = useState<ShareholderRecord | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!toastMessage) return undefined;
    const timer = window.setTimeout(() => setToastMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const queryKey = useMemo(() => ['admin', 'shareholders', scenario] as const, [scenario]);

  const query = useQuery({
    queryKey,
    queryFn: () => getShareholdersOverview(scenario),
    enabled: preview !== 'loading',
  });

  const isLoading = preview === 'loading' || query.isLoading;
  const data = query.data;

  const headerAction = useMemo(
    () =>
      canCreate ? (
        <Button variant="accent" onClick={() => navigate(PATHS.admin.newShareholder)}>
          {t('shareholders.addButton')}
        </Button>
      ) : null,
    [canCreate, navigate, t],
  );

  const hasHeaderSlot = useHeaderActions(headerAction);

  const handleConfirmDeposit = (payload: DepositCapitalPayload) => {
    queryClient.setQueryData<ShareholdersOverviewData>(queryKey, (old) => {
      if (!old) return old;
      return {
        ...old,
        totalCapital: old.totalCapital.map((m) =>
          m.currency === payload.currency
            ? { ...m, amount: addAmountStrings(m.amount, payload.amount) }
            : m,
        ),
        shareholders: old.shareholders.map((sh) =>
          sh.id === payload.shareholderId
            ? {
                ...sh,
                wallets: sh.wallets.map((w) =>
                  w.currency === payload.currency
                    ? { ...w, capital: addAmountStrings(w.capital, payload.amount) }
                    : w,
                ),
              }
            : sh,
        ),
      };
    });
    setDepositTarget(null);
    setToastMessage(t('shareholders.depositDialog.successToast'));
  };

  const handleConfirmStatusToggle = (target: ShareholderRecord) => {
    const nextStatus: ShareholderStatus = target.status === 'active' ? 'suspended' : 'active';
    queryClient.setQueryData<ShareholdersOverviewData>(queryKey, (old) => {
      if (!old) return old;
      const delta = nextStatus === 'active' ? 1 : -1;
      return {
        ...old,
        activeCount: Math.max(0, old.activeCount + delta),
        suspendedCount: Math.max(0, old.suspendedCount - delta),
        shareholders: old.shareholders.map((sh) =>
          sh.id === target.id ? { ...sh, status: nextStatus } : sh,
        ),
      };
    });
    setStatusTarget(null);
    setToastMessage(
      nextStatus === 'active'
        ? t('shareholders.statusDialog.reactivatedToast', { name: target.name })
        : t('shareholders.statusDialog.suspendedToast', { name: target.name }),
    );
  };

  const handleSaveEdit = (
    shareholderId: string,
    patch: { name: string; phone: string; notes: string },
  ) => {
    queryClient.setQueryData<ShareholdersOverviewData>(queryKey, (old) => {
      if (!old) return old;
      return {
        ...old,
        shareholders: old.shareholders.map((sh) =>
          sh.id === shareholderId ? { ...sh, ...patch } : sh,
        ),
      };
    });
    setEditTarget(null);
    setToastMessage(t('shareholders.editDialog.savedToast'));
  };

  const allRows = useMemo(() => data?.shareholders ?? [], [data]);
  const isFiltered =
    search.trim().length > 0 || statusFilter !== 'all' || currencyFilter !== 'all';

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allRows.filter((row) => {
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (
        currencyFilter !== 'all' &&
        !row.wallets.some((w) => w.currency === currencyFilter)
      ) {
        return false;
      }
      if (q) {
        const matchName = row.name.toLowerCase().includes(q);
        const matchPhone = row.phone.toLowerCase().includes(q);
        const matchAccount = row.accountNumber.toLowerCase().includes(q);
        if (!matchName && !matchPhone && !matchAccount) return false;
      }
      return true;
    });
  }, [allRows, search, statusFilter, currencyFilter]);

  const pager = usePagination(filteredRows, { initialPerPage: 10 });

  const formatBadgeCurrency = (currency: Currency) => {
    if (currency === 'GOLD') {
      return (
        <>
          <bdi dir="ltr">GOLD</bdi>&nbsp;{t('shareholders.currency.gramSuffix')}
        </>
      );
    }
    return <bdi dir="ltr">{currency}</bdi>;
  };

  const buildRowActions = (row: ShareholderRecord) => {
    const items: {
      key: string;
      label: string;
      tone?: 'danger';
      disabled?: boolean;
      onSelect: () => void;
    }[] = [];

    items.push({
      key: 'view-profile',
      label: t('shareholders.details.viewProfile'),
      onSelect: () => navigate(shareholderDetailsPath(row.id)),
    });

    if (canStatements) {
      items.push({
        key: 'statement',
        label: t('shareholders.actions.statement'),
        onSelect: () => navigate(`${shareholderDetailsPath(row.id)}?tab=statement`),
      });
    }

    if (canDeposit) {
      items.push({
        key: 'deposit',
        label: t('shareholders.actions.depositCapital'),
        disabled: row.status === 'suspended',
        onSelect: () => setDepositTarget(row),
      });
    }

    if (canEdit) {
      items.push({
        key: 'edit',
        label: t('shareholders.actions.edit'),
        onSelect: () => setEditTarget(row),
      });
    }

    if (canSuspend) {
      items.push({
        key: 'toggle-status',
        label:
          row.status === 'active'
            ? t('shareholders.actions.suspend')
            : t('shareholders.actions.reactivate'),
        tone: row.status === 'active' ? 'danger' : undefined,
        onSelect: () => setStatusTarget(row),
      });
    }

    return items;
  };

  const columns = [
    {
      key: 'name',
      label: t('shareholders.columns.shareholder'),
      render: (row: ShareholderRecord) => (
        <Link
          to={shareholderDetailsPath(row.id)}
          className="font-semibold text-primary-text no-underline hover:underline"
        >
          {row.name}
        </Link>
      ),
    },
    {
      key: 'currency',
      label: t('shareholders.columns.currency'),
      render: (row: ShareholderRecord) => (
        <div className="flex flex-col items-start gap-1.5">
          {row.wallets.map((w) => (
            <span
              key={w.currency}
              className="inline-flex items-center rounded-full bg-surface-2 px-2.5 py-0.5 text-xs/4.5 font-semibold text-heading"
            >
              {formatBadgeCurrency(w.currency)}
            </span>
          ))}
        </div>
      ),
    },
    {
      key: 'joinedAt',
      label: t('shareholders.columns.joinedAt'),
      render: (row: ShareholderRecord) => (
        <bdi dir="ltr" className="tabular-nums text-text">
          {row.joinedAt}
        </bdi>
      ),
    },
    {
      key: 'capital',
      label: t('shareholders.columns.capital'),
      render: (row: ShareholderRecord) => (
        <div className="flex flex-col items-start gap-1.5">
          {row.wallets.map((w) => (
            <Amount key={w.currency} value={w.capital} tone="capital" />
          ))}
        </div>
      ),
    },
    {
      key: 'profit',
      label: t('shareholders.columns.availableProfit'),
      render: (row: ShareholderRecord) => (
        <div className="flex flex-col items-start gap-1.5">
          {row.wallets.map((w) => (
            <Amount key={w.currency} value={w.profit} tone="profit" />
          ))}
        </div>
      ),
    },
    {
      key: 'status',
      label: t('shareholders.columns.status'),
      render: (row: ShareholderRecord) => (
        <StatusBadge status={row.status} label={t(`status.${row.status}`)} />
      ),
    },
    {
      key: 'actions',
      label: '',
      align: 'end' as const,
      render: (row: ShareholderRecord) => (
        <div className="flex items-center justify-end gap-1">
          <Link
            to={shareholderDetailsPath(row.id)}
            className="whitespace-nowrap text-sm/5 font-medium text-primary-text no-underline hover:underline"
          >
            {t('shareholders.actions.file')}
          </Link>
          <DropdownMenu
            label={t('shareholders.actions.menuAria', { name: row.name })}
            items={buildRowActions(row)}
          />
        </div>
      ),
    },
  ];

  const displayedCount = isFiltered ? filteredRows.length : (data?.totalCount ?? filteredRows.length);

  return (
    <div className="flex flex-1 flex-col gap-5">
      {toastMessage && <Toast tone="success" message={toastMessage} />}

      {!hasHeaderSlot && canCreate && <div className="flex justify-end">{headerAction}</div>}

      {!canCreate && (
        <Alert tone="info" title={t('shareholders.permissionsBanner.title')}>
          {t('shareholders.permissionsBanner.body')}
        </Alert>
      )}

      <AsyncState
        isLoading={isLoading}
        isError={query.isError}
        isEmpty={false}
        onRetry={() => query.refetch()}
      >
        {data && data.shareholders.length === 0 ? (
          <EmptyState
            title={t('shareholders.empty.title')}
            description={t('shareholders.empty.description')}
            action={
              canCreate ? (
                <Button variant="accent" onClick={() => navigate(PATHS.admin.newShareholder)}>
                  <Plus size={16} aria-hidden="true" />
                  {t('shareholders.addButton')}
                </Button>
              ) : undefined
            }
          />
        ) : (
          data && (
            <>
              {/* البطاقات الإحصائية الثلاث */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <StatCard
                  label={t('shareholders.stats.activeShareholders')}
                  value={data.activeCount}
                  hint={t('shareholders.stats.suspendedHint', { count: data.suspendedCount })}
                />
                {renderMoneyStatCard(
                  t('shareholders.stats.totalCapital'),
                  data.totalCapital,
                  'capital',
                  t('shareholders.stats.perCurrencyHint'),
                )}
                {renderMoneyStatCard(
                  t('shareholders.stats.availableProfit'),
                  data.availableProfit,
                  'profit',
                  t('shareholders.stats.perCurrencyHint'),
                )}
              </div>

              {/* شريط البحث والفلاتر وعدّاد المساهمين */}
              <div
                role="search"
                className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between"
              >
                <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:min-w-0 lg:flex-1 lg:flex-wrap lg:items-end">
                  <div className="sm:col-span-2 lg:min-w-56 lg:flex-1">
                    <SearchInput
                      id="shareholders-search"
                      label={t('shareholders.filters.searchPlaceholder')}
                      placeholder={t('shareholders.filters.searchPlaceholder')}
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                  <div className="lg:w-28">
                    <Select
                      id="shareholders-status-filter"
                      label={t('shareholders.filters.statusLabel')}
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                      options={[
                        { value: 'all', label: t('shareholders.filters.allStatuses') },
                        { value: 'active', label: t('status.active') },
                        { value: 'suspended', label: t('status.suspended') },
                      ]}
                    />
                  </div>
                  <div className="lg:w-28">
                    <Select
                      id="shareholders-currency-filter"
                      label={t('shareholders.filters.currencyLabel')}
                      value={currencyFilter}
                      onChange={(e) => setCurrencyFilter(e.target.value as CurrencyFilter)}
                      options={[
                        { value: 'all', label: t('shareholders.filters.allCurrencies') },
                        { value: 'USD', label: 'USD' },
                        { value: 'EUR', label: 'EUR' },
                        { value: 'GOLD', label: `GOLD ${t('shareholders.currency.gramSuffix')}` },
                      ]}
                    />
                  </div>
                </div>

                <span className="shrink-0 text-xs/5.5 font-medium text-text-muted tabular-nums lg:pb-2">
                  {t('shareholders.filters.resultCount', { count: displayedCount })}
                </span>
              </div>

              {/* جدول المساهمين مع الترقيم */}
              <div className="flex flex-col gap-3">
                <ResponsiveDataTable
                  columns={columns}
                  rows={pager.pageItems}
                  primaryKey="name"
                  actionsKey="actions"
                  tableMinWidth={760}
                  onRowClick={(row) => navigate(shareholderDetailsPath(row.id))}
                  emptyText={t('shareholders.empty.filtered')}
                />
                {pager.total > pager.perPage && (
                  <Pagination
                    page={pager.page}
                    lastPage={pager.lastPage}
                    perPage={pager.perPage}
                    total={pager.total}
                    onChange={pager.setPage}
                    onPerPageChange={pager.setPerPage}
                  />
                )}
              </div>
            </>
          )
        )}
      </AsyncState>

      <DepositCapitalDialog
        key={depositTarget?.id ?? 'deposit-closed'}
        shareholder={depositTarget}
        onCancel={() => setDepositTarget(null)}
        onConfirmDeposit={handleConfirmDeposit}
      />

      <ShareholderStatusDialog
        key={statusTarget?.id ?? 'status-closed'}
        shareholder={statusTarget}
        onCancel={() => setStatusTarget(null)}
        onConfirm={handleConfirmStatusToggle}
      />

      <EditShareholderDialog
        key={editTarget?.id ?? 'edit-closed'}
        shareholder={editTarget}
        onCancel={() => setEditTarget(null)}
        onSave={handleSaveEdit}
      />
    </div>
  );
}
