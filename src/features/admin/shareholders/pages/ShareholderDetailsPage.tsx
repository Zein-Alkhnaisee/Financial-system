import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Ban, Check, Copy, Mail, Pencil, SlidersHorizontal, WalletCards } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  PATHS,
  shareholderAdjustmentPath,
  shareholderDepositPath,
  shareholderDetailsPath,
  shareholderEditPath,
  shareholderInvitationsPath,
} from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import { useCan } from '@/hooks/useCan';
import { useHeaderActions, useHeaderMeta } from '@/layouts/DashboardLayout';
import { Alert, Amount, Button, EmptyState, StatusBadge, Toast } from '@/ui';
import { currencyLabel } from '@/utils';
import { ShareholderStatusDialog } from '../components/ShareholderDialogs.tsx';
import { ShareholderPageState } from '../components/ShareholderPageState.tsx';
import { ShareholderStatementPanel } from '../components/ShareholderStatementPanel.tsx';
import { ShareholderWalletCard } from '../components/ShareholderWalletCard.tsx';
import { useShareholderDetails } from '../hooks/useShareholderPage.tsx';
import { updateShareholder } from '../services/shareholdersApi.ts';
import type { ShareholderProfileRequest } from '../types/shareholderDetails.types.ts';
import type { ShareholderRecord } from '../types/shareholders.types.ts';

const CARD = 'rounded-md border border-border bg-surface p-4 shadow-card sm:p-5';
const LINK = 'text-xs/5 font-medium text-primary-text no-underline hover:underline';
const OPEN_STATUSES: ShareholderProfileRequest['status'][] = ['pending', 'approved', 'ready'];

/**
 * ملف المساهم (Figma 02.02): الهوية، المحافظ حسب العملة، الطلبات المفتوحة، وآخر الحركات.
 * `?tab=statement` يعرض كشف الحساب التفصيلي مع طباعة A4.
 */
