import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { COMPANY_ADMIN_PERMISSIONS, PERM, type Permission } from '@/configs/permissions';
import { useAuthStore } from '@/store/authStore';
import { AuditLogsPage } from './AuditLogsPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

function renderAuditLogs(
  permissions: Permission[] = COMPANY_ADMIN_PERMISSIONS,
  search = '',
) {
  useAuthStore.setState({
    token: 'mock-admin-token',
    role: 'admin',
    user: { name: 'سامر خليل', email: 'super-a@reemlink.test', roleLabel: 'سوبر أدمن' },
    permissions,
  });

  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[`/admin/audit-logs${search}`]}>
        <Routes>
          <Route path="/admin/audit-logs" element={<AuditLogsPage />} />
          <Route path="/admin/shareholders/:id" element={<div>ملف المساهم</div>} />
          <Route path="/admin/security/admins/:id" element={<div>ملف الأدمن</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('شاشة سجل التدقيق (/admin/audit-logs — F14)', () => {
  it('تعرض السجل للقراءة فقط وتفتح لوح تفاصيل العملية (قبل/بعد) عند الضغط على صف', async () => {
    renderAuditLogs();

    expect(
      screen.getByText(
        'كل عملية حساسة مسجّلة بمن نفّذها ومتى، والقيم قبل وبعد. السجل للقراءة فقط ولا يُعدَّل.',
      ),
    ).toBeTruthy();

    // التحقق من وجود صف تعديل رقم الهاتف (لينا يوسف)
    const targetRow = await screen.findByText('لينا يوسف');
    expect(screen.getByText(/\+5,000\.00/)).toBeTruthy();

    fireEvent.click(targetRow);

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('تعديل رقم هاتف')).toBeTruthy();
    expect(within(dialog).getByText(/AUD-2026-003287/)).toBeTruthy();
    expect(within(dialog).getByText('185.12.4.20')).toBeTruthy();
    expect(within(dialog).getByText('Reemlink Desktop 1.0.3 · Windows 11')).toBeTruthy();
    expect(within(dialog).getByText('+961 71 230 500')).toBeTruthy();
    expect(within(dialog).getByText('+961 71 230 554')).toBeTruthy();
    expect(within(dialog).getByText('تواصل صباحًا')).toBeTruthy();
    expect(within(dialog).getByText('تواصل صباحًا عبر واتساب')).toBeTruthy();
    expect(
      within(dialog).getByText('السجل للقراءة فقط ولا يمكن تعديله أو حذفه.'),
    ).toBeTruthy();

    // إغلاق اللوح عبر Escape
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('تُفلتر السجل حسب نوع العملية والبحث النصي', async () => {
    renderAuditLogs();
    await screen.findByText('لينا يوسف');

    fireEvent.change(screen.getByLabelText('العملية'), { target: { value: 'admin_suspend' } });
    expect(screen.getByText('ديما سليمان')).toBeTruthy();
    expect(screen.queryByText('لينا يوسف')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'مسح الفلاتر' }));
    expect(screen.getByText('لينا يوسف')).toBeTruthy();
  });

  it('تُفلتر السجل حسب المنفّذ ونوع الكيان', async () => {
    renderAuditLogs();
    await screen.findByText('لينا يوسف');
    fireEvent.change(screen.getByLabelText('منفّذ العملية'), { target: { value: 'رنا الحسن' } });
    expect(screen.queryByText('لينا يوسف')).toBeNull();
    expect(await screen.findByText('نور قاسم')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('نوع الكيان'), { target: { value: 'admin' } });
    expect(screen.queryByText('نور قاسم')).toBeNull();
  });

  it('تمنع الدخول لمن لا يملك صلاحية سجل التدقيق', () => {
    renderAuditLogs([PERM.shareholdersView]);
    expect(screen.getByText('ليس لديك صلاحية عرض سجل التدقيق')).toBeTruthy();
  });

  it('حالة التحميل (?preview=loading): تعرض هيكل الجدول مع بقاء الفلاتر', () => {
    renderAuditLogs(COMPANY_ADMIN_PERMISSIONS, '?preview=loading');
    expect(screen.getByRole('status', { name: 'جارٍ تحميل سجل التدقيق' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    expect(screen.getByPlaceholderText('بحث باسم المساهم أو الأدمن')).toBeTruthy();
  });

  it('حالة الخطأ (?preview=error): تعرض رسالة تعذّر التحميل مع رمز الدعم وزر إعادة المحاولة', async () => {
    renderAuditLogs(COMPANY_ADMIN_PERMISSIONS, '?preview=error');
    expect(await screen.findByText('تعذّر تحميل سجل التدقيق')).toBeTruthy();
    expect(screen.getByText('ERR-500-7F3A')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'إعادة المحاولة' })).toBeTruthy();
  });

  it('حالة لا نتائج (?preview=empty): تعرض بطاقة لا عمليات في هذه الفترة وزر مسح الفلاتر', async () => {
    renderAuditLogs(COMPANY_ADMIN_PERMISSIONS, '?preview=empty');
    expect(await screen.findByText('لا عمليات في هذه الفترة')).toBeTruthy();
    expect(screen.getByText('جرّب فترة أطول أو امسح فلتر العملية.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'مسح الفلاتر' })).toBeTruthy();
  });
});
