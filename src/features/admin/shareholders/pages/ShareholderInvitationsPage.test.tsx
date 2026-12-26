import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PERM, type Permission } from '@/configs/permissions';
import { useAuthStore } from '@/store/authStore';
import { resetShareholdersMockState } from '../services/shareholdersApi.ts';
import { ShareholderInvitationsPage } from './ShareholderInvitationsPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

function renderPage(id: string, permissions: Permission[] = Object.values(PERM)) {
  useAuthStore.setState({ token: 't', role: 'admin', user: { id: '1', name: 'سامر', email: 's@x.test' }, permissions });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[`/admin/shareholders/${id}/invitations`]}>
        <Routes>
          <Route path="/admin/shareholders/:shareholderId/invitations" element={<ShareholderInvitationsPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('دعوات المساهم (02.09–02.13)', () => {
  beforeEach(() => resetShareholdersMockState());

  it('ترسل دعوة لمساهم بلا دعوات', async () => {
    renderPage('sh-1');
    fireEvent.click(await screen.findByRole('button', { name: 'إرسال دعوة' }));
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'إرسال الدعوة عبر واتساب' }));
    expect(await screen.findByText('أُرسلت دعوة التفعيل')).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'إعادة الإصدار' })).toBeTruthy();
  });

  it('تلغي الدعوة القائمة بسبب إلزامي', async () => {
    renderPage('sh-5');
    fireEvent.click(await screen.findByRole('button', { name: 'إلغاء الدعوة' }));
    const dialog = within(screen.getByRole('alertdialog'));
    const confirm = dialog.getByRole('button', { name: 'تأكيد إلغاء الدعوة' }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    fireEvent.change(dialog.getByLabelText('سبب إلغاء الدعوة *'), { target: { value: 'الرقم خاطئ' } });
    fireEvent.click(confirm);
    expect(await screen.findByText('أُلغيت الدعوة')).toBeTruthy();
    expect(await screen.findByText('الرقم خاطئ')).toBeTruthy();
  });

  it('لا إجراءات لمن قبل دعوته', async () => {
    renderPage('sh-2');
    expect(await screen.findByText('مفعّل')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /إرسال دعوة|إعادة الإصدار|إلغاء الدعوة/ })).toBeNull();
  });

  it('صلاحية العرض فقط تخفي الإجراءات', async () => {
    renderPage('sh-5', [PERM.shareholderInvitesView]);
    expect(await screen.findByText('سارية')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'إعادة الإصدار' })).toBeNull();
  });
});
