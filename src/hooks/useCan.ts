import { can } from '@/configs/permissions';
import { useAuthStore } from '@/store/authStore';

/** هل يملك الأدمن الحالي هذه الصلاحية؟ */
export function useCan() {
  const permissions = useAuthStore((s) => s.permissions);
  return (permission?: string) => can(permissions, permission);
}
