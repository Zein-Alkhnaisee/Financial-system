import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, Button, ConfirmDialog, DataTable, DropdownMenu, EmptyState, Pagination, StatusBadge, Tabs, Toast } from '@/design-system';
import { AsyncState } from '@/components';
import { env } from '@/configs/env';
import { PATHS } from '@/configs/paths';
import { PERM, type Permission } from '@/configs/permissions';
import { useCan } from '@/hooks/useCan';
import { usePagination } from '@/hooks/usePagination';
import type { AdminInvitation, AdminMember, AdminsInvitationsData, InviteAdminInput } from '@/types/admins';
import { hoursLabel } from '@/utils';
import {
  cancelInvitation,
  getAdminsAndInvitations,
  inviteAdmin,
  resendInvitation,
  toggleAdminStatus,
  updateAdminPermissions,
  type AdminsScenario,
} from './adminsApi.ts';
import { EditPermissionsDialog } from './EditPermissionsDialog.tsx';
import { InviteAdminDialog } from './InviteAdminDialog.tsx';
import { PermissionChips } from './PermissionChips.tsx';

type ActiveTab = 'admins' | 'invitations';

interface ToastState {
  tone: 'success' | 'danger' | 'info' | 'warning';
  message: string;
}

const SUPER_ADMIN_NOTICE =
  'هذه الصفحة للسوبر أدمن فقط. في كل شركة سوبر أدمن واحد، يملك كل الصلاحيات، ولا يمكن إيقافه أو تعديل صلاحياته. لنقل الدور إلى أدمن آخر تواصل مع إدارة المنصة.';

