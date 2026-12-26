import { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, Button, DropdownMenu, ResponsiveDataTable, EmptyState, Pagination, Select, StatusBadge, Tabs, Toast } from '@/ui';
import { AsyncState } from '@/components';
import { env } from '@/configs/env';
import { PATHS, adminDetailsPath } from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import { useCan } from '@/hooks/useCan';
import { usePagination } from '@/hooks/usePagination';
import { useHeaderActions } from '@/layouts/DashboardLayout';
import { AdminStatusDialog, ResetTwoFactorDialog } from '../components/AdminConfirmDialogs.tsx';
import { AdminsListSkeleton } from '../components/AdminsListSkeleton.tsx';
import { EditPermissionsDialog } from '../components/EditPermissionsDialog.tsx';
import { CancelInvitationDialog, ResendInvitationDialog } from '../components/InvitationDialogs.tsx';
import { InviteSentDialog } from '../components/InviteSentDialog.tsx';
import { PermissionChips } from '../components/PermissionChips.tsx';
import { useAdminsInvitations, type ToastNotice } from '../hooks/useAdminsInvitations.ts';
import type { AdminInvitation, AdminMember, AdminsScenario, InviteAdminResult } from '../types/admins.types.ts';

type ActiveTab = 'admins' | 'invitations';

