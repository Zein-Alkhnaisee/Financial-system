export type SettingsTabKey = 'company' | 'two-factor' | 'account' | 'appearance';

export type SettingsScenario = 'error';

export interface WithdrawalSettings {
  capitalGraceDays: number;
  /** مبلغ نصي بخانتين عشريتين (مثل "100.00") */
  minimumWithdrawalUsd: string;
}

export type CurrencyStatus = 'active' | 'suspended';

export interface CompanyCurrency {
  id: string;
  code: string;
  name: string;
  unit: string;
  shareholdersWithBalance: number;
  status: CurrencyStatus;
  isDistributionCurrency?: boolean;
}

export interface CompanyAdminsSummary {
  activeAdmins: number;
  pendingInvitations: number;
}

export interface CompanySettingsData {
  withdrawal: WithdrawalSettings;
  currencies: CompanyCurrency[];
  adminsSummary: CompanyAdminsSummary;
}

export interface AddCurrencyInput {
  code: string;
  name: string;
  unit: string;
}
