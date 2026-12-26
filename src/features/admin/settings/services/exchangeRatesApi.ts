import { ApiError, apiRequest, fetchCurrencies, toStamp, type ApiCurrency } from '@/api';
import { env } from '@/configs/env';
import { toWesternDigits } from '@/utils';
import { INITIAL_COMPANY_SETTINGS } from '../mocks/settings.mock.ts';

/** أسعار تحويل العملات (SA-S03): GET /admin/exchange-rates و PUT /admin/exchange-rates/{code} */

export interface ExchangeRate {
  currency: string;
  name: string;
  /** عدد الدولارات لكل وحدة، نص بثماني خانات. null: لم يوضع سعر بعد */
  usdPerUnit: string | null;
  /** تُرسل كما هي مع التعديل ليكشف الخادم تعديل أدمن آخر */
  version: number;
  updatedAt: string;
}

interface ApiExchangeRate {
  currency: string;
  usd_per_unit: string | null;
  version: number;
  updated_at: string | null;
}

export const RATE_CHANGED = 'EXCHANGE_RATE_CHANGED';

/** «٠٫٠٠٠١» ← "0.00010000"، أو null إن لم يكن سعرًا موجبًا بـ 12 خانة صحيحة و8 عشرية كحد أقصى */
export function normalizeRate(input: string): string | null {
  const s = toWesternDigits(input).trim().replace('٫', '.');
  if (!/^\d{1,12}(\.\d{1,8})?$/.test(s) || /^[0.]+$/.test(s)) return null;
  const [int, dec = ''] = s.split('.');
  return `${int.replace(/^0+(?=\d)/, '')}.${dec.padEnd(8, '0')}`;
}

let mockRates: ApiExchangeRate[] = [
  { currency: 'EUR', usd_per_unit: '1.10000000', version: 3, updated_at: '2026-12-22T10:00:00Z' },
  { currency: 'GOLD', usd_per_unit: '85.50000000', version: 1, updated_at: '2026-12-22T10:00:00Z' },
  { currency: 'SYP', usd_per_unit: null, version: 0, updated_at: null },
  { currency: 'USD', usd_per_unit: '1.00000000', version: 1, updated_at: '2026-12-22T10:00:00Z' },
];

const mockName = (code: string) => INITIAL_COMPANY_SETTINGS.currencies.find((c) => c.code === code)?.name ?? code;

const toRate = (r: ApiExchangeRate, name: string): ExchangeRate => ({
  currency: r.currency,
  name,
  usdPerUnit: r.usd_per_unit,
  version: r.version,
  updatedAt: toStamp(r.updated_at),
});

export async function fetchExchangeRates(): Promise<ExchangeRate[]> {
  if (env.useMocks) return mockRates.map((r) => toRate(r, mockName(r.currency)));
  const [{ data }, currencies] = await Promise.all([
    apiRequest<ApiExchangeRate[]>('/admin/exchange-rates'),
    // الأسماء للعرض فقط: إن تعذرت يظهر رمز العملة
    fetchCurrencies(true).catch((): ApiCurrency[] => []),
  ]);
  const names = new Map(currencies.map((c) => [c.code, c.nameAr]));
  return data.map((r) => toRate(r, names.get(r.currency) ?? r.currency));
}

export async function updateExchangeRate(rate: ExchangeRate, usdPerUnit: string): Promise<ExchangeRate> {
  if (env.useMocks) {
    const current = mockRates.find((r) => r.currency === rate.currency);
    if (!current) throw new ApiError({ status: 404, code: 'NOT_FOUND', message: 'العملة غير موجودة' });
    if (current.version !== rate.version) {
      throw new ApiError({ status: 409, code: RATE_CHANGED, message: 'تغيّر سعر التحويل، راجع العرض الجديد' });
    }
    const next = { ...current, usd_per_unit: usdPerUnit, version: current.version + 1, updated_at: new Date().toISOString() };
    mockRates = mockRates.map((r) => (r.currency === rate.currency ? next : r));
    return toRate(next, rate.name);
  }
  const { data } = await apiRequest<ApiExchangeRate>(`/admin/exchange-rates/${encodeURIComponent(rate.currency)}`, {
    method: 'PUT',
    body: { usd_per_unit: usdPerUnit, version: rate.version },
  });
  return toRate(data, rate.name);
}
