import { PERM, type Permission } from '@/configs/permissions';
import type { AdminInvitation, AdminMember } from '../types/admins.types.ts';

export interface AssignablePermissionOption {
  key: Permission;
  label: string;
  description: string;
}

/** الصلاحيات القابلة للتفويض لأدمن عادي (دون صلاحيات السوبر أدمن الحصرية) */
export const ASSIGNABLE_PERMISSIONS: readonly AssignablePermissionOption[] = [
  {
    key: PERM.shareholdersView,
    label: 'عرض المساهمين',
    description: 'استعراض قائمة المساهمين وملفاتهم.',
  },
  {
    key: PERM.shareholdersCreate,
    label: 'إضافة مساهم',
    description: 'إنشاء حسابات مساهمين جدد وتعديل بياناتهم.',
  },
  {
    key: PERM.capitalDeposit,
    label: 'تسجيل إيداع رأس مال',
    description: 'تسجيل إيداعات رأس المال في محافظ المساهمين.',
  },
  {
    key: PERM.statementsView,
    label: 'إصدار كشف حساب',
    description: 'عرض وإصدار كشوفات الحساب للمساهمين.',
  },
  {
    key: PERM.profitsDistribute,
    label: 'توزيع الأرباح',
    description: 'إنشاء ومراجعة دورات توزيع الأرباح.',
  },
  {
    key: PERM.auditView,
    label: 'عرض سجل التدقيق',
    description: 'الاطلاع على سجل العمليات والتعديلات.',
  },
];

export const PERMISSION_LABELS: Record<string, string> = Object.fromEntries(
  ASSIGNABLE_PERMISSIONS.map((p) => [p.key, p.label]),
);

export const INITIAL_MOCK_ADMINS: AdminMember[] = [
  {
    id: 'adm-1',
    name: 'سامر خليل',
    email: 'super-a@reemlink.test',
    isSuperAdmin: true,
    permissions: [],
    lastLoginAt: '2026-11-18 09:41',
    status: 'active',
  },
  {
    id: 'adm-2',
    name: 'رنا الحسن',
    email: 'rana@example.com',
    isSuperAdmin: false,
    permissions: [PERM.shareholdersView, PERM.shareholdersCreate, PERM.capitalDeposit],
    lastLoginAt: '2026-11-17 16:05',
    status: 'active',
  },
  {
    id: 'adm-3',
    name: 'رامي عيسى',
    email: 'rami@example.com',
    isSuperAdmin: false,
    permissions: [PERM.shareholdersView, PERM.auditView],
    lastLoginAt: '2026-11-10 09:12',
    status: 'active',
  },
  {
    id: 'adm-4',
    name: 'ديما سليمان',
    email: 'dima@example.com',
    isSuperAdmin: false,
    permissions: [PERM.shareholdersView],
    lastLoginAt: '2026-08-03 13:30',
    status: 'suspended',
  },
];

export const INITIAL_MOCK_INVITATIONS: AdminInvitation[] = [
  {
    id: 'inv-1',
    name: 'عمر حداد',
    email: 'omar@example.com',
    permissions: [PERM.shareholdersView, PERM.statementsView],
    sentAt: '2026-11-22 14:20',
    status: 'pending',
    expiresInHours: 6,
  },
];
