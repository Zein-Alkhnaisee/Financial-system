import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminLoginPage } from '@/features/auth';
import { loginAdmin } from '@/features/auth/services/adminAuthService';
import { resetTwoFactorMockState } from '@/features/auth/services/adminTwoFactorService';
import { resetAdminTwoFactor } from '@/features/admin/admins/services/adminsApi';
import { AdminLayout } from '@/layouts/AdminLayout';
import { mockAdminSession } from '@/mocks/adminSessions.mock';
import { useAuthStore } from '@/store/authStore';
import { TwoFactorPage } from './TwoFactorPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

const NEW_ADMIN = 'new-admin@reemlink.test';
const BOUND_ADMIN = 'bound-admin@reemlink.test';

function renderApp(path = '/admin/login') {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
        <QueryClientProvider client={client}>
            <MemoryRouter initialEntries={[path]}>
                <Routes>
                    <Route path="/admin/login" element={<AdminLoginPage />} />
                    <Route path="/admin" element={<AdminLayout />}>
                        <Route path="home" element={<p>admin-home</p>} />
                        <Route path="two-factor" element={<TwoFactorPage />} />
                    </Route>
                </Routes>
            </MemoryRouter>
        </QueryClientProvider>,
    );
}

function signInAs(email: string) {
    const s = mockAdminSession(email);
    useAuthStore.setState({ token: s.token, role: 'admin', user: s.user, permissions: s.permissions });
}

async function submitPassword(email: string) {
    fireEvent.change(screen.getByLabelText('البريد الإلكتروني'), { target: { value: email } });
    fireEvent.change(screen.getByLabelText('كلمة المرور'), { target: { value: 'correct-pass1' } });
    fireEvent.click(screen.getByRole('button', { name: 'دخول' }));
}

const codeField = (name = 'الكود المكوّن من 6 أرقام') => screen.getByLabelText(name);

/** يمر على معالج الربط كاملًا حتى تظهر حالة «مفعّل» */
async function completeSetup() {
    expect(await screen.findByRole('img', { name: 'رمز QR لربط تطبيق المصادقة' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'التالي' }));
    fireEvent.change(codeField(), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'تأكيد' }));
    expect(await screen.findByRole('heading', { name: 'احفظ أكوادك الاحتياطية' })).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('حفظتها في مكان آمن خارج هذا الجهاز'));
    fireEvent.click(screen.getByRole('button', { name: 'إنهاء' }));
    expect(await screen.findByText('مفعّل')).toBeInTheDocument();
}

function signOutAndLoginAgain(email: string) {
    cleanup();
    useAuthStore.getState().logout();
    renderApp();
    return submitPassword(email);
}

