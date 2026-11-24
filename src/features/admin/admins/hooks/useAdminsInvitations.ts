import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import i18n from 'i18next';
import type { Permission } from '@/configs/permissions';
import {
  cancelInvitation,
  getAdminsAndInvitations,
  inviteAdmin,
  resendInvitation,
  resetAdminTwoFactor,
  toggleAdminStatus,
  updateAdminPermissions,
} from '../services/adminsApi.ts';
import type {
  AdminInvitation,
  AdminMember,
  AdminsInvitationsData,
  AdminsScenario,
  InviteAdminInput,
  InviteAdminResult,
} from '../types/admins.types.ts';

export interface ToastNotice {
  tone: 'success' | 'danger' | 'info' | 'warning';
  message: string;
}

interface UseAdminsInvitationsOptions {
  enabled: boolean;
  scenario?: AdminsScenario;
  onNotify: (notice: ToastNotice) => void;
  onInvited: (result: InviteAdminResult) => void;
  onPermissionsUpdated: () => void;
  onStatusChanged: () => void;
  onInvitationCanceled: () => void;
  onTwoFactorReset: () => void;
}

export function useAdminsInvitations({
  enabled,
  scenario,
  onNotify,
  onInvited,
  onPermissionsUpdated,
  onStatusChanged,
  onInvitationCanceled,
  onTwoFactorReset,
}: UseAdminsInvitationsOptions) {
  const queryClient = useQueryClient();
  const queryKey = useMemo(() => ['admin', 'admins-invitations', scenario ?? 'default'] as const, [scenario]);

  const query = useQuery({
    queryKey,
    queryFn: () => getAdminsAndInvitations(scenario),
    enabled,
  });

  const inviteMutation = useMutation({
    mutationFn: (input: InviteAdminInput) => inviteAdmin(input),
    onSuccess: (result) => {
      queryClient.setQueryData<AdminsInvitationsData>(queryKey, (prev) =>
        prev ? { ...prev, invitations: [result.invitation, ...prev.invitations] } : prev,
      );
      onInvited(result);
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
      onPermissionsUpdated();
      onNotify({ tone: 'success', message: `تم تحديث صلاحيات ${updated.name}.` });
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
      onStatusChanged();
      onNotify({
        tone: 'success',
        message: updated.status === 'suspended' ? `تم إيقاف حساب ${updated.name}.` : `تم إعادة تفعيل حساب ${updated.name}.`,
      });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'admins-invitations'] });
    },
    onError: (err: Error) => {
      onStatusChanged();
      onNotify({ tone: 'danger', message: err.message || 'تعذّر تحديث حالة الحساب.' });
    },
  });

  const resendMutation = useMutation({
    mutationFn: (inv: AdminInvitation) => resendInvitation(inv.id),
    onSuccess: (result) => {
      queryClient.setQueryData<AdminsInvitationsData>(queryKey, (prev) =>
        prev
          ? { ...prev, invitations: prev.invitations.map((i) => (i.id === result.invitation.id ? result.invitation : i)) }
          : prev,
      );
      onInvitationResent(result);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'admins-invitations'] });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (inv: AdminInvitation) => cancelInvitation(inv.id),
    onSuccess: (updated) => {
      queryClient.setQueryData<AdminsInvitationsData>(queryKey, (prev) =>
        prev ? { ...prev, invitations: prev.invitations.map((i) => (i.id === updated.id ? updated : i)) } : prev,
      );
      onInvitationCanceled();
      onNotify({ tone: 'info', message: `تم إلغاء دعوة ${updated.name}.` });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'admins-invitations'] });
    },
    onError: (err: Error) => {
      onInvitationCanceled();
      onNotify({ tone: 'danger', message: err.message || 'تعذّر إلغاء الدعوة.' });
    },
  });

  const resetTwoFactorMutation = useMutation({
    mutationFn: (admin: AdminMember) => resetAdminTwoFactor(admin.id),
    onSuccess: (updated) => {
      onTwoFactorReset();
      onNotify({ tone: 'success', message: i18n.t('twoFactor.reset.toast', { name: updated.name }) });
    },
    onError: (err: Error) => {
      onTwoFactorReset();
      onNotify({ tone: 'danger', message: err.message || i18n.t('twoFactor.reset.error') });
    },
  });

<<<<<<< Updated upstream
  const twoFactorMutation = useMutation({
    mutationFn: (admin: AdminMember) => resetAdminTwoFactor(admin.id),
    onSuccess: (updated) => {
      queryClient.setQueryData<AdminsInvitationsData>(queryKey, (prev) =>
        prev ? { ...prev, admins: prev.admins.map((a) => (a.id === updated.id ? updated : a)) } : prev,
      );
      onTwoFactorReset();
      onNotify({ tone: 'success', message: `تمت إعادة تعيين التحقق الثنائي لحساب ${updated.name}.` });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'admins-invitations'] });
    },
    onError: (err: Error) => {
      onTwoFactorReset();
      onNotify({ tone: 'danger', message: err.message || 'تعذّر إعادة تعيين التحقق الثنائي.' });
=======
  const resetTwoFactorMutation = useMutation({
    mutationFn: (admin: AdminMember) => resetAdminTwoFactor(admin.id),
    onSuccess: (updated) => {
      onTwoFactorReset();
      onNotify({ tone: 'success', message: i18n.t('twoFactor.reset.toast', { name: updated.name }) });
    },
    onError: (err: Error) => {
      onTwoFactorReset();
      onNotify({ tone: 'danger', message: err.message || i18n.t('twoFactor.reset.error') });
>>>>>>> Stashed changes
    },
  });

  return {
    query,
    admins: query.data?.admins ?? [],
    invitations: query.data?.invitations ?? [],
    inviteMutation,
    permissionsMutation,
    statusMutation,
    resendMutation,
    cancelMutation,
    resetTwoFactorMutation,
  };
}
