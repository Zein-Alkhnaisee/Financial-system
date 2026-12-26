import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PERM, type Permission } from '@/configs/permissions';
import { useAuthStore } from '@/store/authStore';
import { normalizeRate } from '../services/exchangeRatesApi.ts';
import { ExchangeRatesPage } from './ExchangeRatesPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: false } }));

const eur = { currency: 'EUR', usd_per_unit: '1.10000000', version: 3, updated_at: '2026-12-22T10:00:00Z' };
const usd = { currency: 'USD', usd_per_unit: '1.00000000', version: 1, updated_at: null };

/** خادم صغير: السعر الحالي + رد PUT */
function stubServer(put: () => Response) {
  const state = { eur };
  const fetchMock = vi.fn(async (url: string, init: RequestInit) => {
    if (init.method === 'PUT') return put();
    if (url.includes('/currencies')) return Response.json({ data: [{ code: 'EUR', name_ar: 'يورو', unit: '€', is_active: true }] });
    return Response.json({ data: [state.eur, usd] });
  });
  vi.stubGlobal('fetch', fetchMock);
  return { state, fetchMock };
}

function renderPage(permissions: Permission[] = [PERM.exchangeRatesView, PERM.exchangeRatesManage]) {
  useAuthStore.setState({ token: 't', role: 'admin', user: { id: '1', name: 'سامر', email: 's@x.test' }, permissions });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter><ExchangeRatesPage /></MemoryRouter>
    </QueryClientProvider>,
  );
}

const FIELD = 'دولار لكل وحدة من يورو (EUR)';
async function changeRate(value: string) {
  fireEvent.change(await screen.findByLabelText(FIELD), { target: { value } });
  fireEvent.click(screen.getByRole('button', { name: 'حفظ السعر' }));
}
const confirm = () => fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'حفظ السعر' }));

describe('أسعار تحويل العملات (SA-S03)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('يحفظ السعر بعد التأكيد مع النسخة المعروضة', async () => {
    const { fetchMock } = stubServer(() => Response.json({ data: { ...eur, usd_per_unit: '1.12000000', version: 4 } }));
    renderPage();
    await changeRate('١٫١٢');
    confirm();
    expect(await screen.findByText('حُفظ السعر')).toBeTruthy();
    const put = fetchMock.mock.calls.find(([, init]) => init.method === 'PUT');
    expect(put?.[0]).toBe('/api/v1/admin/exchange-rates/EUR');
    expect(JSON.parse(put?.[1].body as string)).toEqual({ usd_per_unit: '1.12000000', version: 3 });
  });

  it('إن غيّره أدمن آخر يعرض السعر الجديد دون حفظ', async () => {
    const { state } = stubServer(() => {
      state.eur = { ...eur, usd_per_unit: '1.15000000', version: 4 };
      return Response.json({ code: 'EXCHANGE_RATE_CHANGED', message: 'تغيّر' }, { status: 409 });
    });
    renderPage();
    await changeRate('1.2');
    confirm();
    expect(await screen.findByText('غيّر أدمن آخر هذا السعر')).toBeTruthy();
    expect(await screen.findByDisplayValue('1.15000000')).toBeTruthy();
  });

  it('يرفض السعر غير الصالح، ويقفل الحقل لصلاحية العرض فقط', async () => {
    expect(['0', '0.000', '-1', '1.123456789', 'x', '']).toSatisfy((l: string[]) => l.every((v) => normalizeRate(v) === null));
    expect(normalizeRate('007.5')).toBe('7.50000000');
    stubServer(() => Response.json({}));
    renderPage([PERM.exchangeRatesView]);
    expect(((await screen.findByLabelText(FIELD)) as HTMLInputElement).disabled).toBe(true);
    expect(screen.queryByRole('button', { name: 'حفظ السعر' })).toBeNull();
  });
});
