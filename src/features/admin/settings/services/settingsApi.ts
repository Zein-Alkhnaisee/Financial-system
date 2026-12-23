import { env } from '@/configs/env';
import { createCurrency, fetchCompanySettings, setCurrencyActive } from './settingsHttp.ts';
import { INITIAL_COMPANY_SETTINGS } from '../mocks/settings.mock.ts';
import type {
  AddCurrencyInput,
  CompanyCurrency,
  CompanySettingsData,
  CurrencyStatus,
  SettingsScenario,
  WithdrawalSettings,
} from '../types/settings.types.ts';

export class SettingsApiError extends Error {
  constructor(
    message: string,
    readonly code: 'duplicate-currency' | 'cannot-modify' | 'not-found' | 'not-connected',
    readonly field?: 'code',
  ) {
    super(message);
    this.name = 'SettingsApiError';
  }
}

const wait = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms));

function cloneSettings(source: CompanySettingsData): CompanySettingsData {
  return {
    withdrawal: { ...source.withdrawal },
    currencies: source.currencies.map((c) => ({ ...c })),
    adminsSummary: { ...source.adminsSummary },
  };
}

let mockSettings: CompanySettingsData = cloneSettings(INITIAL_COMPANY_SETTINGS);

export function resetSettingsMockState() {
  mockSettings = cloneSettings(INITIAL_COMPANY_SETTINGS);
}

// الفعلي (VITE_USE_MOCKS=false): العملات عبر settingsHttp.ts. سياسات السحب وحذف العملة غير متوفرة في الخادم.
export async function getCompanySettings(scenario?: SettingsScenario): Promise<CompanySettingsData> {
  if (!env.useMocks) return fetchCompanySettings();
  await wait();
  if (scenario === 'error') throw new Error('settings-preview-error');
  return cloneSettings(mockSettings);
}

export async function updateWithdrawalSettings(input: WithdrawalSettings): Promise<WithdrawalSettings> {
  if (!env.useMocks) throw new SettingsApiError('settings-api-not-connected', 'not-connected');
  await wait();
  mockSettings = {
    ...mockSettings,
    withdrawal: { ...input, capitalIncreaseMinimums: { ...input.capitalIncreaseMinimums } },
  };
  return { ...mockSettings.withdrawal };
}

export async function addCompanyCurrency(input: AddCurrencyInput): Promise<CompanyCurrency> {
  if (!env.useMocks) {
    try {
      return await createCurrency(input);
    } catch (error) {
      if ((error as Error).message === 'CURRENCY_EXISTS') throw new SettingsApiError('duplicate-currency', 'duplicate-currency', 'code');
      throw error;
    }
  }
  await wait();
  const normalizedCode = input.code.trim().toUpperCase();
  const exists = mockSettings.currencies.some((c) => c.code.toUpperCase() === normalizedCode);
  if (exists) {
    throw new SettingsApiError('duplicate-currency', 'duplicate-currency', 'code');
  }
  const created: CompanyCurrency = {
    id: `cur-${normalizedCode.toLowerCase()}-${Date.now()}`,
    code: normalizedCode,
    name: input.name.trim(),
    unit: input.unit.trim(),
    shareholdersWithBalance: 0,
    status: 'active',
  };
  mockSettings = {
    ...mockSettings,
    currencies: [...mockSettings.currencies, created],
  };
  return { ...created };
}

export async function toggleCompanyCurrencyStatus(
  currencyId: string,
  status: CurrencyStatus,
): Promise<CompanyCurrency> {
  if (!env.useMocks) return setCurrencyActive(currencyId, status);
  await wait();
  const target = mockSettings.currencies.find((c) => c.id === currencyId);
  if (!target) throw new SettingsApiError('currency-not-found', 'not-found');
  if (target.isDistributionCurrency && status === 'suspended') {
    throw new SettingsApiError('cannot-suspend-distribution-currency', 'cannot-modify');
  }
  const updated: CompanyCurrency = { ...target, status };
  mockSettings = {
    ...mockSettings,
    currencies: mockSettings.currencies.map((c) => (c.id === currencyId ? updated : c)),
  };
  return { ...updated };
}

export async function deleteCompanyCurrency(currencyId: string): Promise<void> {
  if (!env.useMocks) throw new SettingsApiError('settings-api-not-connected', 'not-connected');
  await wait();
  const target = mockSettings.currencies.find((c) => c.id === currencyId);
  if (!target) throw new SettingsApiError('currency-not-found', 'not-found');
  if (target.isDistributionCurrency || target.shareholdersWithBalance > 0) {
    throw new SettingsApiError('cannot-delete-currency-with-balances', 'cannot-modify');
  }
  mockSettings = {
    ...mockSettings,
    currencies: mockSettings.currencies.filter((c) => c.id !== currencyId),
  };
}
