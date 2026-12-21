import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { COMPANY_ADMIN_PERMISSIONS } from '@/configs/permissions';
import { useAuthStore } from '@/store/authStore';
import { AuditLogDetailsPage } from './AuditLogDetailsPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

function renderDetails(id: string, permissions = COMPANY_ADMIN_PERMISSIONS) {
  useAuthStore.setState({
    token: 't',
    role: 'admin',
    user: { name: 'سامر خليل', email: 'super-a@reemlink.test', roleLabel: 'سوبر أدمن' },
    permissions,
  });
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[`/admin/audit-logs/${id}`]}>
        <Routes>
          <Route path="/admin/audit-logs/:entryId" element={<AuditLogDetailsPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('تفاصيل حدث التدقيق (06.01)', () => {
  it('يعرض القيم السابقة والمحدّثة وبيانات العملية', async () => {
    renderDetails('aud-3290');
    expect(await screen.findByText('القيم السابقة')).toBeInTheDocument();
    expect(screen.getByText('القيم المحدّثة')).toBeInTheDocument();
    expect(screen.getByText('عنوان IP')).toBeInTheDocument();
  });

  it('حدث غير موجود', async () => {
    renderDetails('nope');
    expect(await screen.findByText('الحدث غير موجود')).toBeInTheDocument();
  });

  it('بدون صلاحية التدقيق يظهر المنع', () => {
    renderDetails('aud-3290', []);
    expect(screen.getByText('ليس لديك صلاحية عرض سجل التدقيق')).toBeInTheDocument();
  });
});
