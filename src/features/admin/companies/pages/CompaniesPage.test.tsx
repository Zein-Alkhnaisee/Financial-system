import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PlatformLayout } from '@/layouts/PlatformLayout';
import { AdminLayout } from '@/layouts/AdminLayout';
import { mockAdminSession } from '@/mocks/adminSessions.mock';
import { useAuthStore } from '@/store/authStore';
import { createPlatformCompany, resetCompaniesMock } from '../services/companiesApi.ts';
import { AccessRecoveryPage } from './AccessRecoveryPage.tsx';
import { CompaniesPage } from './CompaniesPage.tsx';
import { CompanyDetailsPage } from './CompanyDetailsPage.tsx';
import { CreateCompanyPage } from './CreateCompanyPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

function renderApp(path: string, email = 'platform@reemlink.test') {
  const session = mockAdminSession(email);
  useAuthStore.setState({ token: session.token, role: 'admin', user: session.user, permissions: session.permissions });
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<PlatformLayout />}>
            <Route path="/admin/companies" element={<CompaniesPage />} />
            <Route path="/admin/companies/new" element={<CreateCompanyPage />} />
            <Route path="/admin/companies/:companyId" element={<CompanyDetailsPage />} />
            <Route path="/admin/companies/:companyId/recovery" element={<AccessRecoveryPage />} />
          </Route>
          <Route path="/admin" element={<AdminLayout />}>
            <Route path="home" element={<div>company-home</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const fill = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('شركات مدير المنصة', () => {
  beforeEach(() => resetCompaniesMock());

  it('تعرض الأعداد وتصفّي بالبحث والحالة، ويُعاد مدير المنصة إليها من لوحة الشركة', async () => {
    renderApp('/admin/home');
    expect(await screen.findByText('الصفحة 1 من 4 • 64 شركة')).toBeTruthy();
    expect(screen.getByText('60')).toBeTruthy();
    fill('البحث في الشركات', 'الأفق');
    fireEvent.change(screen.getByLabelText('حالة الشركة'), { target: { value: 'suspended' } });
    expect(screen.getByText('عرض شركة واحدة')).toBeTruthy();
    expect(screen.queryByText('شركة الأمان')).toBeNull();
  });

  it('لا تفتح لأدمن الشركة', () => {
    renderApp('/admin/companies', 'admin-a@reemlink.test');
    expect(screen.getByText('company-home')).toBeTruthy();
  });

  it('تنشئ شركة، وترفض المعرف المكرر', async () => {
    const input = { name: 'شركة الروضة', slug: 'al-rawda', superAdminName: 'أحمد حسن', superAdminEmail: 'admin@al-rawda.example' };
    await createPlatformCompany(input, 0);
    await expect(createPlatformCompany(input, 0)).rejects.toMatchObject({ code: 'slug-taken' });
  });

  it('تعرض مرحلة التنفيذ ثم النجاح', async () => {
    renderApp('/admin/companies/new');
    fill('اسم الشركة *', 'شركة الروضة');
    fill('المعرف الفريد للشركة *', 'al-rawda');
    fill('الاسم الكامل *', 'أحمد حسن');
    fill('البريد الإلكتروني *', 'admin@al-rawda.example');
    fireEvent.click(screen.getByRole('button', { name: 'إنشاء الشركة' }));
    expect(await screen.findByText('جارٍ إنشاء الشركة')).toBeTruthy();
    expect(await screen.findByText('تم إنشاء الشركة بنجاح', {}, { timeout: 4000 })).toBeTruthy();
  });

  it('لا توقف الشركة دون سبب، ثم توقفها وتعيد تفعيلها', async () => {
    renderApp('/admin/companies/cmp-1');
    fireEvent.click(await screen.findByRole('button', { name: 'إيقاف الشركة' }));
    const confirm = screen.getByRole('button', { name: 'تأكيد إيقاف الشركة' }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    fireEvent.blur(screen.getByLabelText('سبب الإيقاف *'));
    expect(screen.getByText('يرجى إدخال سبب واضح قبل المتابعة.')).toBeTruthy();
    fill('سبب الإيقاف *', 'طلب رسمي');
    fireEvent.click(confirm);
    expect(await screen.findByText('تم إيقاف الشركة بنجاح')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'إعادة تفعيل الشركة' }));
    fill('سبب إعادة التفعيل *', 'تم التحقق');
    fireEvent.click(screen.getByRole('button', { name: 'تأكيد إعادة التفعيل' }));
    expect(await screen.findByText('تمت إعادة تفعيل الشركة بنجاح')).toBeTruthy();
  });

  it('لا تتابع استعادة الوصول دون إقرار التحقق، ثم توثّقها بعد التأكيد', async () => {
    renderApp('/admin/companies/cmp-1/recovery');
    const next = (await screen.findByRole('button', { name: 'متابعة الاستعادة' })) as HTMLButtonElement;
    expect(next.disabled).toBe(true);
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(next);
    fireEvent.click(screen.getByRole('button', { name: 'تأكيد المتابعة' }));
    expect(await screen.findByText('تم توثيق إجراء المساعدة')).toBeTruthy();
  });
});
