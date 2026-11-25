export type PayoutMethod = 'cash_office' | 'bank_transfer' | 'company_transfer';

export type ShareholderRequestKind = 'profit_withdrawal' | 'reinvest' | 'capital_withdrawal';

export type ShareholderRequestStatus =
  | 'pending'
  | 'approved'
  | 'ready'
  | 'completed'
  | 'rejected'
  | 'cancelled';

export interface ShareholderRequestItem {
  id: string;
  reference: string;
  kind: ShareholderRequestKind;
  amount: string;
  currency: string;
  status: ShareholderRequestStatus;
  /** YYYY-MM-DD */
  createdDate: string;
  /** نص زمني مختصر مثل "23/11 09:10" */
  createdTimeLabel: string;
  approvedTimeLabel?: string;
  /** تاريخ استحقاق سحب رأس المال YYYY-MM-DD */
  dueDate?: string;
  dueShortLabel?: string;
  daysRemaining?: number;
  payoutMethod?: PayoutMethod;
  rejectedReason?: string;
}

export interface CreateProfitWithdrawalInput {
  amount: string;
  currency: string;
  payoutMethod: PayoutMethod;
  note?: string;
  otpCode: string;
  idempotencyKey: string;
}

export interface CreateReinvestInput {
  amount: string;
  currency: string;
  otpCode: string;
  idempotencyKey: string;
}

export interface CreateCapitalWithdrawalInput {
  amount: string;
  currency: string;
  otpCode: string;
  idempotencyKey: string;
}

export interface SubmittedRequestReceipt {
  id: string;
  reference: string;
  kind: ShareholderRequestKind;
  amount: string;
  currency: string;
  createdAt: string;
  payoutMethod?: PayoutMethod;
  status: 'pending';
}
