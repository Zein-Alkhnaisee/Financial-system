import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockAdminSession } from '@/mocks/adminSessions.mock';
import { useAuthStore } from '@/store/authStore';
import { AdminLayout } from '@/layouts/AdminLayout';
import { DashboardPage } from './DashboardPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

function renderHome(email: string, search = '') {
  const s = mockAdminSession(email);
  useAuthStore.setState({ token: s.token, role: 'admin', user: s.user, permissions: s.permissions });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/admin/home${search}`]}>
        <Routes>
          <Route path="/admin/login" element={<p>admin-login</p>} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route path="home" element={<DashboardPage />} />
            <Route path="profile" element={<p>profile-page</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('DashboardPage', () => {
  beforeEach(() => useAuthStore.getState().logout());

  it('سوبر أدمن: كل الإجراءات والأقسام، والمبالغ لكل عملة على حدة', async () => {
    renderHome('admin-a@reemlink.test');
    expect(await screen.findByText('1,780,500.00')).toBeInTheDocument();
    expect(screen.getByText('60,000.00')).toBeInTheDocument();
    expect(screen.getByText('1,250.00')).toBeInTheDocument();
    expect(screen.getAllByText('غرام ذهب').length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: 'أهلًا سامر' })).toBeInTheDocument();
    ['إضافة مساهم', 'كشف حساب', 'المساهمون'].forEach((n) => expect(screen.getByRole('button', { name: new RegExp(n) })).toBeInTheDocument());
    // الأدمن والدعوات عند مدير المنصة، لا في لوحة الشركة
    expect(screen.queryByRole('button', { name: /دعوة أدمن/ })).toBeNull();
    expect(screen.queryByText('دعوات بانتظار القبول')).toBeNull();
    expect(screen.queryByRole('link', { name: 'الأدمن والدعوات' })).toBeNull();
    ['توزيع الأرباح'].forEach((n) => expect(screen.getByRole('link', { name: n })).toBeInTheDocument());
  });

  it('أدمن عرض فقط: بلا إضافة ودعوة ولا قسم الدعوات ولا عناصر الأمن والتوزيع', async () => {
    renderHome('limited@reemlink.test');
    await screen.findByText('1,780,500.00');
    expect(screen.getByRole('heading', { name: 'أهلًا رامي' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /إضافة مساهم/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /دعوة أدمن/ })).toBeNull();
    expect(screen.queryByText('دعوات بانتظار القبول')).toBeNull();
    expect(screen.queryByRole('link', { name: 'الأدمن والدعوات' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'توزيع الأرباح' })).toBeNull();
    expect(screen.getByText('آخر العمليات')).toBeInTheDocument();
  });

  it('التحميل: هيكل بدل الأرقام، والإجراءات ظاهرة', () => {
    renderHome('admin-a@reemlink.test', '?preview=loading');
    expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(screen.queryByText('1,780,500.00')).toBeNull();
    expect(screen.getByRole('button', { name: /إضافة مساهم/ })).toBeInTheDocument();
  });

  it('شركة جديدة: خطوتان بدل الأرقام، بلا شريط الإجراءات', async () => {
    renderHome('admin-a@reemlink.test', '?preview=empty');
    expect(await screen.findByText('شركتك جاهزة. خطوتان لتبدأ:')).toBeInTheDocument();
    expect(screen.getByText('أضف أول مساهم')).toBeInTheDocument();
    expect(screen.queryByText('ادعُ فريقك')).toBeNull();
    expect(screen.getByText('أصدر أول كشف حساب')).toBeInTheDocument();
    expect(screen.queryByText('إجمالي رأس المال')).toBeNull();
  });

  it('الخروج من قائمة المستخدم يطلب تأكيدًا قبل إنهاء الجلسة', async () => {
    renderHome('admin-a@reemlink.test');
    await screen.findByText('1,780,500.00');
    fireEvent.click(screen.getByRole('button', { name: 'قائمة الحساب' }));
    expect(screen.getByText('admin-a@reemlink.test')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('menuitem', { name: 'تسجيل الخروج' }));
    expect(screen.getByRole('alertdialog', { name: 'تأكيد تسجيل الخروج' })).toBeInTheDocument();
    expect(useAuthStore.getState().token).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'البقاء في الجلسة' }));
    expect(useAuthStore.getState().token).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'قائمة الحساب' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'تسجيل الخروج' }));
    fireEvent.click(screen.getByRole('button', { name: 'تأكيد الخروج' }));
    await waitFor(() => expect(screen.getByText('admin-login')).toBeInTheDocument());
    expect(useAuthStore.getState().token).toBeNull();
  });
});
