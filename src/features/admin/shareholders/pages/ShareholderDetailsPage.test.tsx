import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminLayout } from '@/layouts/AdminLayout';
import { mockAdminSession } from '@/mocks/adminSessions.mock';
import { useAuthStore } from '@/store/authStore';
import { ShareholderDetailsPage } from './ShareholderDetailsPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

function renderDetails(shareholderId: string, email = 'super-a@reemlink.test', search = '') {
  const session = mockAdminSession(email);
  useAuthStore.setState({
    token: session.token,
    role: 'admin',
    user: session.user,
    permissions: session.permissions,
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/admin/shareholders/${shareholderId}${search}`]}>
        <Routes>
          <Route path="/admin" element={<AdminLayout />}>
            <Route path="shareholders" element={<p>shareholders-list</p>} />
            <Route path="shareholders/:shareholderId" element={<ShareholderDetailsPage />} />
            <Route path="requests" element={<p>requests-page</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('صفحة تفاصيل المساهم (/admin/shareholders/:shareholderId)', () => {
  beforeEach(() => {
    useAuthStore.getState().logout();
  });

  it('تعرض بيانات المساهم وبطاقة المحفظة وتبويب الطلبات مع رابط صفحة الطلبات', async () => {
    renderDetails('sh-2');
    expect((await screen.findAllByText('101000246')).length).toBeGreaterThan(0);
    const wallet = screen.getByRole('region', { name: 'محفظة الدولار الأمريكي (USD)' });
    expect(within(wallet).getByText('12,000.00')).toBeInTheDocument();
    expect(within(wallet).getByText('834.20')).toBeInTheDocument();
    expect(within(wallet).getByText('634.20')).toBeInTheDocument();
    expect(within(wallet).getByText('12,834.20')).toBeInTheDocument();

    // تبويب الطلبات الافتراضي
    expect(screen.getByText('REQ-412')).toBeInTheDocument();
    expect(screen.getByText('REQ-300')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /معالجة الطلبات في صفحة الطلبات/ })).toBeInTheDocument();
  });

  it('التبديل إلى تبويب كشف الحساب يعرض الحركات ومعاينة ورقة A4 وتصدير PDF', async () => {
    renderDetails('sh-2');
    expect((await screen.findAllByText('101000246')).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('tab', { name: /كشف الحساب/ }));
    expect(screen.getAllByText('DEP-2026-000318').length).toBeGreaterThan(0);
    expect(screen.getAllByText('DIST-2026-0009').length).toBeGreaterThan(0);
    expect(screen.getAllByText('DIST-2026-0010').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'معاينة كشف A4' }));
    const sheets = screen.getAllByRole('article', { name: 'كشف حساب' });
    expect(within(sheets[0]).getByText('1042')).toBeInTheDocument();
    expect(within(sheets[0]).getByText(/4,223\.35/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'تصدير PDF' }));
    const dialog = screen.getByRole('dialog', { name: 'تصدير وطباعة كشف الحساب' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'حفظ PDF' }));
    expect(screen.getByText(/تم تجهيز وحفظ/)).toBeInTheDocument();
  });

  it('المساهم الموقوف يعرض تنبيه الإيقاف ويُخفي زر تسجيل الإيداع، وغير الموجود يعرض حالة فارغة', async () => {
    const { unmount } = renderDetails('sh-3');
    expect(await screen.findByText('هذا المساهم موقوف حاليًا')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'تسجيل إيداع' })).toBeNull();
    unmount();

    renderDetails('unknown-id');
    expect(await screen.findByText('المساهم غير موجود')).toBeInTheDocument();
  });

  it('الفتح عبر ?tab=statement يفتح مباشرةً على تبويب كشف الحساب الخاص بالمساهم', async () => {
    renderDetails('sh-2', 'super-a@reemlink.test', '?tab=statement');
    expect((await screen.findAllByText('DEP-2026-000318')).length).toBeGreaterThan(0);
    expect(screen.getByRole('tab', { name: /كشف الحساب/ })).toHaveAttribute('aria-selected', 'true');
  });
});
