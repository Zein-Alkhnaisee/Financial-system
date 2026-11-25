export type TransactionPeriod = 'this_month' | 'last_3_months' | 'this_year' | 'all' | 'custom';

export type ShareholderTxType =
  | 'profit_distributed'
  | 'capital_deposit'
  | 'profit_withdrawal'
  | 'capital_withdrawal'
  | 'profit_reinvest';

export type ShareholderTxBucket = 'profit' | 'capital';

export interface ShareholderTransaction {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  type: ShareholderTxType;
  bucket: ShareholderTxBucket;
  title: string;
  narration: string;
  documentNo: string;
  /** "credit" = دخل (+), "debit" = خرج (−) */
  direction: 'credit' | 'debit';
  /** مبلغ نصي موجب بخانتين عشريتين (مثل "479.54") */
  amount: string;
  currency: string;
}

export interface TransactionsPeriodSummary {
  currency: string;
  totalIn: string;
  totalOut: string;
  currentBalance: string;
  items: ShareholderTransaction[];
}
