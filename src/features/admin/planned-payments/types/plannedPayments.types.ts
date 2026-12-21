export type PlannedPaymentStatus = 'awaiting_second_approval' | 'unmatched' | 'approved' | 'matched';

export interface PlannedPayment {
  id: string;
  /** مثل PAY-9010 */
  reference: string;
  shareholderName: string;
  /** المبلغ نصي دائمًا */
  amount: string;
  currency: 'USD';
  status: PlannedPaymentStatus;
  /** من أنشأ الدفعة. الموافقة الثانية يجب أن تكون من أدمن آخر */
  createdBy: string;
}

export interface PlannedPaymentsSettings {
  providerLabel: string;
  /** الحد اليومي بالدولار (نصي) */
  dailyLimit: string;
}
