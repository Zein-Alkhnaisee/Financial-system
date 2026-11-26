/**
 * مفاتيح الصلاحيات في مكان واحد. الشاشات والقوائم تسأل عنها من هنا ولا تكتب نصوصًا متفرقة.
 * (أسماء مؤقتة حتى يثبّتها الـ Backend.)
 */
export const PERM = {
  shareholdersView: 'shareholders.view',
  shareholdersCreate: 'shareholders.create',
  shareholdersEdit: 'shareholders.edit',
  shareholdersSuspend: 'shareholders.suspend',
  capitalDeposit: 'capital.deposit',
  statementsView: 'statements.view',
  profitsDistribute: 'profits.distribute',
  requestsProcess: 'requests.process',
  invitesManage: 'invites.manage',
  securityView: 'security.view',
  auditView: 'audit.view',
  platformCompaniesView: 'platform.companies.view',
} as const;

export type Permission = (typeof PERM)[keyof typeof PERM];

/** كل صلاحيات أدمن الشركة (بدون صلاحية مدير المنصة المعزولة) */
export const COMPANY_ADMIN_PERMISSIONS: Permission[] = Object.values(PERM).filter(
  (p) => p !== PERM.platformCompaniesView,
);

export function can(permissions: readonly string[], permission?: string): boolean {
  return !permission || permissions.includes(permission);
}
