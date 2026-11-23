import { PATHS } from './paths.ts';
import { PERM } from './permissions.ts';

// permission = الصلاحية المطلوبة لظهور العنصر. بدونها يظهر للجميع.
// الترتيب والأسماء كما في قائمة التصاميم المرجعية (الطلبات ليست فيها فلا تظهر)
export const ADMIN_NAV = [
  { key: 'home', label: 'الرئيسية', title: 'الرئيسية', path: PATHS.admin.home, greeting: true },
  { key: 'shareholders', label: 'المساهمون', title: 'المساهمون', path: PATHS.admin.shareholders, permission: PERM.shareholdersView },
  { key: 'statements', label: 'كشف حساب', title: 'كشف حساب', path: PATHS.admin.statements, permission: PERM.statementsView },
  { key: 'profits', label: 'توزيع الأرباح', title: 'توزيع الأرباح', path: PATHS.admin.profits, permission: PERM.profitsDistribute },
  { key: 'security', label: 'الأدمن والدعوات', title: 'الأدمن والدعوات', path: PATHS.admin.security, permission: PERM.securityView },
  { key: 'audit-logs', label: 'سجل التدقيق', title: 'سجل التدقيق', path: PATHS.admin.auditLogs, permission: PERM.auditView },
];

export const SHAREHOLDER_NAV = [
  { key: 'wallet', label: 'المحفظة', title: 'المحفظة', path: `${PATHS.shareholder.base}/wallet` },
  { key: 'requests', label: 'طلباتي', title: 'طلباتي', path: `${PATHS.shareholder.base}/requests` },
  { key: 'transactions', label: 'سجل الحركات', title: 'سجل الحركات', path: `${PATHS.shareholder.base}/transactions` },
  { key: 'notifications', label: 'الإشعارات', title: 'الإشعارات', path: `${PATHS.shareholder.base}/notifications` },
  { key: 'profile', label: 'الملف الشخصي', title: 'الملف الشخصي', path: `${PATHS.shareholder.base}/profile` },
];
