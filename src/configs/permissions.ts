/**
 * مفاتيح الصلاحيات في مكان واحد. الشاشات والقوائم تسأل عنها من هنا ولا تكتب نصوصًا متفرقة.
 * القيم مطابقة لكتالوج الخادم (GET /admin/permissions)، ما عدا:
 * - securityView: داخل الواجهة فقط، علامة سوبر أدمن الشركة.
 * - platformCompaniesView / invitesManage: لمدير المنصة المعزول (الخادم يعيد له is_platform_admin بدل صلاحيات)،
 *   والأدمن والدعوات تُدار من لوحته فقط.
 */
export const PERM = {
  shareholdersView: 'shareholders.view',
  shareholdersCreate: 'shareholders.create',
  shareholdersEdit: 'shareholders.update',
  shareholdersSuspend: 'shareholders.suspend',
  shareholderInvitesView: 'shareholders.invitations.view',
  shareholderInvitesManage: 'shareholders.invitations.manage',
  capitalDeposit: 'deposits.create',
  /** كشف الحساب والتقارير المالية */
  reportsView: 'reports.view',
  distributionsView: 'distributions.view',
  profitsDistribute: 'distributions.create',
  requestsView: 'requests.view',
  exchangeRatesView: 'exchange_rates.view',
  exchangeRatesManage: 'exchange_rates.manage',
  requestsProcess: 'requests.process',
  invitesManage: 'invites.manage',
  securityView: 'security.view',
  auditView: 'audit.view',
  platformCompaniesView: 'platform.companies.view',
} as const;

export type Permission = (typeof PERM)[keyof typeof PERM];

export const PLATFORM_ADMIN_PERMISSIONS: Permission[] = [PERM.platformCompaniesView, PERM.invitesManage];

/** كل صلاحيات أدمن الشركة (بدون صلاحيات مدير المنصة) */
export const COMPANY_ADMIN_PERMISSIONS: Permission[] = Object.values(PERM).filter(
  (p) => !PLATFORM_ADMIN_PERMISSIONS.includes(p),
);

export function can(permissions: readonly string[], permission?: string): boolean {
  return !permission || permissions.includes(permission);
}
