import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, Button, ConfirmDialog, DropdownMenu, ResponsiveDataTable, EmptyState, Pagination, StatusBadge, Tabs, Toast } from '@/ui';
import { AsyncState } from '@/components';
import { env } from '@/configs/env';
import { PATHS } from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import { useCan } from '@/hooks/useCan';
import { usePagination } from '@/hooks/usePagination';
import { hoursLabel } from '@/utils';
import { AdminStatusDialog, ResetTwoFactorDialog } from '../components/AdminConfirmDialogs.tsx';
import { AdminDetailsDialog } from '../components/AdminDetailsDialog.tsx';
import { EditPermissionsDialog } from '../components/EditPermissionsDialog.tsx';
import { InviteAdminDialog } from '../components/InviteAdminDialog.tsx';
import { InviteSentDialog } from '../components/InviteSentDialog.tsx';
import { PermissionChips } from '../components/PermissionChips.tsx';
import { useAdminsInvitations, type ToastNotice } from '../hooks/useAdminsInvitations.ts';
import type { AdminInvitation, AdminMember, AdminsScenario, InviteAdminResult } from '../types/admins.types.ts';

type ActiveTab = 'admins' | 'invitations';

export function AdminsInvitationsPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const can = useCan();
  const [params] = useSearchParams();

  const canManage = can(PERM.securityView) && can(PERM.invitesManage);
  const preview = env.useMocks ? params.get('preview') : null;
  const scenario: AdminsScenario | undefined = preview === 'empty' ? 'empty' : undefined;

  const [activeTab, setActiveTab] = useState<ActiveTab>('admins');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [sentInvite, setSentInvite] = useState<InviteAdminResult | null>(null);
  const [editingAdmin, setEditingAdmin] = useState<AdminMember | null>(null);
  const [statusTarget, setStatusTarget] = useState<AdminMember | null>(null);
  const [detailsTarget, setDetailsTarget] = useState<AdminMember | null>(null);
  const [twoFactorTarget, setTwoFactorTarget] = useState<AdminMember | null>(null);
  const [cancelTarget, setCancelTarget] = useState<AdminInvitation | null>(null);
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
    inviteMutation,
    permissionsMutation,
    statusMutation,
    resendMutation,
    cancelMutation,
    twoFactorMutation,
  } = useAdminsInvitations({
    enabled: canManage && preview !== 'loading',
    scenario,
    onNotify: setToast,
    onInvited: (result) => {
      setInviteOpen(false);
      setActiveTab('invitations');
      setSentInvite(result);
    },
    onPermissionsUpdated: () => setEditingAdmin(null),
    onStatusChanged: () => setStatusTarget(null),
    onInvitationCanceled: () => setCancelTarget(null),
    onTwoFactorReset: () => setTwoFactorTarget(null),
  });

  const adminsPager = usePagination(admins, { initialPerPage: 5 });
  const invitationsPager = usePagination(invitations, { initialPerPage: 5 });
  const activePager = activeTab === 'admins' ? adminsPager : invitationsPager;
  const isLoading = preview === 'loading' || query.isLoading;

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
            <span className="font-semibold text-heading">{row.name}</span>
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
          <DropdownMenu
            label={t('admins.actions.adminMenuAria', { name: row.name })}
            items={[
              {
                key: 'details',
                label: t('admins.actions.viewDetails'),
                onSelect: () => setDetailsTarget(row),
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
        );
      },
    },
  ];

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
        </div>
      ),
    },
    {
      key: 'permissions',
      label: t('admins.columns.permissions'),
      render: (row: AdminInvitation) => <PermissionChips permissions={row.permissions} />,
    },
    {
      key: 'sentAt',
      label: t('admins.columns.sentAt'),
      render: (row: AdminInvitation) => (
        <bdi dir="ltr" className="text-sm text-text tabular-nums">
          {row.sentAt}
        </bdi>
      ),
    },
    {
      key: 'status',
      label: t('admins.columns.status'),
      render: (row: AdminInvitation) => {
        if (row.status === 'pending') {
          const hrs = row.expiresInHours ?? 24;
          const label = i18n.language === 'en' ? `Expires in ${hrs}h` : `تنتهي خلال ${hoursLabel(hrs)}`;
          return <StatusBadge status="pending" label={label} />;
        }
        return <StatusBadge status="expired" label={t('status.expired')} />;
      },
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
              disabled: resendMutation.isPending,
              onSelect: () => resendMutation.mutate(row),
            },
            {
              key: 'cancel',
              label: t('admins.actions.cancelInvite'),
              tone: 'danger',
              separatorBefore: true,
              onSelect: () => setCancelTarget(row),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <p className="m-0 max-w-2xl text-sm/6 text-text-muted">{t('admins.notice')}</p>
        <Button
          variant="accent"
          className="justify-center max-sm:w-full"
          onClick={() => {
            inviteMutation.reset();
            setInviteOpen(true);
          }}
        >
          <Plus size={16} aria-hidden="true" />
          {t('admins.inviteButton')}
        </Button>
      </div>

      <section className="flex flex-1 flex-col rounded-[var(--radius-md)] border border-border bg-surface shadow-[var(--shadow-card)]">
        <div className="px-2 pt-2 sm:px-4 sm:pt-3">
          <Tabs
            id="admins-invitations-tabs"
            label={t('admins.title')}
            activeKey={activeTab}
            onChange={(key: string) => setActiveTab(key as ActiveTab)}
            tabs={[
              { key: 'admins', label: t('admins.tabs.admins'), count: isLoading ? undefined : admins.length },
              { key: 'invitations', label: t('admins.tabs.invitations'), count: isLoading ? undefined : invitations.length },
            ]}
          />
        </div>

        <div className="flex-1 p-3 sm:p-5">
          <AsyncState isLoading={isLoading} isError={query.isError} isEmpty={false} empty={undefined} onRetry={() => query.refetch()}>
            {activeTab === 'admins' ? (
              <ResponsiveDataTable columns={adminColumns} rows={adminsPager.pageItems} emptyText={t('admins.empty.admins')} />
            ) : invitations.length === 0 ? (
              <EmptyState
                title={t('admins.empty.invitationsTitle')}
                description={t('admins.empty.invitationsDesc')}
                action={
                  <Button
                    variant="accent"
                    onClick={() => {
                      inviteMutation.reset();
                      setInviteOpen(true);
                    }}
                  >
                    {t('admins.inviteButton')}
                  </Button>
                }
              />
            ) : (
              <ResponsiveDataTable columns={invitationColumns} rows={invitationsPager.pageItems} />
            )}
          </AsyncState>
        </div>

        {!isLoading && !query.isError && activePager.total > 0 && (
          <Pagination
            embedded
            className="mt-auto"
            page={activePager.page}
            lastPage={activePager.lastPage}
            perPage={activePager.perPage}
            total={activePager.total}
            pageSizeOptions={[5, 10, 20]}
            onChange={activePager.setPage}
            onPerPageChange={activePager.setPerPage}
          />
        )}
      </section>

      {inviteOpen && (
        <InviteAdminDialog
          open={inviteOpen}
          loading={inviteMutation.isPending}
          serverError={inviteMutation.error}
          admins={admins}
          invitations={invitations}
          onClearServerError={() => inviteMutation.reset()}
          onCancel={() => {
            inviteMutation.reset();
            setInviteOpen(false);
          }}
          onSubmit={(values) => inviteMutation.mutate(values)}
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

      <AdminDetailsDialog
        admin={detailsTarget}
        onClose={() => setDetailsTarget(null)}
        onEditPermissions={(admin) => {
          setDetailsTarget(null);
          permissionsMutation.reset();
          setEditingAdmin(admin);
        }}
      />

      <ConfirmDialog
        open={cancelTarget !== null}
        id="cancel-admin-invitation"
        tone="danger"
        title={t('admins.cancelDialog.title', { name: cancelTarget?.name ?? '' })}
        confirmLabel={t('admins.cancelDialog.confirm')}
        cancelLabel={t('common.back')}
        loading={cancelMutation.isPending}
        onCancel={() => setCancelTarget(null)}
        onConfirm={() => {
          if (!cancelTarget) return;
          cancelMutation.mutate(cancelTarget);
        }}
      >
        {t('admins.cancelDialog.bodyPrefix')}{' '}
        <bdi dir="ltr" className="font-medium text-text">
          {cancelTarget?.email}
        </bdi>{' '}
        {t('admins.cancelDialog.bodySuffix')}
      </ConfirmDialog>

      {toast && (
        <div className="fixed bottom-6 inset-inline-end-6 z-[var(--z-toast)]">
          <Toast tone={toast.tone} message={toast.message} onClose={() => setToast(null)} />
        </div>
      )}
    </div>
  );
}
