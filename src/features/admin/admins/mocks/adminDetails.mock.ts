import type { AdminDetails } from '../types/admins.types.ts';

/** بيانات إضافية لصفحة تفاصيل الأدمن، حسب المعرّف. الحساب نفسه يأتي من حالة المحاكاة */
export const MOCK_ADMIN_EXTRAS: Record<string, Omit<AdminDetails, 'admin'>> = {
  'adm-1': {
    phone: '+963 944 552 100',
    invitedBy: null,
    openSessions: 2,
    sessions: [
      { id: 'ses-101', device: 'REEMLINK Desktop · Windows 11', ip: '94.252.12.40', lastActiveAt: '2026-12-18 11:40', startedAt: '2026-12-18 09:41' },
      { id: 'ses-102', device: 'REEMLINK Desktop · macOS 14', ip: '94.252.12.77', lastActiveAt: '2026-12-17 18:05', startedAt: '2026-12-17 14:20' },
    ],
    suspension: null,
    permissionsUpdatedAt: null,
    permissionsUpdatedBy: null,
    stats: { shareholdersAdded: 41, depositsCount: 96, lastDepositAt: '2026-11-18', depositsTotal: '512300.00', depositsCurrency: 'USD' },
    operations: [
      { id: 'op-101', at: '2026-11-18 09:50', type: 'capital_deposit', shareholderName: 'سليم حداد', amount: '12000.00', currency: 'USD' },
      { id: 'op-102', at: '2026-11-15 11:02', type: 'shareholder_created', shareholderName: 'ريم الأحمد', amount: '20000.00', currency: 'USD' },
    ],
    accountEvents: [
      { id: 'ev-101', at: '2026-11-18 09:41', type: 'login', actorName: 'سامر خليل', detail: 'Windows · 94.252.x.x' },
      { id: 'ev-102', at: '2025-01-10 10:00', type: 'invite_accepted', actorName: 'سامر خليل', detail: 'إنشاء حساب الشركة' },
    ],
  },
  'adm-2': {
    phone: '+963 933 766 210',
    invitedBy: 'سامر خليل',
    openSessions: 1,
    sessions: [
      { id: 'ses-201', device: 'REEMLINK Desktop · Windows 11', ip: '185.12.30.9', lastActiveAt: '2026-12-18 11:40', startedAt: '2026-12-18 08:55' },
    ],
    suspension: null,
    permissionsUpdatedAt: '2026-08-14 11:20',
    permissionsUpdatedBy: 'سامر خليل',
    stats: { shareholdersAdded: 14, depositsCount: 37, lastDepositAt: '2026-11-17', depositsTotal: '182500.50', depositsCurrency: 'USD' },
    operations: [
      { id: 'op-201', at: '2026-11-17 16:12', type: 'capital_deposit', shareholderName: 'عمر الشامي', amount: '5000.00', currency: 'USD' },
      { id: 'op-202', at: '2026-11-17 16:06', type: 'capital_deposit', shareholderName: 'لينا يوسف', amount: '2500.50', currency: 'USD' },
      { id: 'op-203', at: '2026-11-12 10:30', type: 'shareholder_created', shareholderName: 'نور قاسم', amount: '10000.00', currency: 'USD' },
      { id: 'op-204', at: '2026-11-08 13:16', type: 'capital_deposit', shareholderName: 'سامر خليل', amount: '7500.00', currency: 'USD' },
      { id: 'op-205', at: '2026-10-28 09:02', type: 'shareholder_created', shareholderName: 'هبة النجار', amount: '15000.00', currency: 'USD' },
    ],
    accountEvents: [
      { id: 'ev-201', at: '2026-11-17 16:05', type: 'login', actorName: 'رنا الحسن', detail: 'Windows · 185.12.x.x' },
      { id: 'ev-202', at: '2026-08-14 11:20', type: 'permissions_changed', actorName: 'سامر خليل', detail: 'أُضيفت: تسجيل إيداع رأس مال' },
      { id: 'ev-203', at: '2026-07-02 08:45', type: 'password_changed', actorName: 'رنا الحسن', detail: 'عبر «نسيت كلمة المرور؟»' },
      { id: 'ev-204', at: '2026-06-01 18:40', type: 'invite_accepted', actorName: 'رنا الحسن', detail: null },
      { id: 'ev-205', at: '2026-05-31 09:12', type: 'invite_sent', actorName: 'سامر خليل', detail: 'عرض المساهمين، إضافة مساهم' },
    ],
  },
  'adm-3': {
    phone: null,
    invitedBy: 'سامر خليل',
    openSessions: 0,
    sessions: [],
    suspension: null,
    permissionsUpdatedAt: '2026-09-20 10:00',
    permissionsUpdatedBy: 'سامر خليل',
    stats: { shareholdersAdded: 0, depositsCount: 0, lastDepositAt: null, depositsTotal: '0.00', depositsCurrency: 'USD' },
    operations: [],
    accountEvents: [
      { id: 'ev-301', at: '2026-11-10 09:12', type: 'login', actorName: 'رامي عيسى', detail: 'macOS · 91.144.x.x' },
      { id: 'ev-302', at: '2025-09-14 12:00', type: 'invite_accepted', actorName: 'رامي عيسى', detail: null },
      { id: 'ev-303', at: '2025-09-13 15:30', type: 'invite_sent', actorName: 'سامر خليل', detail: 'عرض المساهمين، عرض سجل التدقيق' },
    ],
  },
  'adm-4': {
    phone: '+961 3 123 456',
    invitedBy: 'سامر خليل',
    openSessions: 0,
    sessions: [],
    suspension: { at: '2026-08-05 10:00', by: 'سامر خليل' },
    permissionsUpdatedAt: null,
    permissionsUpdatedBy: null,
    stats: { shareholdersAdded: 3, depositsCount: 5, lastDepositAt: '2026-07-30', depositsTotal: '21000.00', depositsCurrency: 'USD' },
    operations: [
      { id: 'op-401', at: '2026-07-30 12:10', type: 'capital_deposit', shareholderName: 'ماهر سعيد', amount: '4000.00', currency: 'USD' },
    ],
    accountEvents: [
      { id: 'ev-401', at: '2026-08-05 10:00', type: 'suspended', actorName: 'سامر خليل', detail: null },
      { id: 'ev-402', at: '2026-08-03 13:30', type: 'login', actorName: 'ديما سليمان', detail: 'Windows · 178.135.x.x' },
      { id: 'ev-403', at: '2025-03-21 09:00', type: 'invite_accepted', actorName: 'ديما سليمان', detail: null },
      { id: 'ev-404', at: '2025-03-20 17:10', type: 'invite_sent', actorName: 'سامر خليل', detail: 'عرض المساهمين' },
    ],
  },
};
