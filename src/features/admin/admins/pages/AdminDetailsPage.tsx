import { useEffect, useMemo, useState } from 'react';
import { KeyRound, ShieldCheck, UserCheck, UserX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, Button, ConfirmDialog, Skeleton, Tabs, Toast } from '@/ui';
import { AsyncState } from '@/components';
import { PATHS } from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import { useCan } from '@/hooks/useCan';
import { useHeaderActions, useHeaderMeta } from '@/layouts/DashboardLayout';
import { AdminStatusDialog, ResetTwoFactorDialog } from '../components/AdminConfirmDialogs.tsx';
import {
  AccountTimeline,
  AdminAccountCard,
  AdminHero,
  AdminNotice,
  AdminSessionsCard,
  AdminPermissionsCard,
  AuditLink,
  DETAILS_CARD,
  OperationsTable,
} from '../components/AdminDetailsSections.tsx';
import { EditPermissionsDialog } from '../components/EditPermissionsDialog.tsx';
import { useAdminDetails } from '../hooks/useAdminDetails.ts';
import type { AdminSession } from '../types/admins.types.ts';
import type { ToastNotice } from '../hooks/useAdminsInvitations.ts';

type DetailsTab = 'operations' | 'account';

/** صفحة تفاصيل أدمن: الهوية والصلاحيات والأرقام وعملياته وسجل حسابه */
export function AdminDetailsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const can = useCan();
  const { adminId = '' } = useParams();
  const canManage = can(PERM.securityView) && can(PERM.invitesManage);

  const [tab, setTab] = useState<DetailsTab>('operations');
  const [editOpen, setEditOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [twoFactorOpen, setTwoFactorOpen] = useState(false);
  const [sessionToEnd, setSessionToEnd] = useState<AdminSession | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const { query, details, endSessionMutation, permissionsMutation, statusMutation, twoFactorMutation } = useAdminDetails({
    adminId,
    enabled: canManage,
    onNotify: setToast,
    onPermissionsUpdated: () => setEditOpen(false),
    onStatusChanged: () => setStatusOpen(false),
    onTwoFactorReset: () => setTwoFactorOpen(false),
  });

  const admin = details?.admin ?? null;

  useHeaderMeta(
    admin
      ? {
          title: admin.name,
          breadcrumb: [
            { label: t('nav.home'), href: `#${PATHS.admin.home}` },
            { label: t('nav.security'), href: `#${PATHS.admin.security}` },
            { label: admin.name },
          ],
        }
      : null,
  );

  // عناصر الرأس تُحسب فقط عند تغيّر ما تعتمد عليه، وإلا يتكرر تحديث الإطار بلا نهاية
  const editable = Boolean(admin && !admin.isSuperAdmin);
  const suspended = admin?.status === 'suspended';
  const twoFactorEnabled = admin?.twoFactorEnabled ?? false;
  const headerActions = useMemo(
    () =>
      editable ? (
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => navigate(PATHS.admin.security)}>
            {t('admins.invitePage.back')}
          </Button>
          {!suspended && (
            <Button
              variant="secondary"
              size="sm"
              aria-label={t('admins.actions.resetTwoFactor')}
              disabled={!twoFactorEnabled}
              onClick={() => setTwoFactorOpen(true)}
            >
              <KeyRound size={15} aria-hidden="true" />
              <span className="max-md:sr-only">{t('admins.actions.resetTwoFactor')}</span>
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            aria-label={t('admins.actions.editPermissions')}
            onClick={() => {
              permissionsMutation.reset();
              setEditOpen(true);
            }}
          >
            <ShieldCheck size={15} aria-hidden="true" />
            <span className="max-sm:sr-only">{t('admins.actions.editPermissions')}</span>
          </Button>
          <Button
            variant={suspended ? 'primary' : 'danger'}
            size="sm"
            aria-label={suspended ? t('admins.actions.reactivate') : t('admins.actions.suspend')}
            onClick={() => setStatusOpen(true)}
          >
            {suspended ? <UserCheck size={15} aria-hidden="true" /> : <UserX size={15} aria-hidden="true" />}
            <span className="max-sm:sr-only">{suspended ? t('admins.actions.reactivate') : t('admins.actions.suspend')}</span>
          </Button>
        </div>
      ) : null,
    // permissionsMutation.reset ثابت المرجع
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [editable, suspended, twoFactorEnabled, t, navigate],
  );
  useHeaderActions(headerActions);

  if (!canManage) {
    return (
      <Alert tone="warning" title={t('admins.guard.title')}>
        {t('admins.guard.body')}
      </Alert>
    );
  }

  if (query.isLoading) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        <Skeleton height={260} />
        <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <Skeleton height={280} />
          <Skeleton height={280} />
        </div>
        <Skeleton height={300} />
      </div>
    );
  }

  return (
    <AsyncState
      isLoading={false}
      isError={query.isError}
      isEmpty={!details}
      onRetry={() => query.refetch()}
      empty={{
        title: t('admins.detailsPage.notFoundTitle'),
        description: t('admins.detailsPage.notFoundBody'),
        action: (
          <Button variant="secondary" onClick={() => navigate(PATHS.admin.security)}>
            {t('admins.detailsPage.backToList')}
          </Button>
        ),
      }}
    >
      {details && admin && (
        <div className="flex flex-col gap-4 sm:gap-5">
          {admin.status === 'suspended' && (
            <Alert tone="warning" title={t('admins.detailsPage.suspendedTitle')}>
              {details.suspension
                ? t('admins.detailsPage.suspendedBody', { by: details.suspension.by, at: details.suspension.at })
                : t('admins.statusDialog.suspendPoints.0')}
            </Alert>
          )}
          <AdminHero details={details} />
          <AdminNotice />

          <div className="grid gap-4 sm:gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <AdminAccountCard details={details} />
            <AdminPermissionsCard details={details} />
          </div>

          <AdminSessionsCard sessions={details.sessions} editable={editable} onEnd={setSessionToEnd} />

          <section className={`${DETAILS_CARD} flex flex-col`}>
            <div className="px-2 pt-2 sm:px-4 sm:pt-3">
              <Tabs
                id="admin-details-tabs"
                label={admin.name}
                activeKey={tab}
                onChange={(key: string) => setTab(key as DetailsTab)}
                tabs={[
                  { key: 'operations', label: t('admins.detailsPage.tabs.operations'), count: details.operations.length },
                  { key: 'account', label: t('admins.detailsPage.tabs.account'), count: details.accountEvents.length },
                ]}
              />
            </div>
            <div className="flex flex-col gap-3 p-3 sm:p-5">
              <p className="m-0 text-[13px] text-text-muted">
                {tab === 'operations' ? t('admins.detailsPage.operationsHint') : t('admins.detailsPage.accountHint')}
              </p>
              {tab === 'operations' ? <OperationsTable rows={details.operations} /> : <AccountTimeline rows={details.accountEvents} />}
              <AuditLink href={`#${PATHS.admin.auditLogs}?admin=${encodeURIComponent(admin.id)}`} />
            </div>
          </section>
        </div>
      )}

      {editOpen && admin && (
        <EditPermissionsDialog
          key={admin.id}
          admin={admin}
          loading={permissionsMutation.isPending}
          serverError={permissionsMutation.error ? permissionsMutation.error.message : null}
          onCancel={() => {
            permissionsMutation.reset();
            setEditOpen(false);
          }}
          onSubmit={(_id, permissions) => permissionsMutation.mutate(permissions)}
        />
      )}

      <AdminStatusDialog
        admin={statusOpen ? admin : null}
        loading={statusMutation.isPending}
        onCancel={() => setStatusOpen(false)}
        onConfirm={(a) => statusMutation.mutate(a.status === 'suspended' ? 'active' : 'suspended')}
      />

      <ResetTwoFactorDialog
        admin={twoFactorOpen ? admin : null}
        loading={twoFactorMutation.isPending}
        onCancel={() => setTwoFactorOpen(false)}
        onConfirm={() => twoFactorMutation.mutate()}
      />

      {sessionToEnd && (
        <ConfirmDialog
          open
          id="end-admin-session"
          title={t('admins.detailsPage.sessionsCard.confirmTitle')}
          confirmLabel={t('admins.detailsPage.sessionsCard.end')}
          cancelLabel={t('common.cancel')}
          loading={endSessionMutation.isPending}
          onCancel={() => setSessionToEnd(null)}
          onConfirm={() =>
            endSessionMutation.mutate(sessionToEnd.id, { onSettled: () => setSessionToEnd(null) })
          }
        >
          <p className="m-0 text-sm/5.5 text-text-muted">
            <bdi dir="ltr">{sessionToEnd.device}</bdi> — {t('admins.detailsPage.sessionsCard.confirmBody')}
          </p>
        </ConfirmDialog>
      )}

      {toast && (
        <div className="fixed inset-x-4 bottom-4 z-[var(--z-toast)] sm:inset-x-auto sm:bottom-6 sm:end-6">
          <Toast tone={toast.tone} message={toast.message} onClose={() => setToast(null)} />
        </div>
      )}
    </AsyncState>
  );
}
