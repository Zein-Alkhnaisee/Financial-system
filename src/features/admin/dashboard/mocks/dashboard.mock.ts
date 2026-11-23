import type { DashboardData } from '../types/dashboard.types.ts';

export const MOCK_DASHBOARD: DashboardData = {
  activeShareholders: 120,
  suspendedShareholders: 8,
  newShareholdersThisMonth: 3,
  totalCapital: [
    { currency: 'USD', amount: '1780500.00' },
    { currency: 'EUR', amount: '60000.00' },
    { currency: 'GOLD', amount: '1250.00' },
  ],
  availableProfit: [
    { currency: 'USD', amount: '93100.07' },
    { currency: 'EUR', amount: '3212.33' },
    { currency: 'GOLD', amount: '31.40' },
  ],
  depositsThisMonth: { count: 14, lastDate: '2026-11-21' },
  recentDeposits: [
    { id: 'd1', shareholderName: 'عمر الشامي', money: { currency: 'USD', amount: '5000.00' }, date: '2026-11-21', recordedBy: 'رنا الحسن' },
    { id: 'd2', shareholderName: 'لينا يوسف', money: { currency: 'EUR', amount: '2500.50' }, date: '2026-11-20', recordedBy: 'رنا الحسن' },
    { id: 'd3', shareholderName: 'نور قاسم', money: { currency: 'GOLD', amount: '20.00' }, date: '2026-11-19', recordedBy: 'سامر خليل' },
    { id: 'd4', shareholderName: 'رنا الحسن', money: { currency: 'USD', amount: '4000.00' }, date: '2026-11-17', recordedBy: 'رامي عيسى' },
    { id: 'd5', shareholderName: 'هبة النجار', money: { currency: 'USD', amount: '1500.00' }, date: '2026-11-12', recordedBy: 'سامر خليل' },
  ],
  recentOperations: [
    { id: 'o1', action: 'إيداع رأس مال', target: 'عمر الشامي', actor: 'رنا الحسن', at: '2026-11-21 16:12' },
    { id: 'o2', action: 'تغيير صلاحيات', target: 'رامي عيسى', actor: 'سامر خليل', at: '2026-11-21 11:03' },
    { id: 'o3', action: 'إضافة مساهم', target: 'نور قاسم', actor: 'رنا الحسن', at: '2026-11-20 09:40' },
    { id: 'o4', action: 'تعديل رقم هاتف', target: 'لينا يوسف', actor: 'رامي عيسى', at: '2026-11-19 14:22' },
    { id: 'o5', action: 'إصدار كشف حساب', target: 'رنا الحسن', actor: 'سامر خليل', at: '2026-11-18 10:42' },
  ],
  pendingInvites: [
    { id: 'i1', name: 'عمر حداد', email: 'omar@example.com', status: 'pending', expiresInHours: 6 },
    { id: 'i2', name: 'هادي سالم', email: 'hadi@example.com', status: 'expired' },
  ],
};

/** شركة جديدة بلا مساهمين (حالة «شركة جديدة بلا مساهمين» في التصاميم) */
export const MOCK_DASHBOARD_EMPTY: DashboardData = {
  activeShareholders: 0,
  suspendedShareholders: 0,
  newShareholdersThisMonth: 0,
  totalCapital: [],
  availableProfit: [],
  depositsThisMonth: { count: 0, lastDate: null },
  recentDeposits: [],
  recentOperations: [],
  pendingInvites: [],
};
