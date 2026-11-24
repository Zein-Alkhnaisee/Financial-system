import type { Currency } from '@/types/money';

export type CapitalAnalysisScenario = 'empty' | 'error';

export interface WithdrawalGraceInfo {
  /** المبلغ النصي بخانتين عشريتين (مثل "5000.00") */
  amount: string;
  /** تاريخ الاستحقاق بصيغة ISO (YYYY-MM-DD) */
  maturesAt: string;
}

export interface RawCapitalEntry {
  id: string;
  name: string;
  accountNumber: string;
  /** مبلغ رأس المال النصي بخانتين عشريتين (لا يُحوَّل إلى number) */
  capital: string;
  inWithdrawalGrace?: WithdrawalGraceInfo | null;
}

export interface CapitalShareholderRow {
  id: string;
  rank: number;
  name: string;
  accountNumber: string;
  capital: string;
  /** النسبة من المجموع كنص جاهز مثل "28.80%" */
  sharePercentText: string;
  /** عرض شريط التقدم بالنسبة لأكبر حصة (0..100) للعرض البصري فقط */
  relativeBarPercent: number;
  /** مؤشر اللون لأكبر 5 مساهمين (0..4) أو null للباقين */
  colorIndex: number | null;
  inWithdrawalGrace: WithdrawalGraceInfo | null;
}

export interface CapitalDonutSlice {
  key: string;
  label: string;
  isOthers: boolean;
  othersCount?: number;
  amount: string;
  sharePercentText: string;
  /** نسبة الشريحة بوحدة نقاط أساس (0..10000) لرسم القوس فقط */
  basisPoints: number;
  /** مؤشر اللون 0..4 للشرائح الخمس الأولى أو null لشريحة «الباقون» */
  colorIndex: number | null;
}

export interface CapitalAnalysisSummary {
  currency: Currency;
  totalCapital: string;
  shareholdersCount: number;
  largestSharePercentText: string;
  largestShareholderName: string;
  topConcentrationCount: number;
  topConcentrationPercentText: string;
  remainingShareholdersCount: number;
  hasOthersSlice: boolean;
  slices: CapitalDonutSlice[];
  rows: CapitalShareholderRow[];
}
