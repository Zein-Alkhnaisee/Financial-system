import { PERM, type Permission } from '@/configs/permissions';
import type { AdminInvitation, AdminMember } from '../types/admins.types.ts';

export type PermissionGroupKey = 'shareholders' | 'finance';

export interface AssignablePermissionOption {
  key: Permission;
  group: PermissionGroupKey;
  label: string;
  description: string;
}

/**
 * الصلاحيات القابلة للتفويض لأدمن عادي، مطابقة لكتالوج الخادم (GET /admin/permissions) بمفاتيحه وتبعياته.
 * مرتّبة حسب المجموعة.
 */
export const ASSIGNABLE_PERMISSIONS: readonly AssignablePermissionOption[] = [
  { key: PERM.shareholdersView, group: 'shareholders', label: 'عرض المساهمين', description: 'استعراض قائمة المساهمين وملفاتهم.' },
  { key: PERM.shareholdersCreate, group: 'shareholders', label: 'إضافة مساهم', description: 'إنشاء حسابات مساهمين جدد.' },
  { key: PERM.shareholdersEdit, group: 'shareholders', label: 'تعديل بيانات مساهم', description: 'تعديل البيانات الشخصية وبيانات التواصل للمساهم.' },
  { key: PERM.shareholdersSuspend, group: 'shareholders', label: 'إيقاف وتفعيل مساهم', description: 'إيقاف حساب مساهم أو إعادة تفعيله.' },
  { key: PERM.shareholderInvitesView, group: 'shareholders', label: 'عرض دعوات المساهمين', description: 'الاطلاع على دعوات تفعيل حسابات المساهمين.' },
  { key: PERM.shareholderInvitesManage, group: 'shareholders', label: 'إدارة دعوات المساهمين', description: 'إرسال دعوة تفعيل لمساهم أو إعادة إصدارها أو إلغاؤها.' },
  { key: PERM.capitalDeposit, group: 'finance', label: 'تسجيل إيداع رأس مال', description: 'تسجيل إيداعات رأس المال في محافظ المساهمين.' },
  { key: PERM.distributionsView, group: 'finance', label: 'عرض التوزيعات', description: 'الاطلاع على دورات توزيع الأرباح وسجلها.' },
  { key: PERM.profitsDistribute, group: 'finance', label: 'توزيع الأرباح', description: 'إنشاء واعتماد دورات توزيع الأرباح.' },
  { key: PERM.requestsView, group: 'finance', label: 'عرض الطلبات', description: 'الاطلاع على طلبات المساهمين.' },
  { key: PERM.requestsProcess, group: 'finance', label: 'معالجة الطلبات', description: 'الموافقة على الطلبات أو رفضها وتأكيد التسليم.' },
  { key: PERM.reportsView, group: 'finance', label: 'التقارير وكشف الحساب', description: 'عرض التقارير والمؤشرات وإصدار كشوفات الحساب.' },
  { key: PERM.exchangeRatesView, group: 'finance', label: 'عرض أسعار التحويل', description: 'الاطلاع على أسعار تحويل العملات إلى الدولار.' },
  { key: PERM.exchangeRatesManage, group: 'finance', label: 'إدارة أسعار التحويل', description: 'تحديث أسعار تحويل العملات.' },
  { key: PERM.auditView, group: 'finance', label: 'عرض سجل التدقيق', description: 'الاطلاع على سجل العمليات والتعديلات.' },
];

/**
 * صلاحيات تتطلب غيرها (كما في `requires` من الخادم). المفتاح هو الصلاحية المطلوبة،
 * والقيمة الصلاحيات التي تعتمد عليها: منح أي منها يمنح المطلوبة معها.
 */
export const PERMISSION_DEPENDENCIES: Partial<Record<Permission, readonly Permission[]>> = {
  [PERM.shareholdersView]: [
    PERM.shareholdersCreate,
    PERM.shareholdersEdit,
    PERM.shareholdersSuspend,
    PERM.shareholderInvitesView,
    PERM.capitalDeposit,
    PERM.requestsView,
    PERM.profitsDistribute,
  ],
  [PERM.shareholderInvitesView]: [PERM.shareholderInvitesManage],
  [PERM.distributionsView]: [PERM.profitsDistribute],
  [PERM.requestsView]: [PERM.requestsProcess],
  [PERM.exchangeRatesView]: [PERM.exchangeRatesManage],
};

export const PERMISSION_GROUPS: readonly PermissionGroupKey[] = ['shareholders', 'finance'];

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
    twoFactorEnabled: false,
    joinedAt: '2025-01-10',
  },
  {
    id: 'adm-2',
    name: 'رنا الحسن',
    email: 'rana@example.com',
    isSuperAdmin: false,
    permissions: [PERM.shareholdersView, PERM.shareholdersCreate, PERM.capitalDeposit],
    lastLoginAt: '2026-11-17 16:05',
    status: 'active',
    twoFactorEnabled: true,
    joinedAt: '2025-06-02',
  },
  {
    id: 'adm-3',
    name: 'رامي عيسى',
    email: 'rami@example.com',
    isSuperAdmin: false,
    permissions: [PERM.shareholdersView, PERM.auditView],
    lastLoginAt: '2026-11-10 09:12',
    status: 'active',
    twoFactorEnabled: false,
    joinedAt: '2025-09-14',
  },
  {
    id: 'adm-4',
    name: 'ديما سليمان',
    email: 'dima@example.com',
    isSuperAdmin: false,
    permissions: [PERM.shareholdersView],
    lastLoginAt: '2026-08-03 13:30',
    status: 'suspended',
    twoFactorEnabled: true,
    joinedAt: '2025-03-21',
  },
];

export const INITIAL_MOCK_INVITATIONS: AdminInvitation[] = [
  {
    id: 'inv-1',
    name: 'عمر حداد',
    email: 'omar@example.com',
    phone: '+963 944 662 100',
    permissions: [PERM.shareholdersView, PERM.shareholdersCreate],
    sentAt: '2026-11-17 14:20',
    expiresAt: '2026-11-19 14:20',
    status: 'pending',
  },
  {
    id: 'inv-2',
    name: 'هادي سالم',
    email: 'hadi@example.com',
    permissions: [PERM.shareholdersView],
    sentAt: '2026-11-01 09:00',
    expiresAt: '2026-11-03 09:00',
    status: 'expired',
  },
  {
    id: 'inv-3',
    name: 'لمى خوري',
    email: 'lama@example.com',
    permissions: [PERM.shareholdersView, PERM.auditView],
    sentAt: '2026-10-20 11:45',
    expiresAt: '2026-10-22 11:45',
    status: 'canceled',
  },
];
