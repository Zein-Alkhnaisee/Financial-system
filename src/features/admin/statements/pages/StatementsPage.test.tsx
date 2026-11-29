import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockAdminSession } from '@/mocks/adminSessions.mock';
import { useAuthStore } from '@/store/authStore';
import { StatementsPage } from './StatementsPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

function renderPage(search = '', permissions?: string[]) {
  const s = mockAdminSession('super-a@reemlink.test');
  useAuthStore.setState({ token: s.token, role: 'admin', user: s.user, permissions: permissions ?? s.permissions });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/admin/statements${search}`]}>
        <Routes>
          <Route path="/admin/home" element={<p>admin-home</p>} />
          <Route path="/admin/statements" element={<StatementsPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

async function pickShareholder(query: string, name: string) {
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: query } });
  const option = await screen.findByRole('option', { name: new RegExp(name) });
  fireEvent.click(option);
}

function setRange(from: string, to: string) {
  fireEvent.change(screen.getByLabelText('من تاريخ'), { target: { value: from } });
  fireEvent.change(screen.getByLabelText('إلى تاريخ'), { target: { value: to } });
}

describe('StatementsPage', () => {
  beforeEach(() => {
    useAuthStore.getState().logout();
  });

  it('الحالة الأولى: لا مساهم، والملخص فارغ، وأزرار PDF والطباعة معطّلة', () => {
    renderPage();
    expect(screen.getByText('اختر مساهمًا')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'تحميل PDF' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'طباعة' })).toBeDisabled();
    expect(screen.getByText('تظهر بعد اختيار المساهم.')).toBeInTheDocument();
  });

  it('البحث بالاسم ثم اختيار مساهم بمحفظة واحدة يعرض ملخصًا بمبالغ نصية بعملة واحدة', async () => {
    renderPage();
    await pickShareholder('ر', 'رنا الحسن');
    expect(screen.getByText(/المحفظة الوحيدة لهذا المساهم/)).toBeInTheDocument();

    setRange('2026-06-01', '2026-11-19');
    const summary = screen.getByRole('region', { name: 'ملخص الكشف' });
    expect(await within(summary).findByText('8,610.85')).toBeInTheDocument();
    expect(within(summary).getByText('4,223.35')).toBeInTheDocument();
    expect(within(summary).getByText('12,834.20')).toBeInTheDocument();
    expect(within(summary).getByText('3')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'تحميل PDF' })).toBeEnabled();
  });

  it('البحث برقم الحساب أو الهاتف، وتغيير المساهم يعيد الاختيار', async () => {
    renderPage();
    await pickShareholder('٢٤٥', 'رنا الحسن');
    fireEvent.click(screen.getByRole('button', { name: 'تغيير' }));
    await pickShareholder('944 212', 'رامي الحسيني');
  });

  it('مساهم بأكثر من محفظة: يطلب اختيار العملة قبل عرض الكشف', async () => {
    renderPage();
    await pickShareholder('عمر', 'عمر الشامي');
    expect(screen.getByText(/لديه محفظتان/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'تحميل PDF' })).toBeDisabled();

    setRange('2025-01-01', '2026-11-19');
    fireEvent.change(screen.getByLabelText('عملة الكشف'), { target: { value: 'GOLD' } });
    const summary = screen.getByRole('region', { name: 'ملخص الكشف' });
    expect((await within(summary).findAllByText('135.50')).length).toBeGreaterThanOrEqual(2);
    expect(within(summary).getByText('2')).toBeInTheDocument();
    expect(within(summary).getByText('ذهب (غرام)')).toBeInTheDocument();
  });

  it('فترة بلا حركات: تنبيه معلوماتي والرصيدان متساويان', async () => {
    renderPage();
    await pickShareholder('رنا', 'رنا الحسن');
    setRange('2026-10-20', '2026-11-19');
    const summary = screen.getByRole('region', { name: 'ملخص الكشف' });
    expect((await screen.findAllByText('لا توجد حركات في هذه الفترة.')).length).toBeGreaterThanOrEqual(1);
    expect(within(summary).getAllByText('12,834.20')).toHaveLength(2);
  });

  it('فترة غير صالحة: رسالة خطأ على الحقل ولا يُجلب الكشف', async () => {
    renderPage();
    await pickShareholder('رنا', 'رنا الحسن');
    setRange('2026-11-19', '2026-06-01');
    expect(screen.getByText('تاريخ البداية يجب ألا يتجاوز تاريخ النهاية')).toBeInTheDocument();
    expect(screen.getByText('تحقّق من الفترة')).toBeInTheDocument();
  });

  it('?preview=loading يعرض هيكل التحميل، و?preview=error يعرض الخطأ مع إعادة المحاولة', async () => {
    renderPage('?preview=loading');
    expect(document.querySelector('[aria-busy="true"]')).toBeInTheDocument();
  });

  it('?preview=error: رسالة تعذّر التحضير وزر إعادة المحاولة', async () => {
    renderPage('?preview=error');
    expect(await screen.findByText('تعذّر تحضير الكشف')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'إعادة المحاولة' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'طباعة' })).toBeDisabled();
  });

  it('تحميل PDF: يُعلَن النجاح بعد اكتمال التصدير فقط', async () => {
    const createObjectURL = vi.fn(() => 'blob:mock');
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    renderPage();
    await pickShareholder('رنا', 'رنا الحسن');
    setRange('2026-06-01', '2026-11-19');
    await within(screen.getByRole('region', { name: 'ملخص الكشف' })).findByText('12,834.20');

    fireEvent.click(screen.getByRole('button', { name: 'تحميل PDF' }));
    expect(await screen.findByRole('button', { name: 'جارٍ التحضير…' })).toBeDisabled();
    expect(screen.queryByText(/تم تنزيل الملف/)).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByText(/تم تنزيل الملف: كشف-حساب-101000245-USD-2026-11-19\.pdf/)).toBeInTheDocument());
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(click).toHaveBeenCalledTimes(1);
  });

  it('الطباعة تستدعي window.print', async () => {
    const print = vi.fn();
    window.print = print;
    renderPage();
    await pickShareholder('رنا', 'رنا الحسن');
    setRange('2026-06-01', '2026-11-19');
    await within(screen.getByRole('region', { name: 'ملخص الكشف' })).findByText('12,834.20');
    fireEvent.click(screen.getByRole('button', { name: 'طباعة' }));
    expect(print).toHaveBeenCalledTimes(1);
  });

  it('بدون صلاحية statements.view تظهر رسالة المنع', () => {
    renderPage('', []);
    const alert = screen.getByText('لا تملك صلاحية كشف الحساب');
    expect(within(alert.closest('div')!.parentElement!).getByRole('button', { name: 'العودة للرئيسية' })).toBeInTheDocument();
  });
});
