import { apiRequest } from './client.ts';

export interface ApiCurrency {
  code: string;
  nameAr: string;
  unit: string;
  isActive: boolean;
}

/** GET /admin/currencies. العملات النشطة افتراضيًا، وكلها مع الموقوفة بـ includeInactive */
export async function fetchCurrencies(includeInactive = false): Promise<ApiCurrency[]> {
  const { data } = await apiRequest<Array<{ code: string; name_ar: string; unit: string; is_active: boolean }>>('/admin/currencies', {
    query: includeInactive ? { include_inactive: 1 } : undefined,
  });
  return data.map((c) => ({ code: c.code, nameAr: c.name_ar, unit: c.unit, isActive: c.is_active }));
}
