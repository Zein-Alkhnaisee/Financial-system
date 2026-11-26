import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { COMPANY_ADMIN_PERMISSIONS, PERM } from '@/configs/permissions';
import { AdminLayout } from '@/layouts/AdminLayout';
import { mockAdminSession } from '@/mocks/adminSessions.mock';
import { useAuthStore } from '@/store/authStore';
import { CompaniesPage } from './CompaniesPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

function renderPlatformApp(email = 'platform@reemlink.test', startPath = '/admin/companies') {
  const session = mockAdminSession(email);
  useAuthStore.setState({
    token: session.token,
    role: 'admin',
    user: session.user,
    permissions: session.permissions,
  });

  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[startPath]}>
        <Routes>
          <Route path="/admin" element={<AdminLayout />}>
            <Route path="home" element={<div>company-home</div>} />
            <Route path="companies" element={<CompaniesPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('شاشة مدير المنصة: الشركات (/admin/companies)', () => {
  it('تعرض بطاقات الإحصاء والجدول وعزل قائمة مدير المنصة في الشريط الجانبي', async () => {
    renderPlatformApp('platform@reemlink.test', '/admin/home');

    // يُعاد توجيه مدير المنصة تلقائيًا إلى /admin/companies ولا يرى المساهمين أو لوحة الشركة
    expect(await screen.findByText('[شركة 1]')).toBeTruthy();
    expect(screen.getAllByText('إدارة المنصة').length).toBeGreaterThan(0);
    expect(screen.getByText('412')).toBeTruthy();
    expect(screen.getByText('23')).toBeTruthy();
    expect(screen.getByText('4 نشطة · 1 موقوفة')).toBeTruthy();
    expect(
      screen.getByText('مدير المنصة يرى الشركات فقط، ولا يرى مساهميها أو أرقامهم المالية.'),
    ).toBeTruthy();
    expect(screen.queryByText('توزيع الأرباح')).toBeNull();

    // البحث باسم الشركة
    fireEvent.change(screen.getByPlaceholderText('بحث باسم الشركة'), {
      target: { value: 'سلمى' },
    });
    expect(screen.getByText('[شركة 4]')).toBeTruthy();
    expect(screen.queryByText('[شركة 1]')).toBeNull();
  });

  it('تمنع أدمن الشركة العادي من فتح شاشة شركات المنصة', () => {
    useAuthStore.setState({
      token: 'mock-admin-token',
      role: 'admin',
      user: { name: 'سامر خليل', email: 'super-a@reemlink.test' },
      permissions: COMPANY_ADMIN_PERMISSIONS.filter((p) => p !== PERM.platformCompaniesView),
    });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <CompaniesPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.getByText('هذه الصفحة مخصصة لمدير المنصة فقط')).toBeTruthy();
  });
});
