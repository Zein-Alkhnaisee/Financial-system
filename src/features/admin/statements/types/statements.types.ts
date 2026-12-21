import type { Currency } from '@/types/money';

export interface StatementShareholder {
  id: string;
  name: string;
  accountNumber: string;
  phone: string;
  /** المحافظ المتاحة للمساهم. لكل عملة كشف مستقل */
  currencies: Currency[];
  /** تاريخ الانضمام (YYYY-MM-DD) */
  joinedAt: string;
}

export type PeriodPreset = 'last30' | 'last8Months' | 'thisYear' | 'sinceJoin';

export interface DateRange {
  from: string;
  to: string;
}

export interface StatementQuery extends DateRange {
  shareholderId: string;
  currency: Currency;
}

/** ملخص كشف حساب لعملة واحدة. كل المبالغ نصوص بخانتين، ولا تُجمع عبر عملات مختلفة */
export interface AccountStatementSummary extends DateRange {
  shareholder: StatementShareholder;
  currency: Currency;
  openingBalance: string;
  /** دائن (دخول) */
  totalCredit: string;
  /** مدين (خروج) */
  totalDebit: string;
  closingBalance: string;
  movementsCount: number;
  /** حركات الفترة، الأحدث أولًا، مع الرصيد التراكمي */
  rows: StatementRow[];
}

export type StatementRowKind = 'capital' | 'profit' | 'withdrawal';

export interface StatementRow {
  id: string;
  date: string;
  reference: string;
  description: string;
  kind: StatementRowKind;
  credit: string | null;
  debit: string | null;
  balance: string;
}

/** معاينة حالات الشاشة في وضع المحاكاة */
export type StatementsScenario = 'error';

export interface StatementPdfFile {
  filename: string;
  blob: Blob;
}