export function ShareholderDetailsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const can = useCan();
  const { shareholderId, query, refresh } = useShareholderDetails();

  const isSuper = can(PERM.securityView);
  const canDeposit = can(PERM.capitalDeposit) || isSuper;
  const canEdit = can(PERM.shareholdersEdit) || isSuper;
  const canSuspend = can(PERM.shareholdersSuspend) || isSuper;
  const canViewInvites = can(PERM.shareholderInvitesView);
  const canProcessRequests = can(PERM.requestsProcess) || isSuper;

  const details = query.data ?? null;
  const shareholder = details?.shareholder ?? null;
  const isSuspended = shareholder?.status === 'suspended';
  const showStatement = searchParams.get('tab') === 'statement';
  const statementPath = `${shareholderDetailsPath(shareholderId)}?tab=statement`;

  const [copiedAccount, setCopiedAccount] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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

  const name = shareholder?.name;
  useHeaderMeta(
    useMemo(
      () =>
        name
          ? {
              title: t('shareholders.profile.title', { name }),
              breadcrumb: [
                { label: t('nav.shareholders'), href: `#${PATHS.admin.shareholders}` },
                { label: name },
              ],
            }
          : null,
      [name, t],
    ),
  );

  const headerActions = useMemo(() => {
    if (!name) return null;
    return (
      <div className="flex flex-wrap items-center gap-2">
        {canDeposit && !isSuspended && (
          <Button size="sm" onClick={() => navigate(shareholderDepositPath(shareholderId))}>
            <WalletCards size={15} aria-hidden="true" />
            {t('shareholders.profile.deposit')}
          </Button>
        )}
        {canEdit && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate(shareholderEditPath(shareholderId))}
          >
            <Pencil size={15} aria-hidden="true" />
            {t('shareholders.profile.edit')}
          </Button>
        )}
        {canViewInvites && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate(shareholderInvitationsPath(shareholderId))}
          >
            <Mail size={15} aria-hidden="true" />
            {t('shareholders.invitations.open')}
          </Button>
        )}
        {isSuper && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate(shareholderAdjustmentPath(shareholderId))}
          >
            <SlidersHorizontal size={15} aria-hidden="true" />
            {t('shareholders.profile.adjustment')}
          </Button>
        )}
        {canSuspend && (
          <Button
            variant="ghost"
            size="sm"
            className={isSuspended ? undefined : 'bg-danger-soft! text-danger!'}
            onClick={() => setStatusOpen(true)}
          >
            <Ban size={15} aria-hidden="true" />
            {isSuspended ? t('shareholders.actions.reactivate') : t('shareholders.profile.suspend')}
          </Button>
        )}
      </div>
    );
  }, [name, isSuper, canDeposit, canEdit, canSuspend, canViewInvites, isSuspended, navigate, shareholderId, t]);

  useHeaderActions(headerActions);

  async function handleCopyAccount(accountNumber: string) {
    try {
      await navigator.clipboard?.writeText(accountNumber);
    } catch {
      /* الحافظة قد لا تتوفر في بعض البيئات */
    }
    setCopiedAccount(true);
  }

  async function handleConfirmStatus(target: ShareholderRecord) {
    const status = target.status === 'active' ? 'suspended' : 'active';
    await updateShareholder(target.id, { status });
    await refresh();
    setStatusOpen(false);
    setToastMessage(
      t(
        status === 'active'
          ? 'shareholders.statusDialog.reactivatedToast'
          : 'shareholders.statusDialog.suspendedToast',
        { name: target.name },
      ),
    );
  }

  const openRequests = (details?.requests ?? []).filter((r) => OPEN_STATUSES.includes(r.status));
  const latest = [...(details?.transactions ?? [])]
    .sort((a, b) => b.effectiveDate.localeCompare(a.effectiveDate))
    .slice(0, 5);

  return (
    <ShareholderPageState
      isLoading={query.isLoading}
      isError={query.isError}
      isMissing={!details}
      onRetry={() => void query.refetch()}
    >
      {details && shareholder && (
        <div className="flex flex-1 flex-col gap-5">
          {isSuspended && (
            <Alert tone="warning" title={t('shareholders.details.suspendedBannerTitle')}>
              {t('shareholders.details.suspendedBannerBody')}
            </Alert>
          )}

          {showStatement ? (
            <>
              <Link to={shareholderDetailsPath(shareholderId)} className={`w-fit ${LINK}`}>
                {t('shareholders.profile.backToProfile')}
              </Link>
              <ShareholderStatementPanel details={details} />
            </>
          ) : (
            <>
              <section className={`flex flex-wrap items-center justify-between gap-4 ${CARD}`}>
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="inline-flex size-12 flex-none items-center justify-center rounded-full bg-primary text-lg font-semibold text-on-primary"
                  >
                    {shareholder.name.trim().charAt(0)}
                  </span>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base/6 font-semibold text-heading">
                        {shareholder.name}
                      </span>
                      <StatusBadge
                        status={shareholder.status}
                        label={t(`status.${shareholder.status}`)}
                      />
                    </div>
                    <span className="inline-flex flex-wrap items-center gap-1.5 text-xs/5 text-text-muted tabular-nums">
                      <bdi dir="ltr">{shareholder.accountNumber}</bdi>
                      <button
                        type="button"
                        aria-label={
                          copiedAccount
                            ? t('shareholders.details.copiedAccount')
                            : t('shareholders.details.copyAccount')
                        }
                        onClick={() => void handleCopyAccount(shareholder.accountNumber)}
                        className="inline-flex size-5 cursor-pointer items-center justify-center border-0 bg-transparent text-text-muted hover:text-text"
                      >
                        {copiedAccount ? (
                          <Check size={12} className="text-success" aria-hidden="true" />
                        ) : (
                          <Copy size={12} aria-hidden="true" />
                        )}
                      </button>
                      ·<bdi dir="ltr">{shareholder.phone}</bdi>
                    </span>
                  </div>
                </div>

                <dl className="m-0 flex flex-wrap items-start gap-x-8 gap-y-2 text-sm/5.5">
                  <div>
                    <dt className="text-xs/4.5 text-text-muted">
                      {t('shareholders.details.joinedAt')}
                    </dt>
                    <dd className="m-0 font-medium text-heading tabular-nums">
                      <bdi dir="ltr">{shareholder.joinedAt}</bdi>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs/4.5 text-text-muted">
                      {t('shareholders.details.addedBy')}
                    </dt>
                    <dd className="m-0 font-medium text-heading">{details.addedBy}</dd>
                  </div>
                  <div>
                    <dt className="text-xs/4.5 text-text-muted">
                      {t('shareholders.details.tabs.statement')}
                    </dt>
                    <dd className="m-0">
                      <Link to={statementPath} className={`inline-flex items-center gap-1 ${LINK}`}>
                        {t('shareholders.profile.openStatement')}
                        <ArrowLeft size={14} className="ltr:rotate-180" aria-hidden="true" />
                      </Link>
                    </dd>
                  </div>
                </dl>

                {shareholder.notes && (
                  <p className="m-0 w-full border-t border-border pt-3 text-xs/5 text-text-muted">
                    {t('shareholders.details.notes')}: {shareholder.notes}
                  </p>
                )}
              </section>

              <div className="flex flex-col gap-3">
                <h2 className="m-0 text-base/6 font-semibold text-heading">
                  {t('shareholders.profile.walletsTitle')}
                </h2>
                {details.wallets.length === 0 ? (
                  <section className={CARD}>
                    <EmptyState
                      title={t('shareholders.details.noWalletsTitle')}
                      description={t('shareholders.details.noWalletsBody')}
                    />
                  </section>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {details.wallets.map((wallet) => (
                      <ShareholderWalletCard
                        key={wallet.currency}
                        shareholderId={shareholder.id}
                        wallet={wallet}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[2fr_3fr]">
                <section className={`flex flex-col gap-3 ${CARD}`}>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="m-0 text-base/6 font-semibold text-heading">
                      {t('shareholders.profile.openRequests')}
                    </h2>
                    <span className="rounded-full bg-warning-soft px-2.5 py-0.5 text-xs/5 font-medium text-warning">
                      {t('shareholders.profile.requestsCount', { total: openRequests.length })}
                    </span>
                  </div>
                  {openRequests.length === 0 ? (
                    <p className="m-0 text-sm/5.5 text-text-muted">
                      {t('shareholders.profile.noOpenRequests')}
                    </p>
                  ) : (
                    openRequests.map((r) => (
                      <article
                        key={r.id}
                        className="flex flex-col gap-1.5 rounded-sm border border-border bg-surface-2 p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <bdi dir="ltr" className="text-xs/5 font-semibold text-heading">
                            {r.reference}
                          </bdi>
                          <StatusBadge
                            status={r.status === 'pending' ? 'pending' : 'processing'}
                            label={t(`adminRequests.statuses.${r.status}`)}
                          />
                        </div>
                        <span className="text-sm/5.5 text-text">
                          {t(`adminRequests.types.${r.type}`)}
                        </span>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Amount
                            value={r.amount}
                            currency={currencyLabel(r.currency)}
                            tone="heading"
                            className="font-semibold"
                          />
                          {canProcessRequests && (
                            <Link
                              to={`${PATHS.admin.requests}?search=${encodeURIComponent(shareholder.name)}`}
                              className={LINK}
                            >
                              {t('shareholders.profile.viewRequest')}
                            </Link>
                          )}
                        </div>
                      </article>
                    ))
                  )}
                </section>

                <section className={`flex min-w-0 flex-col gap-3 ${CARD}`}>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="m-0 text-base/6 font-semibold text-heading">
                      {t('shareholders.profile.latestTitle')}
                    </h2>
                    <Link to={statementPath} className={LINK}>
                      {t('shareholders.profile.fullLog')}
                    </Link>
                  </div>
                  {latest.length === 0 ? (
                    <p className="m-0 text-sm/5.5 text-text-muted">
                      {t('shareholders.details.statementTab.emptyTitle')}
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-sm/5">
                        <thead>
                          <tr className="bg-surface-2 text-xs/5 text-text-muted">
                            <th className="px-3 py-2 text-start font-medium">
                              {t('shareholders.details.statementTab.columns.date')}
                            </th>
                            <th className="px-3 py-2 text-start font-medium">
                              {t('shareholders.profile.movementType')}
                            </th>
                            <th className="px-3 py-2 text-start font-medium">
                              {t('shareholders.profile.amount')}
                            </th>
                            <th className="px-3 py-2 text-start font-medium">
                              {t('shareholders.details.currency')}
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {latest.map((tx) => (
                            <tr key={tx.id} className="border-t border-border transition-colors even:bg-row-stripe hover:bg-row-hover">
                              <td className="px-3 py-2.5 text-text-muted tabular-nums">
                                <bdi dir="ltr">{tx.effectiveDate}</bdi>
                              </td>
                              <td className="px-3 py-2.5 text-heading">
                                {t(`shareholders.details.statementTab.types.${tx.type}`)}
                              </td>
                              <td className="px-3 py-2.5">
                                <Amount
                                  value={tx.credit ?? `-${tx.debit}`}
                                  showSign
                                  tone={
                                    !tx.credit
                                      ? 'negative'
                                      : tx.bucket === 'capital'
                                        ? 'capital'
                                        : 'profit'
                                  }
                                />
                              </td>
                              <td className="px-3 py-2.5 text-text-muted">
                                <bdi dir="ltr">{tx.currency}</bdi>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </div>
            </>
          )}

          <ShareholderStatusDialog
            key={statusOpen ? `status-${shareholder.id}` : 'status-closed'}
            shareholder={statusOpen ? shareholder : null}
            onCancel={() => setStatusOpen(false)}
            onConfirm={(target) => void handleConfirmStatus(target)}
          />

          {toastMessage && (
            <div className="fixed inset-x-4 bottom-4 z-(--z-toast) sm:inset-x-auto sm:bottom-6 sm:end-6">
              <Toast tone="success" message={toastMessage} onClose={() => setToastMessage(null)} />
            </div>
          )}
        </div>
      )}
    </ShareholderPageState>
  );
}
