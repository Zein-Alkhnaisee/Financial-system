import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminLayout } from '@/layouts/AdminLayout';
import { mockAdminSession } from '@/mocks/adminSessions.mock';
import { resetTwoFactorMockState } from '@/features/auth/services/adminTwoFactorService';
import { useAuthStore } from '@/store/authStore';
import { ProfilePage } from './ProfilePage.tsx';
import { changePasswordSchema } from '../schemas/schemas.ts';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

function renderProfile(search = '', email = 'super-a@reemlink.test') {
    const s = mockAdminSession(email);
    useAuthStore.setState({ token: s.token, role: 'admin', user: s.user, permissions: s.permissions });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
        <QueryClientProvider client={client}>
            <MemoryRouter initialEntries={[`/admin/profile${search}`]}>
                <Routes>
                    <Route path="/admin/login" element={<p>admin-login</p>} />
                    <Route path="/admin" element={<AdminLayout />}>
                        <Route path="profile" element={<ProfilePage />} />
                    </Route>
                </Routes>
            </MemoryRouter>
        </QueryClientProvider>,
    );
}

const fill = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('changePasswordSchema', () => {
    const ok = { current: 'old-pass1', password: 'new-pass1', confirm: 'new-pass1' };
    it('يقبل بيانات صحيحة', () => expect(changePasswordSchema.safeParse(ok).success).toBe(true));
    it('يرفض كلمة ضعيفة', () => expect(changePasswordSchema.safeParse({ ...ok, password: 'abc', confirm: 'abc' }).success).toBe(false));
    it('يرفض عدم التطابق', () => expect(changePasswordSchema.safeParse({ ...ok, confirm: 'other-pass1' }).success).toBe(false));
    it('يرفض كلمة جديدة مطابقة للحالية', () => expect(changePasswordSchema.safeParse({ ...ok, current: 'new-pass1' }).success).toBe(false));
});

describe('ProfilePage', () => {
    beforeEach(() => {
        useAuthStore.getState().logout();
        resetTwoFactorMockState();
    });

    it('يعرض بيانات المستخدم من الـ store', () => {
        renderProfile();
        expect(screen.getByRole('heading', { name: 'سامر خليل' })).toBeInTheDocument();
        expect(screen.getByText('super-a@reemlink.test')).toBeInTheDocument();
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('?action=change-password يفتح النافذة تلقائيًا', () => {
        renderProfile('?action=change-password');
        expect(screen.getByRole('dialog', { name: 'تغيير كلمة المرور' })).toBeInTheDocument();
    });

    it('كلمة حالية خاطئة: رسالة الخطأ وتبقى الجلسة', async () => {
        renderProfile('?action=change-password');
        fill('كلمة المرور الحالية', 'wrong-password');
        fill('كلمة المرور الجديدة', 'new-pass1');
        fill('تأكيد كلمة المرور الجديدة', 'new-pass1');
        fireEvent.click(screen.getByRole('button', { name: 'حفظ كلمة المرور' }));
        expect(await screen.findByText('كلمة المرور الحالية غير صحيحة.')).toBeInTheDocument();
        expect(useAuthStore.getState().token).not.toBeNull();
    });

    it('نجاح: logout ثم التحويل لشاشة الدخول', async () => {
        renderProfile('?action=change-password');
        fill('كلمة المرور الحالية', 'old-pass1');
        fill('كلمة المرور الجديدة', 'new-pass1');
        fill('تأكيد كلمة المرور الجديدة', 'new-pass1');
        fireEvent.click(screen.getByRole('button', { name: 'حفظ كلمة المرور' }));
        await waitFor(() => expect(screen.getByText('admin-login')).toBeInTheDocument());
        expect(useAuthStore.getState().token).toBeNull();
    });

    it('زر تسجيل الخروج يفتح نافذة التأكيد الموجودة في الإطار', () => {
        renderProfile();
        fireEvent.click(screen.getAllByRole('button', { name: 'تسجيل الخروج' })[0]);
        expect(screen.getByRole('alertdialog', { name: 'تسجيل الخروج؟' })).toBeInTheDocument();
    });

    it('التحقق الثنائي: الحالة وعدد الأكواد المتبقية', async () => {
        renderProfile('', 'bound-admin@reemlink.test');
        expect(await screen.findByText('مفعّل')).toBeInTheDocument();
        expect(screen.getByText(/متبقي 7 أكواد احتياطية من 10/)).toBeInTheDocument();
    });

    it('توليد أكواد جديدة: كود خاطئ يُرفض، والصحيح يعرض 10 أكواد جديدة ثم يُغلق', async () => {
        renderProfile('', 'bound-admin@reemlink.test');
        fireEvent.click(await screen.findByRole('button', { name: 'توليد أكواد احتياطية جديدة' }));
        const dialog = screen.getByRole('dialog', { name: 'توليد أكواد احتياطية جديدة؟' });
        expect(within(dialog).getByText('تبطل كل الأكواد القديمة فور التوليد. أدخل كود تطبيق المصادقة للمتابعة.')).toBeInTheDocument();

        fireEvent.click(within(dialog).getByRole('button', { name: 'توليد' }));
        expect(within(dialog).getByText('الكود مكوّن من 6 أرقام.')).toBeInTheDocument();

        fireEvent.change(within(dialog).getByLabelText('الكود من تطبيق المصادقة'), { target: { value: '000000' } });
        fireEvent.click(within(dialog).getByRole('button', { name: 'توليد' }));
        expect(await within(dialog).findByText('الكود غير صحيح أو انتهت مدته.')).toBeInTheDocument();

        fireEvent.change(within(dialog).getByLabelText('الكود من تطبيق المصادقة'), { target: { value: '123456' } });
        fireEvent.click(within(dialog).getByRole('button', { name: 'توليد' }));
        const result = await screen.findByRole('dialog', { name: 'أكوادك الاحتياطية الجديدة' });
        expect(within(within(result).getByRole('list', { name: 'الأكواد الاحتياطية' })).getAllByRole('listitem')).toHaveLength(10);
        expect(await screen.findByText(/متبقي 10 أكواد احتياطية من 10/)).toBeInTheDocument();

        fireEvent.click(within(result).getByRole('button', { name: 'حفظتها' }));
        expect(screen.queryByRole('dialog')).toBeNull();
    });
});
