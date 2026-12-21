import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminLayout } from '@/layouts/AdminLayout';
import { mockAdminSession } from '@/mocks/adminSessions.mock';
import { useAuthStore } from '@/store/authStore';
import { resetShareholdersMockState } from '../services/shareholdersApi.ts';
import { AdjustmentPage } from './AdjustmentPage.tsx';
import { DepositCapitalPage } from './DepositCapitalPage.tsx';
import { EditShareholderPage } from './EditShareholderPage.tsx';
import { ShareholderDetailsPage } from './ShareholderDetailsPage.tsx';
import { WalletDetailsPage } from './WalletDetailsPage.tsx';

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
            <Route path="shareholders/:shareholderId/edit" element={<EditShareholderPage />} />
            <Route path="shareholders/:shareholderId/deposit" element={<DepositCapitalPage />} />
            <Route path="shareholders/:shareholderId/adjustment" element={<AdjustmentPage />} />
            <Route
              path="shareholders/:shareholderId/wallets/:currency"
              element={<WalletDetailsPage />}
            />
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
    resetShareholdersMockState();
  });

  it('تعرض بيانات المساهم وبطاقة المحفظة وتبويب الطلبات مع رابط صفحة الطلبات', async () => {
    renderDetails('sh-2');
    expect((await screen.findAllByText('101000246')).length).toBeGreaterThan(0);
    const wallet = screen.getByRole('region', { name: 'محفظة الدولار الأمريكي (USD)' });
    expect(within(wallet).getByText('12,000.00')).toBeInTheDocument();
    expect(within(wallet).getByText('834.20')).toBeInTheDocument();
    expect(within(wallet).getByText('200.00')).toBeInTheDocument();
    expect(within(wallet).getByText('12,634.20')).toBeInTheDocument();

    // الطلبات المفتوحة فقط
    expect(screen.getByText('REQ-412')).toBeInTheDocument();
    expect(screen.queryByText('REQ-300')).toBeNull();
    expect(screen.getByRole('link', { name: 'معاينة الطلب' })).toBeInTheDocument();
  });

  it('التبديل إلى تبويب كشف الحساب يعرض الحركات ومعاينة ورقة A4 وتصدير PDF', async () => {
    renderDetails('sh-2');
    expect((await screen.findAllByText('101000246')).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('link', { name: 'فتح كشف الحساب التفصيلي' }));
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
    expect(screen.queryByRole('button', { name: 'إيداع رأس مال' })).toBeNull();
    unmount();

    renderDetails('unknown-id');
    expect(await screen.findByText('المساهم غير موجود')).toBeInTheDocument();
  });

  it('الفتح عبر ?tab=statement يفتح مباشرةً على تبويب كشف الحساب الخاص بالمساهم', async () => {
    renderDetails('sh-2', 'super-a@reemlink.test', '?tab=statement');
    expect((await screen.findAllByText('DEP-2026-000318')).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'تصدير PDF' })).toBeInTheDocument();
  });

  it('إيداع رأس مال يطلب تأكيدًا ثم يظهر في المحفظة وسجل حركاتها', async () => {
    renderDetails('sh-5');
    fireEvent.click(await screen.findByRole('button', { name: 'إيداع رأس مال' }));
    expect(await screen.findByText(/يوجد طلب زيادة رأس مال مفتوح/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('المبلغ'), { target: { value: '1500' } });
    fireEvent.click(screen.getByRole('button', { name: 'مراجعة وتأكيد الإيداع' }));
    const dialog = screen.getByRole('alertdialog');
    expect(within(dialog).getByText('1,500.00')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'تسجيل الإيداع' }));

    const wallet = await screen.findByRole('region', { name: 'محفظة الدولار الأمريكي (USD)' });
    expect(await within(wallet).findByText('61,500.00')).toBeInTheDocument();
    fireEvent.click(within(wallet).getByRole('link', { name: 'تفاصيل المحفظة' }));
    expect(await screen.findByText('سجل الحركات المالية للمحفظة')).toBeInTheDocument();
    // الإيداع الجديد يظهر، والإيداع الافتتاحي يبقى بقيمته الأصلية
    expect(screen.getAllByText('+1,500.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('+60,000.00').length).toBeGreaterThan(0);
  });

  it('تعديل البيانات: ينبّه عند تغيير الهاتف ويرفض رقم مساهم آخر', async () => {
    renderDetails('sh-2');
    fireEvent.click(await screen.findByRole('button', { name: 'تعديل البيانات' }));
    const phone = await screen.findByLabelText('رقم الهاتف');
    expect(screen.queryByText('تنبيه أمني عند تغيير رقم الهاتف')).toBeNull();
    fireEvent.change(phone, { target: { value: '944 100 012' } });
    expect(screen.getByText('تنبيه أمني عند تغيير رقم الهاتف')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'حفظ التعديلات' }));
    expect(await screen.findByText(/هذا الرقم مسجّل لمساهم آخر/)).toBeInTheDocument();
  });

  it('التسوية اليدوية: ترفض ما يتجاوز المتاح، ثم تسجّل قيدًا سالبًا بعد التأكيد', async () => {
    renderDetails('sh-2');
    fireEvent.click(await screen.findByRole('button', { name: 'تسوية مالية' }));
    const amount = await screen.findByLabelText('مبلغ التسوية (موجب أو سالب غير صفري)');
    fireEvent.change(screen.getByLabelText('سبب التسوية الإلزامي'), {
      target: { value: 'تصحيح رسوم تحويل' },
    });
    fireEvent.change(amount, { target: { value: '-800' } });
    fireEvent.click(screen.getByRole('button', { name: 'اعتماد قيد التسوية نهائيًا' }));
    expect(screen.getByText('المبلغ أكبر من الرصيد غير المحجوز في هذا الوعاء.')).toBeInTheDocument();

    fireEvent.change(amount, { target: { value: '-250' } });
    fireEvent.click(screen.getByRole('button', { name: 'اعتماد قيد التسوية نهائيًا' }));
    const dialog = screen.getByRole('alertdialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'اعتماد قيد التسوية نهائيًا' }));

    const wallet = await screen.findByRole('region', { name: 'محفظة الدولار الأمريكي (USD)' });
    expect(await within(wallet).findByText('584.20')).toBeInTheDocument();
  });
});
