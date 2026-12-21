export type CapitalCalcMethod = 'snapshot' | 'daily_average';

export type ProfitScope = 'all_active' | 'selected';

export type SupportedCurrency = 'USD' | 'EUR' | 'GOLD';

export interface ExchangeRates {
  EUR: string;
  GOLD: string;
}

export interface ShareholderCurrencyBalance {
  currency: SupportedCurrency;
  amount: string;
}

export interface ActiveShareholderCapital {
  id: string;
  name: string;
  accountNumber: string;
  balances: ShareholderCurrencyBalance[];
}

export interface ProfitDistributionDraft {
  externalProfit: string;
  distributionPercent: string;
  distributionDate: string;
  capitalMethod: CapitalCalcMethod;
  exchangeRates: ExchangeRates;
  note: string;
  scope: ProfitScope;
  selectedShareholderIds: string[];
  selectionReason: string;
  customNotes: Record<string, string>;
}

export interface PreviousDistributionMeta {
  code: string;
  date: string;
  periodDays: number;
  activeShareholdersCount: number;
}

export interface ShareholderPreviewRow {
  shareholder: ActiveShareholderCapital;
  capitalUsd: string;
  hasNonUsdBalance: boolean;
  ratioPercentText: string;
  shareAmount: string;
  extraCent: boolean;
  included: boolean;
  customNote: string | null;
}

export interface DistributionPreviewSummary {
  externalAmount: string;
  percentDisplay: string;
  distributableAmount: string;
  companyBaseRemainder: string;
  allocatedToSelected: string;
  unselectedSharesAmount: string;
  totalCompanyRemainder: string;
  totalActiveCapitalUsd: string;
  remainderPoolDistributed: string;
  selectedCount: number;
  unselectedCount: number;
  activeCount: number;
  rows: ShareholderPreviewRow[];
}

export interface DistributionRecord {
  code: string;
  date: string;
  method: CapitalCalcMethod;
  distributed: string;
  externalProfit: string;
  retained: string;
  retainedPercent: string;
  shareholdersCount: number;
  approvedBy: string;
  periodFrom: string;
  periodTo: string;
}
