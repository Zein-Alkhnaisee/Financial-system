import { ApiError, apiRequest, fetchCurrencies } from '@/api';
import { INITIAL_COMPANY_SETTINGS } from '../mocks/settings.mock.ts';
import type { AddCurrencyInput, CompanyCurrency, CompanySettingsData, CurrencyStatus } from '../types/settings.types.ts';

/** الاتصال الفعلي بإعدادات العملات (يُستدعى من settingsApi عندما VITE_USE_MOCKS=false) */

const BASE_CURRENCY = 'USD';

function toCompanyCurrency(c: { code: string; nameAr: string; unit: string; isActive: boolean }): CompanyCurrency {
  return {
    id: c.code,
    code: c.code,
    name: c.nameAr,
    unit: c.unit,
    // الخادم لا يعيد عدد أصحاب الأرصدة بعد
    shareholdersWithBalance: 0,
    status: c.isActive ? 'active' : 'suspended',
    // USD عملة الأساس: مقفلة عن الإيقاف (CURRENCY_LOCKED)
    isDistributionCurrency: c.code === BASE_CURRENCY,
  };
}

export async function fetchCompanySettings(): Promise<CompanySettingsData> {
  const [currencies, admins, invitations] = await Promise.all([
    fetchCurrencies(true),
    apiRequest<unknown[]>('/admin/admins', { query: { per_page: 1 } }).catch(() => null),
    apiRequest<unknown[]>('/admin/invitations', { query: { status: 'pending', per_page: 1 } }).catch(() => null),
  ]);
  return {
    // سياسات السحب لا endpoint لها بعد: قيم افتراضية للعرض فقط ولا تُحفظ
    withdrawal: { ...INITIAL_COMPANY_SETTINGS.withdrawal },
    currencies: currencies.map(toCompanyCurrency),
    adminsSummary: { activeAdmins: admins?.meta?.total ?? 0, pendingInvitations: invitations?.meta?.total ?? 0 },
  };
}

export async function createCurrency(input: AddCurrencyInput): Promise<CompanyCurrency> {
  try {
    const { data } = await apiRequest<{ code: string; name_ar: string; unit: string; is_active: boolean }>('/admin/currencies', {
      method: 'POST',
      body: { code: input.code.trim().toUpperCase(), name_ar: input.name.trim(), unit: input.unit.trim() },
    });
    return toCompanyCurrency({ code: data.code, nameAr: data.name_ar, unit: data.unit, isActive: data.is_active });
  } catch (error) {
    if (error instanceof ApiError && error.code === 'CURRENCY_EXISTS') throw new Error('CURRENCY_EXISTS');
    throw error;
  }
}

export async function setCurrencyActive(code: string, status: CurrencyStatus): Promise<CompanyCurrency> {
  const { data } = await apiRequest<{ code: string; name_ar: string; unit: string; is_active: boolean }>(
    `/admin/currencies/${encodeURIComponent(code)}`,
    { method: 'PATCH', body: { is_active: status === 'active' } },
  );
  return toCompanyCurrency({ code: data.code, nameAr: data.name_ar, unit: data.unit, isActive: data.is_active });
}