export function AdminsInvitationsPage() {
  const navigate = useNavigate();
  const can = useCan();
  const queryClient = useQueryClient();
  const [params] = useSearchParams();

  const canManage = can(PERM.securityView) && can(PERM.invitesManage);
  const preview = env.useMocks ? params.get('preview') : null;
  const scenario: AdminsScenario | undefined = preview === 'empty' ? 'empty' : undefined;
  const queryKey = useMemo(() => ['admin', 'admins-invitations', scenario ?? 'default'] as const, [scenario]);

  const [activeTab, setActiveTab] = useState<ActiveTab>('admins');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<AdminMember | null>(null);
  const [statusTarget, setStatusTarget] = useState<AdminMember | null>(null);
  const [cancelTarget, setCancelTarget] = useState<AdminInvitation | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const query = useQuery({
    queryKey,
    queryFn: () => getAdminsAndInvitations(scenario),
    enabled: canManage && preview !== 'loading',
  });

  const inviteMutation = useMutation({
    mutationFn: (input: InviteAdminInput) => inviteAdmin(input),
    onSuccess: (created) => {
      queryClient.setQueryData<AdminsInvitationsData>(queryKey, (prev) =>
        prev ? { ...prev, invitations: [created, ...prev.invitations] } : prev,
      );
      setInviteOpen(false);
      setActiveTab('invitations');
      setToast({ tone: 'success', message: `تم إرسال الدعوة إلى ${created.name} بنجاح.` });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'admins-invitations'] });
    },
  });

  const permissionsMutation = useMutation({
    mutationFn: ({ adminId, permissions }: { adminId: string; permissions: Permission[] }) =>
      updateAdminPermissions({ adminId, permissions }),
    onSuccess: (updated) => {
      queryClient.setQueryData<AdminsInvitationsData>(queryKey, (prev) =>
        prev ? { ...prev, admins: prev.admins.map((a) => (a.id === updated.id ? updated : a)) } : prev,
      );
      setEditingAdmin(null);
      setToast({ tone: 'success', message: `تم تحديث صلاحيات ${updated.name}.` });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'admins-invitations'] });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ admin, nextStatus }: { admin: AdminMember; nextStatus: 'active' | 'suspended' }) =>
      toggleAdminStatus({ adminId: admin.id, status: nextStatus }),
    onSuccess: (updated) => {
      queryClient.setQueryData<AdminsInvitationsData>(queryKey, (prev) =>
        prev ? { ...prev, admins: prev.admins.map((a) => (a.id === updated.id ? updated : a)) } : prev,
      );
      setStatusTarget(null);
      setToast({
        tone: 'success',
        message: updated.status === 'suspended' ? `تم إيقاف حساب ${updated.name}.` : `تم إعادة تفعيل حساب ${updated.name}.`,
      });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'admins-invitations'] });
    },
    onError: (err: Error) => {
      setStatusTarget(null);
      setToast({ tone: 'danger', message: err.message || 'تعذّر تحديث حالة الحساب.' });
    },
  });

  const resendMutation = useMutation({
    mutationFn: (inv: AdminInvitation) => resendInvitation(inv.id),
    onSuccess: (updated) => {
      queryClient.setQueryData<AdminsInvitationsData>(queryKey, (prev) =>
        prev ? { ...prev, invitations: prev.invitations.map((i) => (i.id === updated.id ? updated : i)) } : prev,
      );
      setToast({ tone: 'success', message: `تمت إعادة إرسال الدعوة إلى ${updated.email}.` });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'admins-invitations'] });
    },
    onError: (err: Error) => {
      setToast({ tone: 'danger', message: err.message || 'تعذّر إعادة إرسال الدعوة.' });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (inv: AdminInvitation) => cancelInvitation(inv.id),
    onSuccess: (_data, inv) => {
      queryClient.setQueryData<AdminsInvitationsData>(queryKey, (prev) =>
        prev ? { ...prev, invitations: prev.invitations.filter((i) => i.id !== inv.id) } : prev,
      );
      setCancelTarget(null);
      setToast({ tone: 'info', message: `تم إلغاء دعوة ${inv.name}.` });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'admins-invitations'] });
    },
    onError: (err: Error) => {
      setCancelTarget(null);
      setToast({ tone: 'danger', message: err.message || 'تعذّر إلغاء الدعوة.' });
    },
  });

  const admins = query.data?.admins ?? [];
  const invitations = query.data?.invitations ?? [];
  const adminsPager = usePagination(admins, { initialPerPage: 5 });
  const invitationsPager = usePagination(invitations, { initialPerPage: 5 });
  const activePager = activeTab === 'admins' ? adminsPager : invitationsPager;
  const isLoading = preview === 'loading' || query.isLoading;

  if (!canManage) {
    return (
      <Alert
        tone="warning"
        title="هذه الصفحة للسوبر أدمن فقط"
        action={
          <Button variant="secondary" size="sm" onClick={() => navigate(PATHS.admin.home)}>
            العودة للرئيسية
          </Button>
        }
      >
        لا تملك صلاحية إدارة الأدمن والدعوات. تواصل مع السوبر أدمن في شركتك عند الحاجة.
      </Alert>
    );
  }

  const adminColumns = [
    {
      key: 'admin',
      label: 'الأدمن',
      render: (row: AdminMember) => (
        <div className="flex flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-heading">{row.name}</span>
            {row.isSuperAdmin && (
              <span className="inline-flex items-center rounded-full bg-[var(--accent)] px-2 py-0.5 text-[11px] leading-4 font-semibold text-[var(--on-accent)]">
                سوبر أدمن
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
      label: 'الصلاحيات',
      render: (row: AdminMember) => <PermissionChips permissions={row.permissions} isSuperAdmin={row.isSuperAdmin} />,
    },
    {
      key: 'lastLoginAt',
      label: 'آخر دخول',
      render: (row: AdminMember) =>
        row.lastLoginAt ? (
          <bdi dir="ltr" className="rl-num text-sm text-text">
            {row.lastLoginAt}
          </bdi>
        ) : (
          <span className="text-sm text-text-muted">—</span>
        ),
    },
    {
      key: 'status',
      label: 'الحالة',
      render: (row: AdminMember) => <StatusBadge status={row.status} />,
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
            label={`إجراءات ${row.name}`}
            items={[
              {
                key: 'edit-permissions',
                label: 'تعديل الصلاحيات',
                onSelect: () => {
                  permissionsMutation.reset();
                  setEditingAdmin(row);
                },
              },
              {
                key: 'toggle-status',
                label: isSuspended ? 'إعادة تفعيل الحساب' : 'إيقاف الحساب',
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
      label: 'المدعو',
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
      label: 'الصلاحيات',
      render: (row: AdminInvitation) => <PermissionChips permissions={row.permissions} />,
    },
    {
      key: 'sentAt',
      label: 'تاريخ الإرسال',
      render: (row: AdminInvitation) => (
        <bdi dir="ltr" className="rl-num text-sm text-text">
          {row.sentAt}
        </bdi>
      ),
    },
    {
      key: 'status',
      label: 'الحالة',
      render: (row: AdminInvitation) =>
        row.status === 'pending' ? (
          <StatusBadge status="pending" label={`تنتهي خلال ${hoursLabel(row.expiresInHours ?? 24)}`} />
        ) : (
          <StatusBadge status="expired" label="منتهية" />
        ),
    },
    {
      key: 'actions',
      label: '',
      align: 'end' as const,
      render: (row: AdminInvitation) => (
        <DropdownMenu
          label={`إجراءات دعوة ${row.name}`}
          items={[
            {
              key: 'resend',
              label: 'إعادة إرسال الدعوة',
              disabled: resendMutation.isPending,
              onSelect: () => resendMutation.mutate(row),
            },
            {
              key: 'cancel',
              label: 'إلغاء الدعوة',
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="m-0 max-w-3xl text-sm text-text-muted">{SUPER_ADMIN_NOTICE}</p>
        <Button
          variant="accent"
          onClick={() => {
            inviteMutation.reset();
            setInviteOpen(true);
          }}
        >
          <Plus size={16} aria-hidden="true" />
          دعوة أدمن
        </Button>
      </div>

      <section className="flex flex-1 flex-col rounded-[var(--radius-md)] border border-border bg-surface shadow-[var(--shadow-card)]">
        <div className="px-4 pt-3">
          <Tabs
            id="admins-invitations-tabs"
            label="الأدمن والدعوات"
            activeKey={activeTab}
            onChange={(key: string) => setActiveTab(key as ActiveTab)}
            tabs={[
              { key: 'admins', label: 'الأدمن', count: isLoading ? undefined : admins.length },
              { key: 'invitations', label: 'الدعوات', count: isLoading ? undefined : invitations.length },
            ]}
          />
        </div>

        <div className="flex-1 p-5">
          <AsyncState isLoading={isLoading} isError={query.isError} isEmpty={false} empty={undefined} onRetry={() => query.refetch()}>
            {activeTab === 'admins' ? (
              <DataTable columns={adminColumns} rows={adminsPager.pageItems} emptyText="لا يوجد أدمن مسجّلون بعد." />
            ) : invitations.length === 0 ? (
              <EmptyState
                title="لا توجد دعوات معلّقة"
                description="عند إرسال دعوة لأدمن جديد ستظهر هنا حتى يتم قبولها أو إلغاؤها."
                action={
                  <Button
                    variant="accent"
                    onClick={() => {
                      inviteMutation.reset();
                      setInviteOpen(true);
                    }}
                  >
                    دعوة أدمن
                  </Button>
                }
              />
            ) : (
              <DataTable columns={invitationColumns} rows={invitationsPager.pageItems} />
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
          serverError={inviteMutation.error ? inviteMutation.error.message : null}
          onCancel={() => {
            inviteMutation.reset();
            setInviteOpen(false);
          }}
          onSubmit={(values) => inviteMutation.mutate(values)}
        />
      )}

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

      <ConfirmDialog
        open={statusTarget !== null}
        id="toggle-admin-status"
        tone={statusTarget?.status === 'suspended' ? 'primary' : 'danger'}
        title={statusTarget?.status === 'suspended' ? `إعادة تفعيل حساب ${statusTarget.name}؟` : `إيقاف حساب ${statusTarget?.name ?? ''}؟`}
        confirmLabel={statusTarget?.status === 'suspended' ? 'إعادة التفعيل' : 'إيقاف الحساب'}
        cancelLabel="إلغاء"
        loading={statusMutation.isPending}
        onCancel={() => setStatusTarget(null)}
        onConfirm={() => {
          if (!statusTarget) return;
          const nextStatus = statusTarget.status === 'suspended' ? 'active' : 'suspended';
          statusMutation.mutate({ admin: statusTarget, nextStatus });
        }}
      >
        {statusTarget?.status === 'suspended'
          ? 'سيتمكّن هذا الأدمن من تسجيل الدخول مجددًا بصلاحياته السابقة.'
          : 'لن يتمكّن هذا الأدمن من تسجيل الدخول إلى لوحة الإدارة حتى تعيد تفعيل حسابه.'}
      </ConfirmDialog>

      <ConfirmDialog
        open={cancelTarget !== null}
        id="cancel-admin-invitation"
        tone="danger"
        title={`إلغاء دعوة ${cancelTarget?.name ?? ''}؟`}
        confirmLabel="إلغاء الدعوة"
        cancelLabel="تراجع"
        loading={cancelMutation.isPending}
        onCancel={() => setCancelTarget(null)}
        onConfirm={() => {
          if (!cancelTarget) return;
          cancelMutation.mutate(cancelTarget);
        }}
      >
        سيُبطل رابط الدعوة المرسل إلى{' '}
        <bdi dir="ltr" className="font-medium text-text">
          {cancelTarget?.email}
        </bdi>{' '}
        ولن يتمكّن من استخدامه.
      </ConfirmDialog>

      {toast && (
        <div className="fixed bottom-6 inset-inline-end-6 z-[var(--z-toast)]">
          <Toast tone={toast.tone} message={toast.message} onClose={() => setToast(null)} />
        </div>
      )}
    </div>
  );
}
