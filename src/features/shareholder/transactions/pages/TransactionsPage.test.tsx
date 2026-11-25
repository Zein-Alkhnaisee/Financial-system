import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetWalletMockState } from '@/features/shareholder/wallet/services/walletService';
import { TransactionsPage } from './TransactionsPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

function renderTransactions() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <TransactionsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('شاشة الحركات (/app/transactions)', () => {
  beforeEach(() => {
    resetWalletMockState();
  });

  it('تعرض حركات آخر 3 أشهر افتراضيًا مع ملخص الدخل والخرج والرصيد', async () => {
    renderTransactions();
    expect(await screen.findByText('DIST-2026-0011')).toBeInTheDocument();
    expect(screen.getByText('DIST-2026-0010')).toBeInTheDocument();
    expect(screen.getByText('DIST-2026-0009')).toBeInTheDocument();
    expect(screen.getByText(/\+702\.89/)).toBeInTheDocument();
    expect(screen.getByText(/13,313\.74/)).toBeInTheDocument();
  });

  it('التبديل إلى «الكل» يعرض الإيداعات والسحوبات السابقة', async () => {
    renderTransactions();
    expect(await screen.findByText('DIST-2026-0011')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'الكل' }));
    expect(await screen.findByText('DEP-2026-000318')).toBeInTheDocument();
    expect(screen.getByText('WDR-2025-000041')).toBeInTheDocument();
    expect(screen.getByText('DEP-2024-000088')).toBeInTheDocument();
  });

  it('الفترة المخصصة الفارغة تعرض الحالة الفارغة مع زر عرض كل الحركات', async () => {
    renderTransactions();
    expect(await screen.findByText('DIST-2026-0011')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'فترة مخصصة' }));
    fireEvent.change(screen.getByLabelText('من تاريخ'), { target: { value: '2020-01-01' } });
    fireEvent.change(screen.getByLabelText('إلى تاريخ'), { target: { value: '2020-01-31' } });

    expect(await screen.findByText('لا توجد حركات في هذه الفترة')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'عرض كل الحركات' }));
    expect(await screen.findByText('DEP-2024-000088')).toBeInTheDocument();
  });
});
