import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/ui';
import { AdminLayout } from '@/layouts/AdminLayout';
import { resetTwoFactorMockState } from '@/features/auth/services/adminTwoFactorService';
import { mockAdminSession } from '@/mocks/adminSessions.mock';
import { useAuthStore } from '@/store/authStore';
import { resetSettingsMockState } from '../services/settingsApi.ts';
import { SettingsPage } from './SettingsPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

function renderSettings(options?: { email?: string; search?: string }) {
  const email = options?.email ?? 'super-a@reemlink.test';
  const session = mockAdminSession(email);
  useAuthStore.setState({
    token: session.token,
    role: 'admin',
    user: session.user,
    permissions: session.permissions,
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <ThemeProvider>
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={[`/admin/settings${options?.search ?? ''}`]}>
          <Routes>
            <Route path="/admin" element={<AdminLayout />}>
              <Route path="settings" element={<SettingsPage />} />
              <Route path="security" element={<p>admins-security-page</p>} />
              <Route path="login" element={<p>admin-login</p>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </ThemeProvider>,
  );
}

describe('SettingsPage', () => {
  beforeEach(() => {
    localStorage.clear();
    useAuthStore.getState().logout();
    resetSettingsMockState();
    resetTwoFactorMockState();
  });

  it('ينقل التحقق الثنائي من القائمة الجانبية إلى الإعدادات ويعرض إعدادات الشركة للسوبر أدمن', async () => {
    renderSettings();

    const sidebar = screen.getByRole('navigation', { name: 'القائمة الرئيسية' });
    expect(within(sidebar).getByRole('link', { name: 'الإعدادات' })).toBeInTheDocument();
    expect(within(sidebar).queryByRole('link', { name: 'التحقق الثنائي' })).toBeNull();

    expect(await screen.findByLabelText('مهلة سحب رأس المال (بالأيام)')).toHaveValue('30');
    expect(screen.getByLabelText('مهلة سداد طلب زيادة رأس المال (بالأيام)')).toHaveValue('7');
    expect(screen.getByLabelText('الحد الأدنى للسحب (USD)')).toHaveValue('100.00');
    expect(screen.getByText('دولار أمريكي')).toBeInTheDocument();
    expect(screen.getByText('لا تُوقَف')).toBeInTheDocument();
    expect(screen.getByText('4 أدمن نشطون · دعوتان بانتظار القبول')).toBeInTheDocument();
  });

  it('تغيير مهلة السحب يطلب تأكيدًا ثم يحفظ ويعرض إشعار نجاح', async () => {
    renderSettings();
    const graceInput = await screen.findByLabelText('مهلة سحب رأس المال (بالأيام)');
    fireEvent.change(graceInput, { target: { value: '45' } });
    fireEvent.click(screen.getByRole('button', { name: 'حفظ التغييرات' }));

    const dialog = screen.getByRole('alertdialog', { name: 'حفظ تغيير إعدادات السحب؟' });
    expect(within(dialog).getByText(/من 30 يومًا إلى 45 يومًا/)).toBeInTheDocument();
    expect(within(dialog).getByText('100.00')).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole('button', { name: 'تأكيد الحفظ' }));

    expect(await screen.findByText('تم حفظ إعدادات طلبات السحب بنجاح.')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText('مهلة سحب رأس المال (بالأيام)')).toHaveValue('45'));
  });

  it('معاينة خطأ الإدخال ترفض مهلة خارج النطاق دون فتح التأكيد', async () => {
    renderSettings();
    fireEvent.click(await screen.findByRole('button', { name: 'معاينة خطأ إدخال' }));
    expect(screen.getByText('أدخل عدد أيام صحيحًا بين 1 و 365.')).toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('إضافة عملة: يرفض التكرار ويعرض خطأ، ثم يضيف عملة جديدة بنجاح', async () => {
    renderSettings();
    fireEvent.click(await screen.findByRole('button', { name: '+ إضافة عملة' }));

    const dialog = screen.getByRole('dialog', { name: 'إضافة عملة جديدة' });
    fireEvent.change(within(dialog).getByLabelText('رمز العملة'), { target: { value: 'EUR' } });
    fireEvent.change(within(dialog).getByLabelText('اسم العملة'), { target: { value: 'يورو مكرر' } });
    fireEvent.change(within(dialog).getByLabelText('الوحدة'), { target: { value: 'يورو' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'إضافة العملة' }));

    expect(await within(dialog).findByText('هذه العملة موجودة مسبقًا في شركتك.')).toBeInTheDocument();

    fireEvent.change(within(dialog).getByLabelText('رمز العملة'), { target: { value: 'SAR' } });
    fireEvent.change(within(dialog).getByLabelText('اسم العملة'), { target: { value: 'ريال سعودي' } });
    fireEvent.change(within(dialog).getByLabelText('الوحدة'), { target: { value: 'ريال' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'إضافة العملة' }));

    expect(await screen.findByText('تمت إضافة عملة ريال سعودي بنجاح.')).toBeInTheDocument();
    expect(await screen.findByText('ريال سعودي')).toBeInTheDocument();
  });

  it('إيقاف عملة عليها أرصدة وحذف عملة بلا أرصدة', async () => {
    renderSettings();
    await screen.findByText('دولار أمريكي');

    const eurRow = screen.getByText('يورو', { selector: 'span.font-medium' }).closest('tr')!;
    expect(within(eurRow).queryByRole('button', { name: 'حذف' })).toBeNull();
    fireEvent.click(within(eurRow).getByRole('button', { name: 'إيقاف' }));

    const suspendDialog = screen.getByRole('alertdialog', { name: 'إيقاف يورو؟' });
    expect(within(suspendDialog).getByText('لا يمكن تسجيل إيداع جديد أو إضافة مساهم بهذه العملة.')).toBeInTheDocument();
    expect(within(suspendDialog).getByText('أرصدة المساهمين الحالية لا تتغير، وتبقى في كشوفهم.')).toBeInTheDocument();
    expect(within(suspendDialog).getByText('يمكنك إعادة تفعيلها في أي وقت.')).toBeInTheDocument();

    fireEvent.click(within(suspendDialog).getByRole('button', { name: 'إيقاف العملة' }));
    expect(await screen.findByText('تم إيقاف عملة يورو.')).toBeInTheDocument();

    const tryRow = screen.getByText('ليرة تركية', { selector: 'span.font-medium' }).closest('tr')!;
    fireEvent.click(within(tryRow).getByRole('button', { name: 'حذف' }));

    const deleteDialog = screen.getByRole('alertdialog', { name: 'حذف ليرة تركية؟' });
    fireEvent.click(within(deleteDialog).getByRole('button', { name: 'حذف العملة' }));
    expect(await screen.findByText('تم حذف عملة ليرة تركية.')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('ليرة تركية')).toBeNull());
  });

  it('الأدمن العادي لا يرى إعدادات الشركة ويدخل مباشرة لتبويب التحقق الثنائي ويمكنه تغيير المظهر', async () => {
    renderSettings({ email: 'limited@reemlink.test' });

    expect(screen.queryByRole('tab', { name: 'إعدادات الشركة' })).toBeNull();
    expect(screen.getByRole('tab', { name: 'التحقق الثنائي' })).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByRole('button', { name: 'تفعيل التحقق الثنائي' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'المظهر واللغة' }));
    const darkOption = screen.getByRole('radio', { name: /داكن/ });
    fireEvent.click(darkOption);
    expect(darkOption).toHaveAttribute('aria-checked', 'true');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('حالات المعاينة: التحميل والخطأ', async () => {
    const loadingView = renderSettings({ search: '?preview=loading' });
    expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();
    loadingView.unmount();

    renderSettings({ search: '?preview=error' });
    expect(await screen.findByText('تعذّر تحميل الإعدادات')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'إعادة المحاولة' })).toBeInTheDocument();
  });
});
