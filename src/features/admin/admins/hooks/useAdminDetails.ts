import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Permission } from '@/configs/permissions';
import { endAdminSession, getAdminDetails, resetAdminTwoFactor, toggleAdminStatus, updateAdminPermissions } from '../services/adminsApi.ts';
import { useAuthStore } from '@/store/authStore';
import type { AdminAccountEvent, AdminDetails, AdminMember } from '../types/admins.types.ts';
import type { ToastNotice } from './useAdminsInvitations.ts';

function nowStamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface UseAdminDetailsOptions {
  adminId: string;
  enabled: boolean;
  onNotify: (notice: ToastNotice) => void;
  onPermissionsUpdated: () => void;
  onStatusChanged: () => void;
  onTwoFactorReset: () => void;
}

/** بيانات صفحة تفاصيل الأدمن وإجراءاتها. أي تعديل يحدّث الصفحة وقائمة الأدمن معًا */
export function useAdminDetails({
  adminId,
  enabled,
  onNotify,
  onPermissionsUpdated,
  onStatusChanged,
  onTwoFactorReset,
}: UseAdminDetailsOptions) {
  const queryClient = useQueryClient();
  const actorName = useAuthStore((s) => s.user?.name) ?? '—';
  const queryKey = ['admin', 'admin-details', adminId] as const;

  const query = useQuery({ queryKey, queryFn: () => getAdminDetails(adminId), enabled });

  function applyAdmin(updated: AdminMember, patch: Partial<AdminDetails> = {}, event?: Omit<AdminAccountEvent, 'id' | 'at' | 'actorName'>) {
    const at = nowStamp();
    queryClient.setQueryData<AdminDetails | null>(queryKey, (prev) =>
      prev
        ? {
            ...prev,
            ...patch,
            admin: updated,
            accountEvents: event ? [{ id: `ev-${Date.now()}`, at, actorName, ...event }, ...prev.accountEvents] : prev.accountEvents,
          }
        : prev,
    );
    void queryClient.invalidateQueries({ queryKey: ['admin', 'admins-invitations'] });
  }

  const permissionsMutation = useMutation({
    mutationFn: (permissions: Permission[]) => updateAdminPermissions({ adminId, permissions }),
    onSuccess: (updated) => {
      applyAdmin(updated, { permissionsUpdatedAt: nowStamp(), permissionsUpdatedBy: actorName }, { type: 'permissions_changed', detail: null });
      onPermissionsUpdated();
      onNotify({ tone: 'success', message: `تم تحديث صلاحيات ${updated.name}.` });
    },
  });

  const statusMutation = useMutation({
    mutationFn: (nextStatus: 'active' | 'suspended') => toggleAdminStatus({ adminId, status: nextStatus }),
    onSuccess: (updated) => {
      const suspended = updated.status === 'suspended';
      applyAdmin(
        updated,
        suspended ? { openSessions: 0, sessions: [], suspension: { at: nowStamp(), by: actorName } } : { suspension: null },
        { type: suspended ? 'suspended' : 'reactivated', detail: null },
      );
      onStatusChanged();
      onNotify({
        tone: 'success',
        message: updated.status === 'suspended' ? `تم إيقاف حساب ${updated.name}.` : `تم إعادة تفعيل حساب ${updated.name}.`,
      });
    },
    onError: (err: Error) => {
      onStatusChanged();
      onNotify({ tone: 'danger', message: err.message || 'تعذّر تحديث حالة الحساب.' });
    },
  });

  const twoFactorMutation = useMutation({
    mutationFn: () => resetAdminTwoFactor(adminId),
    onSuccess: (updated) => {
      applyAdmin(updated, { openSessions: 0, sessions: [] }, { type: 'two_factor_reset', detail: null });
      onTwoFactorReset();
      onNotify({ tone: 'success', message: `تمت إعادة تعيين التحقق الثنائي لحساب ${updated.name}.` });
    },
    onError: (err: Error) => {
      onTwoFactorReset();
      onNotify({ tone: 'danger', message: err.message || 'تعذّر إعادة تعيين التحقق الثنائي.' });
    },
  });

  const endSessionMutation = useMutation({
    mutationFn: (sessionId: string) => endAdminSession(adminId, sessionId).then(() => sessionId),
    onSuccess: (sessionId) => {
      queryClient.setQueryData<AdminDetails | null>(queryKey, (prev) =>
        prev
          ? {
              ...prev,
              sessions: prev.sessions.filter((x) => x.id !== sessionId),
              openSessions: Math.max(0, prev.openSessions - 1),
            }
          : prev,
      );
      onNotify({ tone: 'success', message: 'تم إنهاء الجلسة، وسيُطلب من الأدمن الدخول مجددًا على ذلك الجهاز.' });
    },
    onError: (err: Error) => onNotify({ tone: 'danger', message: err.message || 'تعذّر إنهاء الجلسة.' }),
  });

  return { query, endSessionMutation, details: query.data ?? null, permissionsMutation, statusMutation, twoFactorMutation };
}
