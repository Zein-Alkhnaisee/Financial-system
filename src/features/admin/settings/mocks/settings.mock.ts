import type { CompanyCurrency, CompanySettingsData } from '../types/settings.types.ts';

export const INITIAL_COMPANY_CURRENCIES: readonly CompanyCurrency[] = [
  {
    id: 'cur-usd',
    code: 'USD',
    name: 'دولار أمريكي',
    unit: 'دولار',
    shareholdersWithBalance: 112,
    status: 'active',
    isDistributionCurrency: true,
  },
  {
    id: 'cur-eur',
    code: 'EUR',
    name: 'يورو',
    unit: 'يورو',
    shareholdersWithBalance: 5,
    status: 'active',
  },
  {
    id: 'cur-gold',
    code: 'GOLD',
    name: 'ذهب',
    unit: 'غرام',
    shareholdersWithBalance: 16,
    status: 'active',
  },
  {
    id: 'cur-syp',
    code: 'SYP',
    name: 'ليرة سورية',
    unit: 'ليرة سورية',
    shareholdersWithBalance: 0,
    status: 'active',
  },
  {
    id: 'cur-try',
    code: 'TRY',
    name: 'ليرة تركية',
    unit: 'ليرة تركية',
    shareholdersWithBalance: 0,
    status: 'suspended',
  },
];

export const INITIAL_COMPANY_SETTINGS: CompanySettingsData = {
  withdrawal: {
    capitalGraceDays: 30,
    minimumWithdrawalUsd: '100.00',
    capitalIncreasePaymentDays: 7,
    capitalIncreaseMinimums: {},
  },
  currencies: INITIAL_COMPANY_CURRENCIES.map((c) => ({ ...c })),
  adminsSummary: {
    activeAdmins: 4,
    pendingInvitations: 2,
  },
};
