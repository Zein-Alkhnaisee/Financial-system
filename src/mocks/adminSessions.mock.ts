import { COMPANY_ADMIN_PERMISSIONS, PERM, PLATFORM_ADMIN_PERMISSIONS } from '@/configs/permissions';
import type { AuthUser } from '@/store/authStore';

export interface MockAdminSession {
  token: string;
  user: AuthUser;
  permissions: string[];
}

const BASE = [PERM.shareholdersView, PERM.reportsView, PERM.auditView];

/**
 * جلسات المعاينة (VITE_USE_MOCKS=true):
 * - platform@ أو super-a@reemlink.test ← مدير المنصة («سوبر أدمن» في تسمية الخادم) (الشركات، والأدمن والدعوات)
 * - limited@reemlink.test  ← أدمن صلاحيته عرض فقط
 * - أي شيء آخر             ← أدمن شركة بكل صلاحيات الشركة (مثل admin-a@)
 */
export function mockAdminSession(email: string): MockAdminSession {
  if (email.startsWith('platform') || email.startsWith('super')) {
    return {
      token: 'mock-platform-token',
      user: { name: 'وسيم حداد', email, roleLabel: 'مدير المنصة' },
      permissions: [...PLATFORM_ADMIN_PERMISSIONS],
    };
  }
  if (email.startsWith('limited')) {
    return {
      token: 'mock-admin-token',
      user: { name: 'رامي عيسى', email, roleLabel: 'أدمن' },
      permissions: [...BASE],
    };
  }
  return {
    token: 'mock-admin-token',
    user: { name: 'سامر خليل', email, roleLabel: 'أدمن' },
    permissions: [...COMPANY_ADMIN_PERMISSIONS],
  };
}
