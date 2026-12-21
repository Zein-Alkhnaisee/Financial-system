import type { PlannedPayment, PlannedPaymentsSettings } from '../types/plannedPayments.types.ts';

// بيانات محاكاة مؤقتة: التصميم مبدئي بانتظار اعتماد مورد الدفع (07.02)
export const INITIAL_PLANNED_PAYMENTS: readonly PlannedPayment[] = [
  { id: 'pp-9010', reference: 'PAY-9010', shareholderName: 'عمر الشامي', amount: '12000.00', currency: 'USD', status: 'awaiting_second_approval', createdBy: 'رامي عيسى' },
  { id: 'pp-9004', reference: 'PAY-9004', shareholderName: 'لينا يوسف', amount: '4500.00', currency: 'USD', status: 'unmatched', createdBy: 'رامي عيسى' },
];

export const INITIAL_SETTINGS: PlannedPaymentsSettings = {
  providerLabel: 'بوابة الدفع المؤسسية (قيد التحديد)',
  dailyLimit: '25000.00',
};
