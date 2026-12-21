import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { COMPANY_ADMIN_PERMISSIONS } from '@/configs/permissions';
import { useAuthStore } from '@/store/authStore';
import { resetPlannedPaymentsMockState } from '../services/plannedPaymentsApi.ts';
import { PlannedPaymentsPage } from './PlannedPaymentsPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

function renderPage(name: string) {
  useAuthStore.setState({
    token: 't',
    role: 'admin',
    user: { name, email: 'a@reemlink.test', roleLabel: 'أدمن' },
    permissions: COMPANY_ADMIN_PERMISSIONS,
  });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <PlannedPaymentsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('إدارة المدفوعات المخطط لها (07.02)', () => {
  beforeEach(() => resetPlannedPaymentsMockState());

  it('يعرض الدفعات المعلّقة، والموافقة الثانية ممنوعة على من أنشأ الدفعة', async () => {
    renderPage('رامي عيسى');
    expect(await screen.findByText('PAY-9010')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'موافقة ثانية والتحقق' })).toBeDisabled();
  });

  it('أدمن آخر يوافق بعد التأكيد فتختفي الدفعة', async () => {
    renderPage('سامر خليل');
    fireEvent.click(await screen.findByRole('button', { name: 'موافقة ثانية والتحقق' }));
    const dialog = screen.getByRole('alertdialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'تأكيد الموافقة' }));
    expect(await screen.findByText('تمت معالجة الدفعة PAY-9010.')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('PAY-9010')).toBeNull());
  });
});
