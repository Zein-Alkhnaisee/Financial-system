import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '@/store/authStore';
import { markTwoFactorEnabled } from '../mocks/twoFactorAccount.mock.ts';
import { resetTwoFactorMockState } from '../services/adminTwoFactorService.ts';
import { AdminLoginPage } from './AdminLoginPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

function renderLogin() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/admin/login']}>
        <Routes>
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin/home" element={<p>admin-home</p>} />
          <Route path="/admin/companies" element={<p>platform-companies</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

async function submitPassword(email: string) {
  fireEvent.change(screen.getByLabelText('البريد الإلكتروني'), { target: { value: email } });
  fireEvent.change(screen.getByLabelText('كلمة المرور'), { target: { value: 'correct-pass1' } });
  fireEvent.click(screen.getByRole('button', { name: 'دخول' }));
}

const codeField = () => screen.getByLabelText('رمز تطبيق المصادقة');
const submitCode = (name = 'تأكيد الدخول') => fireEvent.click(screen.getByRole('button', { name }));

describe('دخول الأدمن مع التحقق الثنائي', () => {
  beforeEach(() => {
    useAuthStore.getState().logout();
    resetTwoFactorMockState();
  });

  it('مدير المنصة يدخل من الشاشة نفسها ويتحول إلى الشركات', async () => {
    renderLogin();
    await submitPassword('platform@reemlink.test');
    expect(await screen.findByText('platform-companies')).toBeInTheDocument();
  });

  it('كلمة المرور الصحيحة لا تصدر جلسة، بل تطلب كود التطبيق', async () => {
    renderLogin();
    await submitPassword('bound-admin@reemlink.test');
    expect(await screen.findByRole('heading', { name: 'التحقق بخطوتين' })).toBeInTheDocument();
    expect(screen.getByText('bound-admin@reemlink.test')).toBeInTheDocument();
    expect(useAuthStore.getState().token).toBeNull();
  });

  it('صيغة الكود خاطئة: رسالة تحقق بلا استدعاء للخدمة', async () => {
    renderLogin();
    await submitPassword('bound-admin@reemlink.test');
    await screen.findByRole('heading', { name: 'التحقق بخطوتين' });
    fireEvent.change(codeField(), { target: { value: '12ab' } });
    submitCode();
    expect(screen.getByText('الكود مكوّن من 6 أرقام.')).toBeInTheDocument();
  });

  it('كود خاطئ يعرض المحاولات المتبقية، والصحيح يدخل إلى الرئيسية', async () => {
    renderLogin();
    await submitPassword('bound-admin@reemlink.test');
    await screen.findByRole('heading', { name: 'التحقق بخطوتين' });

    fireEvent.change(codeField(), { target: { value: '000000' } });
    submitCode();
    expect(await screen.findByText(/الكود غير صحيح أو انتهت مدته\. تبقّت 4 محاولات\./)).toBeInTheDocument();
    expect(codeField()).toHaveAttribute('aria-invalid', 'true');

    fireEvent.change(codeField(), { target: { value: '123456' } });
    submitCode();
    await waitFor(() => expect(screen.getByText('admin-home')).toBeInTheDocument());
    expect(useAuthStore.getState().role).toBe('admin');
  });

  it('خمس محاولات خاطئة تقفل الدخول', async () => {
    renderLogin();
    await submitPassword('bound-admin@reemlink.test');
    await screen.findByRole('heading', { name: 'التحقق بخطوتين' });
    for (let i = 0; i < 5; i++) {
      fireEvent.change(codeField(), { target: { value: '000000' } });
      submitCode();
      await waitFor(() => expect(screen.getByRole('button', { name: 'تأكيد الدخول' })).toBeEnabled());
    }
    expect(await screen.findByText('محاولات كثيرة')).toBeInTheDocument();
    expect(useAuthStore.getState().token).toBeNull();
  }, 20000);

  it('كود احتياطي: يتحقق من الصيغة ثم يدخل، ويمكن الرجوع لتطبيق المصادقة', async () => {
    renderLogin();
    markTwoFactorEnabled('limited@reemlink.test');
    await submitPassword('limited@reemlink.test');
    await screen.findByRole('heading', { name: 'التحقق بخطوتين' });

    fireEvent.click(screen.getByRole('button', { name: 'استخدام رمز استرداد احتياطي' }));
    expect(screen.getByRole('heading', { name: 'كود احتياطي' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'تأكيد الدخول' }));
    expect(screen.getByText(/الكود الاحتياطي مكوّن من 8 أحرف/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'استخدام تطبيق المصادقة بدلًا من ذلك' }));
    expect(screen.getByRole('heading', { name: 'التحقق بخطوتين' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'استخدام رمز استرداد احتياطي' }));
    fireEvent.change(screen.getByLabelText('الكود الاحتياطي'), { target: { value: 'ZZZZ-ZZZZ' } });
    fireEvent.click(screen.getByRole('button', { name: 'تأكيد الدخول' }));
    expect(await screen.findByText(/الكود الاحتياطي غير صحيح أو مستخدم من قبل/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('الكود الاحتياطي'), { target: { value: '4fq7-k2mz' } });
    fireEvent.click(screen.getByRole('button', { name: 'تأكيد الدخول' }));
    await waitFor(() => expect(screen.getByText('admin-home')).toBeInTheDocument());
    expect(useAuthStore.getState().user?.name).toBe('رامي عيسى');
  });

  it('رجوع من شاشة الكود يعيد نموذج كلمة المرور', async () => {
    renderLogin();
    await submitPassword('bound-admin@reemlink.test');
    await screen.findByRole('heading', { name: 'التحقق بخطوتين' });
    fireEvent.click(screen.getByRole('button', { name: 'تبديل الحساب' }));
    expect(screen.getByRole('heading', { name: 'تسجيل الدخول' })).toBeInTheDocument();
  });

  it('حساب بلا تحقق ثنائي: دخول مباشر بكلمة المرور بلا أي كود ولا ربط إجباري', async () => {
    renderLogin();
    await submitPassword('new-admin@reemlink.test');
    await waitFor(() => expect(screen.getByText('admin-home')).toBeInTheDocument());
    expect(screen.queryByRole('heading', { name: 'التحقق بخطوتين' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'فعّل التحقق الثنائي' })).toBeNull();
    expect(useAuthStore.getState().token).not.toBeNull();
  });

  it.each(['limited@reemlink.test', 'admin-a@reemlink.test'])('%s بلا تحقق ثنائي محفوظ: دخول مباشر بلا كود', async (email) => {
    renderLogin();
    await submitPassword(email);
    await waitFor(() => expect(screen.getByText('admin-home')).toBeInTheDocument());
    expect(screen.queryByRole('heading', { name: 'التحقق بخطوتين' })).toBeNull();
    expect(useAuthStore.getState().token).not.toBeNull();
  });

  it('suspended: يبقى موقوفًا بلا جلسة وبلا شاشة كود', async () => {
    renderLogin();
    await submitPassword('suspended@reemlink.test');
    expect(await screen.findByText('حسابك موقوف')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'التحقق بخطوتين' })).toBeNull();
    expect(useAuthStore.getState().token).toBeNull();
  });

  it('حالة مفعّلة محفوظة لحساب بعينه تُحترم ولا تمس حسابًا آخر', async () => {
    markTwoFactorEnabled('super-a@reemlink.test');
    renderLogin();
    await submitPassword('super-a@reemlink.test');
    expect(await screen.findByRole('heading', { name: 'التحقق بخطوتين' })).toBeInTheDocument();
    expect(useAuthStore.getState().token).toBeNull();
  });

  it('الدور والصلاحيات تبقى كما هي بعد دخول حساب مفعّل', async () => {
    markTwoFactorEnabled('limited@reemlink.test');
    renderLogin();
    await submitPassword('limited@reemlink.test');
    await screen.findByRole('heading', { name: 'التحقق بخطوتين' });
    fireEvent.change(codeField(), { target: { value: '123456' } });
    submitCode();
    await waitFor(() => expect(screen.getByText('admin-home')).toBeInTheDocument());
    expect(useAuthStore.getState().user?.roleLabel).toBe('أدمن');
    expect(useAuthStore.getState().permissions).toHaveLength(3);
  });
});