describe('التحقق الثنائي اختياري', () => {
    beforeEach(() => {
        cleanup();
        useAuthStore.getState().logout();
        resetTwoFactorMockState();
    });

    it('أول دخول بلا تحقق ثنائي: دخول مباشر إلى اللوحة مع توصية غير حاجبة', async () => {
        renderApp();
        await submitPassword(NEW_ADMIN);
        expect(await screen.findByText('admin-home')).toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: 'أدخل كود التحقق' })).toBeNull();
        const banner = await screen.findByText('فعّل التحقق الثنائي لحماية حسابك');
        expect(banner).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'فعّل الآن' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'لاحقًا' })).toBeInTheDocument();
        expect(screen.getByText('admin-home')).toBeInTheDocument();
    }, 15000);

    it('«لاحقًا» تغلق التوصية نهائيًا: لا تظهر في الدخول التالي ولا يُطلب كود', async () => {
        renderApp();
        await submitPassword(NEW_ADMIN);
        fireEvent.click(await screen.findByRole('button', { name: 'لاحقًا' }));
        await waitFor(() => expect(screen.queryByText('فعّل التحقق الثنائي لحماية حسابك')).toBeNull());
        expect(screen.getByText('admin-home')).toBeInTheDocument();

        await signOutAndLoginAgain(NEW_ADMIN);
        expect(await screen.findByText('admin-home')).toBeInTheDocument();
        expect(screen.queryByText('فعّل التحقق الثنائي لحماية حسابك')).toBeNull();
        expect(screen.queryByRole('heading', { name: 'أدخل كود التحقق' })).toBeNull();
    }, 20000);

    it('الإدخال متاح من القائمة الجانبية سواء كان التحقق مفعّلًا أم لا', async () => {
        signInAs(NEW_ADMIN);
        renderApp('/admin/two-factor');
        expect(await screen.findByText('التحقق الثنائي غير مفعّل. تدخل بالبريد وكلمة المرور فقط. فعّله ليُطلب كود من تطبيق المصادقة عند كل دخول.')).toBeInTheDocument();
        expect(screen.getAllByText('التحقق الثنائي').length).toBeGreaterThan(1);
        expect(screen.getByRole('button', { name: 'تفعيل التحقق الثنائي' })).toBeInTheDocument();
    });

    it('«فعّل الآن» من التوصية تفتح شاشة التحقق الثنائي وتبدأ الربط', async () => {
        renderApp();
        await submitPassword(NEW_ADMIN);
        fireEvent.click(await screen.findByRole('button', { name: 'فعّل الآن' }));
        expect(await screen.findByRole('img', { name: 'رمز QR لربط تطبيق المصادقة' })).toBeInTheDocument();
        expect(screen.queryByText('admin-home')).toBeNull();
    }, 15000);

    it('تفعيل من الإعدادات ثم دخول لاحق يتطلب كود التطبيق، ثم التعطيل يرجع الدخول المباشر', async () => {
        signInAs(NEW_ADMIN);
        renderApp('/admin/two-factor');
        fireEvent.click(await screen.findByRole('button', { name: 'تفعيل التحقق الثنائي' }));
        await completeSetup();
        expect(screen.getByText('تم تفعيل التحقق الثنائي. سيُطلب الكود عند دخولك القادم.')).toBeInTheDocument();
        expect(screen.getByText(/متبقي 10 أكواد احتياطية من 10/)).toBeInTheDocument();

        await signOutAndLoginAgain(NEW_ADMIN);
        expect(await screen.findByRole('heading', { name: 'أدخل كود التحقق' })).toBeInTheDocument();
        expect(useAuthStore.getState().token).toBeNull();

        cleanup();
        signInAs(NEW_ADMIN);
        renderApp('/admin/two-factor');
        fireEvent.click(await screen.findByRole('button', { name: 'تعطيل التحقق الثنائي' }));
        const dialog = screen.getByRole('dialog', { name: 'تعطيل التحقق الثنائي؟' });
        fireEvent.change(within(dialog).getByLabelText('الكود من تطبيق المصادقة'), { target: { value: '000000' } });
        fireEvent.click(within(dialog).getByRole('button', { name: 'تعطيل' }));
        expect(await within(dialog).findByText('الكود غير صحيح أو انتهت مدته.')).toBeInTheDocument();
        fireEvent.change(within(dialog).getByLabelText('الكود من تطبيق المصادقة'), { target: { value: '123456' } });
        fireEvent.click(within(dialog).getByRole('button', { name: 'تعطيل' }));
        expect(await screen.findByText('تم تعطيل التحقق الثنائي. تدخل الآن بكلمة المرور فقط.')).toBeInTheDocument();

        await signOutAndLoginAgain(NEW_ADMIN);
        expect(await screen.findByText('admin-home')).toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: 'أدخل كود التحقق' })).toBeNull();
        // التفعيل ثم التعطيل لا يعيدان توصية أول دخول
        expect(screen.queryByText('فعّل التحقق الثنائي لحماية حسابك')).toBeNull();
    }, 40000);

    it('حساب مفعّل مسبقًا: الدخول يتطلب الكود ولا تظهر توصية', async () => {
        const result = await loginAdmin(BOUND_ADMIN, 'correct-pass1');
        expect(result.status).toBe('two-factor-required');
    });

    it('إعادة تعيين أدمن مخوّل للتحقق الثنائي: دخول مباشر لاحقًا بلا ربط إجباري ولا توصية', async () => {
        expect((await loginAdmin('rana@example.com', 'correct-pass1')).status).toBe('two-factor-required');
        await resetAdminTwoFactor('adm-2');
        const after = await loginAdmin('rana@example.com', 'correct-pass1');
        expect(after).toMatchObject({ status: 'authenticated', showTwoFactorRecommendation: false });
        // السوبر أدمن يبقى محميًا من الإعادة كما كان
        await expect(resetAdminTwoFactor('adm-1')).rejects.toThrow();
        expect((await loginAdmin(BOUND_ADMIN, 'correct-pass1')).status).toBe('two-factor-required');
    });
});
