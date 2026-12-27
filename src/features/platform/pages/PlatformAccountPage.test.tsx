import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { expect, it } from 'vitest';
import { PlatformLayout } from '@/layouts/PlatformLayout';
import { mockAdminSession } from '@/mocks/adminSessions.mock';
import { useAuthStore } from '@/store/authStore';
import { PlatformAccountPage } from './PlatformAccountPage.tsx';

it('الملف الشخصي: يعرض البيانات، وزر الخروج يفتح نافذة التأكيد نفسها', () => {
  const { user, permissions } = mockAdminSession('platform@reemlink.test');
  useAuthStore.setState({ token: 't', role: 'admin', user, permissions });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/admin/platform/account']}>
        <Routes>
          <Route element={<PlatformLayout />}>
            <Route path="/admin/platform/account" element={<PlatformAccountPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );

  const page = within(screen.getByRole('main'));
  expect(page.getByText('platform@reemlink.test')).toBeTruthy();
  expect(page.getByText('مدير المنصة (Platform Admin)')).toBeTruthy();
  expect(page.getByText('30')).toBeTruthy();
  for (const nav of screen.getAllByRole('navigation', { name: 'القائمة الرئيسية' })) {
    expect(within(nav).getByRole('link', { current: 'page' }).textContent).toBe('الحساب الشخصي');
  }

  fireEvent.click(page.getByRole('button', { name: 'تسجيل الخروج' }));
  expect(within(screen.getByRole('alertdialog')).getByText('هل أنت متأكد من تسجيل الخروج من إدارة المنصة؟')).toBeTruthy();
});
