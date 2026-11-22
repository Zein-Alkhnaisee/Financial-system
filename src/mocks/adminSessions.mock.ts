import { PERM } from '@/configs/permissions';
import type { AuthUser } from '@/store/authStore';

export interface MockAdminSession {
  token: string;
  user: AuthUser;
  permissions: string[];
}

const BASE = [PERM.shareholdersView, PERM.statementsView, PERM.auditView];

/**
 * جلسات المعاينة (VITE_USE_MOCKS=true):
 * - limited@reemlink.test ← أدمن صلاحيته عرض فقط
 * - أي شيء آخر            ← سوبر أدمن بكل الصلاحيات
 */
export function mockAdminSession(email: string): MockAdminSession {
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
    permissions: [...BASE, PERM.shareholdersCreate, PERM.invitesManage, PERM.profitsDistribute, PERM.securityView],
  };
}
