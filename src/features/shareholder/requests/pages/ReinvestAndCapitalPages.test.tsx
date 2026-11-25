import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '@/store/authStore';
import { getPortfolio, resetWalletMockState } from '@/features/shareholder/wallet/services/walletService';
import { resetRequestsMockState } from '../services/requestsService.ts';
import { ReinvestPage } from './ReinvestPage.tsx';
import { WithdrawCapitalPage } from './WithdrawCapitalPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

function renderAt(path: string) {
  useAuthStore.getState().login({
    token: 't',
    role: 'shareholder',
    user: { name: 'رنا الحسن', accountNumber: '101000245', phone: '+963933765210' },
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/app/reinvest" element={<ReinvestPage />} />
          <Route path="/app/withdraw-capital" element={<WithdrawCapitalPage />} />
          <Route path="/app/wallet" element={<p>wallet-home</p>} />
          <Route path="/app/requests" element={<p>requests-list</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('ReinvestPage', () => {
  beforeEach(() => {
    useAuthStore.getState().logout();
    resetWalletMockState();
    resetRequestsMockState();
  });

  it('يعرض رأس المال قبل/بعد ويؤكّد طلب الإضافة برمز واتساب', async () => {
    renderAt('/app/reinvest');
    const input = await screen.findByLabelText('مبلغ إضافة الربح لرأس المال');

    fireEvent.change(input, { target: { value: '500' } });
    expect(screen.getByText('12,000.00')).toBeInTheDocument();
    expect(screen.getAllByText('12,500.00').length).toBeGreaterThanOrEqual(2);

    const summary = screen.getByRole('complementary', { name: 'ملخص الطلب' });
    expect(within(summary).getByText('613.74')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'متابعة' }));
    const dialog = await screen.findByRole('dialog', { name: 'أكّد طلبك' });
    fireEvent.paste(within(dialog).getByLabelText('الخانة 1 من 6'), {
      clipboardData: { getData: () => '482915' },
    });

    expect(await screen.findByRole('heading', { name: 'وصل طلبك' })).toBeInTheDocument();
    expect(screen.getByText('إضافة لرأس المال')).toBeInTheDocument();
    expect(screen.getByText('REQ-414')).toBeInTheDocument();

    const updated = await getPortfolio();
    expect(updated.availableToWithdraw).toBe('613.74');
    expect(updated.reserved).toBe('700.00');
  });

  it('يرفض مبلغًا يتجاوز الربح المتاح ويعطّل المتابعة', async () => {
    renderAt('/app/reinvest');
    const input = await screen.findByLabelText('مبلغ إضافة الربح لرأس المال');
    fireEvent.change(input, { target: { value: '5000' } });
    expect(screen.getByRole('alert')).toHaveTextContent('المبلغ يتجاوز الرصيد المتاح');
    expect(screen.getByRole('button', { name: 'متابعة' })).toBeDisabled();
  });
});

describe('WithdrawCapitalPage', () => {
  beforeEach(() => {
    useAuthStore.getState().logout();
    resetWalletMockState();
    resetRequestsMockState();
  });

  it('يعرض خطوات السحب الـ 4 ويتحقق من الحد الأدنى ثم يؤكد الطلب ويفتح شاشة الطلب القائم لاحقًا', async () => {
    const view = renderAt('/app/withdraw-capital');
    const input = await screen.findByLabelText('مبلغ سحب رأس المال');
    expect(screen.getByText('كيف يتم السحب')).toBeInTheDocument();
    expect(screen.getByText('مهلة 30 يومًا')).toBeInTheDocument();

    fireEvent.change(input, { target: { value: '50' } });
    expect(screen.getByRole('alert')).toHaveTextContent('الحد الأدنى للسحب');
    expect(screen.getByRole('button', { name: 'متابعة' })).toBeDisabled();

    fireEvent.change(input, { target: { value: '2000' } });
    const summary = screen.getByRole('complementary', { name: 'ملخص الطلب' });
    expect(within(summary).getByText('10,000.00')).toBeInTheDocument();
    expect(within(summary).getByText('بعد 30 يومًا من الموافقة')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'متابعة' }));
    const dialog = await screen.findByRole('dialog', { name: 'أكّد طلبك' });
    fireEvent.paste(within(dialog).getByLabelText('الخانة 1 من 6'), {
      clipboardData: { getData: () => '482915' },
    });

    expect(await screen.findByRole('heading', { name: 'وصل طلبك' })).toBeInTheDocument();
    expect(screen.getByText('سحب رأس مال')).toBeInTheDocument();

    // عند فتح الصفحة مجددًا بعد إنشاء طلب رأس مال مفتوح تظهر شاشة «لديك طلب سحب رأس مال قائم»
    view.unmount();
    renderAt('/app/withdraw-capital');
    expect(await screen.findByRole('heading', { name: 'لديك طلب سحب رأس مال قائم' })).toBeInTheDocument();
    expect(screen.getByText('2,000.00')).toBeInTheDocument();
  });

  it('?preview=open يعاين شاشة «لديك طلب سحب رأس مال قائم» وينتقل للطلبات عند النقر', async () => {
    renderAt('/app/withdraw-capital?preview=open');
    expect(await screen.findByRole('heading', { name: 'لديك طلب سحب رأس مال قائم' })).toBeInTheDocument();
    expect(screen.getByText('REQ-413')).toBeInTheDocument();
    expect(screen.getByText('2,000.00')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /سحب رأس مال/ }));
    expect(await screen.findByText('requests-list')).toBeInTheDocument();
  });
});
