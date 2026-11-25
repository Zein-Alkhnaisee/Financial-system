import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '@/store/authStore';
import { getPortfolio, resetWalletMockState } from '@/features/shareholder/wallet/services/walletService';
import { resetRequestsMockState } from '../services/requestsService.ts';
import { compareAmounts, maskPhoneDisplay, percentOfAmount, subtractAmounts } from '../utils/moneyMath.ts';
import { WithdrawProfitPage } from './WithdrawProfitPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

function renderWithdrawProfit() {
  useAuthStore.getState().login({
    token: 't',
    role: 'shareholder',
    user: { name: 'رنا الحسن', accountNumber: '101000245', phone: '+963933765210' },
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/app/withdraw-profit']}>
        <Routes>
          <Route path="/app/withdraw-profit" element={<WithdrawProfitPage />} />
          <Route path="/app/wallet" element={<p>wallet-home</p>} />
          <Route path="/app/requests" element={<p>requests-list</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('moneyMath', () => {
  it('يحسب النسب والطرح والمقارنة عبر BigInt دون كسور عائمة', () => {
    expect(percentOfAmount('1113.74', 25)).toBe('278.43');
    expect(percentOfAmount('1113.74', 50)).toBe('556.87');
    expect(percentOfAmount('1113.74', 100)).toBe('1113.74');
    expect(subtractAmounts('1113.74', '500.00')).toBe('613.74');
    expect(compareAmounts('50.00', '100.00')).toBe(-1);
    expect(compareAmounts('500.00', '100.00')).toBe(1);
    expect(maskPhoneDisplay('+963933765210')).toBe('+963 *** *** 210');
  });
});

describe('WithdrawProfitPage', () => {
  beforeEach(() => {
    useAuthStore.getState().logout();
    resetWalletMockState();
    resetRequestsMockState();
  });

  it('يعرض المتاح للسحب وتعمل أزرار النسب السريعة واختيار طريقة الاستلام', async () => {
    renderWithdrawProfit();
    const input = await screen.findByLabelText('مبلغ سحب الربح');
    expect(screen.getAllByText('1,113.74').length).toBeGreaterThanOrEqual(2);

    fireEvent.click(screen.getByRole('button', { name: '50%' }));
    expect(input).toHaveValue('556.87');

    fireEvent.click(screen.getByRole('radio', { name: /حوالة بنكية/ }));
    const summary = screen.getByRole('complementary', { name: 'ملخص الطلب' });
    expect(within(summary).getByText('حوالة بنكية')).toBeInTheDocument();
    expect(within(summary).getAllByText('556.87').length).toBeGreaterThanOrEqual(2);
  });

  it('أقل من الحد الأدنى (50 < 100.00) أو أكثر من المتاح: رسالة خطأ وتعطيل زر المتابعة', async () => {
    renderWithdrawProfit();
    const input = await screen.findByLabelText('مبلغ سحب الربح');
    const continueBtn = screen.getByRole('button', { name: 'متابعة' });

    fireEvent.change(input, { target: { value: '50' } });
    expect(screen.getByRole('alert')).toHaveTextContent('الحد الأدنى للسحب');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(continueBtn).toBeDisabled();

    fireEvent.change(input, { target: { value: '2000' } });
    expect(screen.getByRole('alert')).toHaveTextContent('المبلغ يتجاوز الرصيد المتاح');
    expect(continueBtn).toBeDisabled();
  });

  it('تدفق كامل: مبلغ صالح ← تأكيد برمز واتساب (رفض 000000 ثم قبول رمز صالح) ← وصل طلبك وتحديث المحفظة', async () => {
    renderWithdrawProfit();
    const input = await screen.findByLabelText('مبلغ سحب الربح');
    fireEvent.change(input, { target: { value: '500' } });

    const summary = screen.getByRole('complementary', { name: 'ملخص الطلب' });
    expect(within(summary).getByText('613.74')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'متابعة' }));
    const dialog = await screen.findByRole('dialog', { name: 'أكّد طلبك' });
    expect(within(dialog).getByText('+963 *** *** 210')).toBeInTheDocument();

    const firstBox = within(dialog).getByLabelText('الخانة 1 من 6');
    fireEvent.paste(firstBox, { clipboardData: { getData: () => '000000' } });
    const alert = await within(dialog).findByRole('alert');
    expect(within(alert).getByText('الرمز غير صحيح')).toBeInTheDocument();
    expect(within(alert).getByText(/4 محاولات/)).toBeInTheDocument();

    fireEvent.paste(firstBox, { clipboardData: { getData: () => '482915' } });
    expect(await screen.findByRole('heading', { name: 'وصل طلبك' })).toBeInTheDocument();
    expect(screen.getByText('REQ-414')).toBeInTheDocument();
    expect(screen.getByText('500.00')).toBeInTheDocument();
    expect(screen.getByText('قيد المراجعة')).toBeInTheDocument();

    const updated = await getPortfolio();
    expect(updated.reserved).toBe('700.00');
    expect(updated.availableToWithdraw).toBe('613.74');
  });
});
