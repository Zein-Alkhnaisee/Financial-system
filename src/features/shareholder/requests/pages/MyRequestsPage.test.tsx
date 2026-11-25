import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetWalletMockState } from '@/features/shareholder/wallet/services/walletService';
import { resetRequestsMockState } from '../services/requestsService.ts';
import { MyRequestsPage } from './MyRequestsPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

function renderRequests(initialPath = '/app/requests') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/app/requests" element={<MyRequestsPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('شاشة طلباتي (/app/requests)', () => {
  beforeEach(() => {
    resetWalletMockState();
    resetRequestsMockState();
  });

  it('تعرض الطلبات الحالية (سحب رأس مال وسحب ربح) والتبديل إلى السابقة', async () => {
    renderRequests();
    expect(await screen.findByText('REQ-413')).toBeInTheDocument();
    expect(screen.getByText('REQ-412')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /السابقة/ }));
    expect(screen.getByText('REQ-300')).toBeInTheDocument();
    expect(screen.getByText('REQ-284')).toBeInTheDocument();
  });

  it('تفتح اللوح الجانبي لتفاصيل طلب رأس المال عبر زر «التفاصيل» أو ?open=REQ-413', async () => {
    renderRequests('/app/requests?open=REQ-413');
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/REQ-413/)).toBeInTheDocument();
    expect(within(dialog).getByText('30')).toBeInTheDocument();
    expect(within(dialog).getByText(/10,000\.00/)).toBeInTheDocument();
  });

  it('إلغاء طلب سحب الربح يفتح نافذة التأكيد ثم ينقله إلى الطلبات السابقة', async () => {
    renderRequests();
    expect(await screen.findByText('REQ-412')).toBeInTheDocument();

    const cancelButtons = screen.getAllByRole('button', { name: 'إلغاء' });
    fireEvent.click(cancelButtons[0]);

    const alertDialog = screen.getByRole('alertdialog', { name: 'إلغاء طلب سحب الربح؟' });
    expect(within(alertDialog).getByText('REQ-412')).toBeInTheDocument();

    fireEvent.click(within(alertDialog).getByRole('button', { name: 'نعم، ألغِ الطلب' }));

    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).toBeNull();
      expect(screen.queryByText('REQ-412')).toBeNull();
    });

    fireEvent.click(screen.getByRole('tab', { name: /السابقة/ }));
    expect(screen.getByText('REQ-412')).toBeInTheDocument();
  });
});