export function AdminsInvitationsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const can = useCan();
  const [params] = useSearchParams();
  const location = useLocation();

  const canManage = can(PERM.securityView) && can(PERM.invitesManage);
  const preview = env.useMocks ? params.get('preview') : null;
  const scenario: AdminsScenario | undefined =
    preview === 'empty' ? 'empty' : preview === 'error' ? 'error' : undefined;

  // بعد إرسال دعوة من صفحة الدعوة نعود هنا بنتيجتها في حالة التنقّل
  const arrivedInvite = (location.state as { invited?: InviteAdminResult } | null)?.invited ?? null;
  const [activeTab, setActiveTab] = useState<ActiveTab>(arrivedInvite ? 'invitations' : 'admins');
  const [sentInvite, setSentInvite] = useState<InviteAdminResult | null>(arrivedInvite);
  const openInvite = () => navigate(PATHS.admin.inviteAdmin);
  const [editingAdmin, setEditingAdmin] = useState<AdminMember | null>(null);
  const [statusTarget, setStatusTarget] = useState<AdminMember | null>(null);
  const [twoFactorTarget, setTwoFactorTarget] = useState<AdminMember | null>(null);
  const [cancelTarget, setCancelTarget] = useState<AdminInvitation | null>(null);
  const [resendTarget, setResendTarget] = useState<AdminInvitation | null>(null);
  const [resentInvite, setResentInvite] = useState<InviteAdminResult | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const {
    query,
    admins,
    invitations,
    permissionsMutation,
    statusMutation,
    resendMutation,
    cancelMutation,
    twoFactorMutation,
  } = useAdminsInvitations({
    enabled: canManage && preview !== 'loading',
    scenario,
    onNotify: setToast,
    onInvited: () => {},
    onPermissionsUpdated: () => setEditingAdmin(null),
    onStatusChanged: () => setStatusTarget(null),
    onInvitationCanceled: () => setCancelTarget(null),
    onInvitationResent: (result) => {
      setResendTarget(null);
      setResentInvite(result);
    },
    onTwoFactorReset: () => setTwoFactorTarget(null),
  });

  const adminsPager = usePagination(admins, { initialPerPage: 5 });
  const [inviteStatus, setInviteStatus] = useState<AdminInvitation['status'] | ''>('');
  const shownInvitations = useMemo(() => invitations.filter((i) => !inviteStatus || i.status === inviteStatus), [invitations, inviteStatus]);
  const invitationsPager = usePagination(shownInvitations, { initialPerPage: 5 });
  const activePager = activeTab === 'admins' ? adminsPager : invitationsPager;
  const isLoading = preview === 'loading' || query.isLoading;

  const inviteHeaderAction = useMemo(
    () =>
      canManage ? (
        <Button variant="accent" size="sm" onClick={() => navigate(PATHS.admin.inviteAdmin)}>
          <Plus size={15} aria-hidden="true" />
          {t('admins.inviteButton')}
        </Button>
      ) : null,
    [canManage, navigate, t],
  );
  const hasHeaderSlot = useHeaderActions(inviteHeaderAction);

  if (!canManage) {
    return (
      <Alert
        tone="warning"
        title={t('admins.guard.title')}
        action={
          <Button variant="secondary" size="sm" onClick={() => navigate(PATHS.admin.home)}>
            {t('common.backToHome')}
          </Button>
        }
      >
        {t('admins.guard.body')}
      </Alert>
    );
  }

  const adminColumns = [
    {
      key: 'admin',
      label: t('admins.columns.admin'),
      render: (row: AdminMember) => (
        <div className="flex flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`#${adminDetailsPath(row.id)}`}
              className="font-semibold text-heading no-underline hover:text-primary-text hover:underline"
            >
              {row.name}
            </a>
            {row.isSuperAdmin && (
              <span
                title={t('admins.superAdminHint')}
                className="inline-flex cursor-help items-center rounded-full bg-[var(--accent)] px-2 py-0.5 text-[11px] leading-4 font-semibold text-[var(--on-accent)]"
              >
                {t('admins.superAdminBadge')}
              </span>
            )}
          </div>
          <bdi dir="ltr" className="w-fit text-xs text-text-muted">
            {row.email}
          </bdi>
        </div>
      ),
    },
    {
      key: 'permissions',
      label: t('admins.columns.permissions'),
      render: (row: AdminMember) => <PermissionChips permissions={row.permissions} isSuperAdmin={row.isSuperAdmin} />,
    },
    {
      key: 'lastLoginAt',
      label: t('admins.columns.lastLogin'),
      render: (row: AdminMember) =>
        row.lastLoginAt ? (
          <bdi dir="ltr" className="text-sm text-text tabular-nums">
            {row.lastLoginAt}
          </bdi>
        ) : (
          <span className="text-sm text-text-muted">—</span>
        ),
    },
    {
      key: 'status',
      label: t('admins.columns.status'),
      render: (row: AdminMember) => <StatusBadge status={row.status} label={t(`status.${row.status}`)} />,
    },
    {
      key: 'actions',
      label: '',
      align: 'end' as const,
      render: (row: AdminMember) => {
        if (row.isSuperAdmin) return null;
        const isSuspended = row.status === 'suspended';
        return (
          <div className="inline-flex items-center justify-end gap-3">
            <Link
              to={adminDetailsPath(row.id)}
              onClick={(e) => e.stopPropagation()}
              className="text-xs/5 font-medium whitespace-nowrap text-primary-text no-underline hover:underline"
            >
              {t('admins.actions.detailsAndPermissions')}
            </Link>
            <DropdownMenu
              label={t('admins.actions.adminMenuAria', { name: row.name })}
              items={[
                {
                  key: 'details',
                  label: t('admins.actions.viewDetails'),
                  onSelect: () => navigate(adminDetailsPath(row.id)),
                },
                {
                  key: 'edit-permissions',
                  label: t('admins.actions.editPermissions'),
                  onSelect: () => {
                    permissionsMutation.reset();
                    setEditingAdmin(row);
                  },
                },
                {
                  key: 'reset-2fa',
                  label: t('admins.actions.resetTwoFactor'),
                  disabled: !row.twoFactorEnabled,
                  onSelect: () => setTwoFactorTarget(row),
                },
                {
                  key: 'toggle-status',
                  label: isSuspended ? t('admins.actions.reactivate') : t('admins.actions.suspend'),
                  tone: isSuspended ? undefined : 'danger',
                  separatorBefore: true,
                  onSelect: () => setStatusTarget(row),
                },
              ]}
            />
          </div>
        );
      },
    },
  ];

  const INVITATION_BADGE = { pending: 'invited', expired: 'expired', canceled: 'closed' } as const;
  const ltrCell = (value: string) => (
    <bdi dir="ltr" className="text-sm text-text tabular-nums">
      {value}
    </bdi>
  );

  const invitationColumns = [
    {
      key: 'invitee',
      label: t('admins.columns.invitee'),
      render: (row: AdminInvitation) => (
        <div className="flex flex-col gap-0.5">
          <span className="font-semibold text-heading">{row.name}</span>
          <bdi dir="ltr" className="w-fit text-xs text-text-muted">
            {row.email}
          </bdi>
          {row.phone && (
            <bdi dir="ltr" className="w-fit text-xs text-text-muted tabular-nums">
              {row.phone}
            </bdi>
          )}
        </div>
      ),
    },
    {
      key: 'permissions',
      label: t('admins.columns.permissions'),
      render: (row: AdminInvitation) => <PermissionChips permissions={row.permissions} />,
    },
    { key: 'sentAt', label: t('admins.columns.sent'), render: (row: AdminInvitation) => ltrCell(row.sentAt) },
    { key: 'expiresAt', label: t('admins.columns.expires'), render: (row: AdminInvitation) => ltrCell(row.expiresAt) },
    {
      key: 'status',
      label: t('admins.columns.status'),
      render: (row: AdminInvitation) => (
        <StatusBadge status={INVITATION_BADGE[row.status]} label={t(`admins.invitationStatus.${row.status}`)} />
      ),
    },
    {
      key: 'actions',
      label: '',
      align: 'end' as const,
      render: (row: AdminInvitation) => (
        <DropdownMenu
          label={t('admins.actions.inviteMenuAria', { name: row.name })}
          items={[
            {
              key: 'resend',
              label: t('admins.actions.resendInvite'),
              onSelect: () => {
                resendMutation.reset();
                setResendTarget(row);
              },
            },
            ...(row.status === 'pending'
              ? [
                  {
                    key: 'cancel',
                    label: t('admins.actions.cancelInvite'),
                    tone: 'danger',
                    onSelect: () => setCancelTarget(row),
                  },
                ]
              : []),
          ]}
        />
      ),
    },
  ];

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <p className="m-0 flex-1 text-center text-sm/6 text-text-muted">{t('admins.notice')}</p>
        {!hasHeaderSlot && (
          <Button
            variant="accent"
            className="justify-center max-sm:w-full"
            onClick={openInvite}
          >
            <Plus size={16} aria-hidden="true" />
            {t('admins.inviteButton')}
          </Button>
        )}
      </div>

      <section className="flex flex-col rounded-[var(--radius-md)] border border-border bg-surface shadow-[var(--shadow-card)]">
        <div className="px-2 pt-2 sm:px-4 sm:pt-3 [&>[role=tablist]]:justify-center">
          <Tabs
            id="admins-invitations-tabs"
            label={t('admins.title')}
            activeKey={activeTab}
            onChange={(key: string) => setActiveTab(key as ActiveTab)}
            tabs={[
              { key: 'admins', label: t('admins.tabs.admins'), count: isLoading || query.isError ? undefined : admins.length },
              { key: 'invitations', label: t('admins.tabs.invitations'), count: isLoading || query.isError ? undefined : invitations.filter((i) => i.status === 'pending').length },
            ]}
          />
        </div>

        <div className="flex-1 p-3 sm:p-5">
          <AsyncState
            isLoading={isLoading}
            isError={query.isError}
            isEmpty={false}
            empty={undefined}
            loadingFallback={<AdminsListSkeleton />}
            errorTitle={t('admins.error.title')}
            errorMessage={t('admins.error.body')}
            onRetry={() => query.refetch()}
          >
            {activeTab === 'admins' ? (
              <ResponsiveDataTable
                columns={adminColumns}
                rows={adminsPager.pageItems}
                emptyText={t('admins.empty.admins')}
                onRowClick={(row: AdminMember) => navigate(adminDetailsPath(row.id))}
              />
            ) : invitations.length === 0 ? (
              <EmptyState
                title={t('admins.empty.invitationsTitle')}
                description={t('admins.empty.invitationsDesc')}
                action={
                  <Button variant="accent" onClick={openInvite}>
                    {t('admins.inviteButton')}
                  </Button>
                }
              />
            ) : (
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <p className="m-0 min-w-0 flex-1 basis-60 text-[13px] text-text-muted">{t('admins.invitationsHint')}</p>
                  <div className="w-full sm:w-48">
                    <Select
                      id="invitations-status"
                      label={t('admins.invitationFilter.label')}
                      value={inviteStatus}
                      onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setInviteStatus(e.target.value as typeof inviteStatus)}
                      options={[{ value: '', label: t('admins.invitationFilter.all') }, ...(['pending', 'expired', 'canceled'] as const).map((s) => ({ value: s, label: t(`admins.invitationStatus.${s}`) }))]}
                    />
                  </div>
                </div>
                <ResponsiveDataTable columns={invitationColumns} rows={invitationsPager.pageItems} emptyText={t('admins.invitationFilter.none')} />
              </div>
            )}
          </AsyncState>
        </div>

      </section>

      {!isLoading && !query.isError && activePager.total > 0 && (
        <Pagination
          page={activePager.page}
          lastPage={activePager.lastPage}
          perPage={activePager.perPage}
          total={activePager.total}
          pageSizeOptions={[5, 10, 20]}
          onChange={activePager.setPage}
          onPerPageChange={activePager.setPerPage}
        />
      )}

      <InviteSentDialog result={sentInvite} onClose={() => setSentInvite(null)} />

      {editingAdmin && (
        <EditPermissionsDialog
          key={editingAdmin.id}
          admin={editingAdmin}
          loading={permissionsMutation.isPending}
          serverError={permissionsMutation.error ? permissionsMutation.error.message : null}
          onCancel={() => {
            permissionsMutation.reset();
            setEditingAdmin(null);
          }}
          onSubmit={(adminId, permissions) => permissionsMutation.mutate({ adminId, permissions })}
        />
      )}

      <AdminStatusDialog
        admin={statusTarget}
        loading={statusMutation.isPending}
        onCancel={() => setStatusTarget(null)}
        onConfirm={(admin) =>
          statusMutation.mutate({ admin, nextStatus: admin.status === 'suspended' ? 'active' : 'suspended' })
        }
      />

      <ResetTwoFactorDialog
        admin={twoFactorTarget}
        loading={twoFactorMutation.isPending}
        onCancel={() => setTwoFactorTarget(null)}
        onConfirm={(admin) => twoFactorMutation.mutate(admin)}
      />

      <ResendInvitationDialog
        invitation={resendTarget}
        loading={resendMutation.isPending}
        onCancel={() => setResendTarget(null)}
        onConfirm={(inv) => resendMutation.mutate(inv)}
      />

      <InviteSentDialog result={resentInvite} variant="resent" onClose={() => setResentInvite(null)} />

      <CancelInvitationDialog
        invitation={cancelTarget}
        loading={cancelMutation.isPending}
        onCancel={() => setCancelTarget(null)}
        onConfirm={(inv) => cancelMutation.mutate(inv)}
      />

      {toast && (
        <div className="fixed inset-x-4 bottom-4 z-[var(--z-toast)] sm:inset-x-auto sm:bottom-6 sm:end-6">
          <Toast tone={toast.tone} message={toast.message} onClose={() => setToast(null)} />
        </div>
      )}
    </div>
  );
}
