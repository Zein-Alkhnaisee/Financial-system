import { COMPANY_ADMIN_PERMISSIONS, PERM } from '@/configs/permissions';
import type { AuthUser } from '@/store/authStore';

export interface MockAdminSession {
  token: string;
  user: AuthUser;
  permissions: string[];
}

const BASE = [PERM.shareholdersView, PERM.statementsView, PERM.auditView];

/**
 * جلسات المعاينة (VITE_USE_MOCKS=true):
 * - platform@reemlink.test ← مدير المنصة (يرى قائمة الشركات فقط)
 * - limited@reemlink.test  ← أدمن صلاحيته عرض فقط
 * - أي شيء آخر             ← سوبر أدمن شركة بكل صلاحيات الشركة
 */
export function mockAdminSession(email: string): MockAdminSession {
  if (email.startsWith('platform')) {
    return {
      token: 'mock-platform-token',
      user: { name: 'وسيم حداد', email, roleLabel: 'مدير المنصة' },
      permissions: [PERM.platformCompaniesView],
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
    user: { name: 'سامر خليل', email, roleLabel: 'سوبر أدمن' },
    permissions: [...COMPANY_ADMIN_PERMISSIONS],
  };
}
