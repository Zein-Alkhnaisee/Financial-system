import { PATHS } from './paths.ts';

// permission = الصلاحية المطلوبة لظهور العنصر (انظر F6 بالتحليل)
export const ADMIN_NAV = [
  { key: 'shareholders', label: 'المساهمون', title: 'المساهمون', path: `${PATHS.admin.base}/shareholders`, permission: 'shareholders.view' },
  { key: 'requests', label: 'الطلبات', title: 'الطلبات', path: `${PATHS.admin.base}/requests`, permission: 'requests.view' },
  { key: 'audit-logs', label: 'سجل التدقيق', title: 'سجل التدقيق', path: `${PATHS.admin.base}/audit-logs`, permission: 'audit.view' },
];

export const SHAREHOLDER_NAV = [
  { key: 'wallet', label: 'المحفظة', title: 'المحفظة', path: `${PATHS.shareholder.base}/wallet` },
  { key: 'requests', label: 'طلباتي', title: 'طلباتي', path: `${PATHS.shareholder.base}/requests` },
  { key: 'transactions', label: 'سجل الحركات', title: 'سجل الحركات', path: `${PATHS.shareholder.base}/transactions` },
  { key: 'notifications', label: 'الإشعارات', title: 'الإشعارات', path: `${PATHS.shareholder.base}/notifications` },
  { key: 'profile', label: 'الملف الشخصي', title: 'الملف الشخصي', path: `${PATHS.shareholder.base}/profile` },
];
