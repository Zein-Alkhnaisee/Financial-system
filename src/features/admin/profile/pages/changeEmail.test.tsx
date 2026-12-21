import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminSessionExpiredPage } from '@/features/auth';
import { mockAdminSession } from '@/mocks/adminSessions.mock';
import { useAuthStore } from '@/store/authStore';
import { ChangeEmailPage } from './ChangeEmailPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

const fill = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

function signIn() {
    const s = mockAdminSession('super-a@reemlink.test');
    useAuthStore.setState({ token: s.token, role: 'admin', user: s.user, permissions: s.permissions });
}

describe('ChangeEmailPage', () => {
    beforeEach(() => {
        useAuthStore.getState().logout();
        signIn();
        render(<MemoryRouter><ChangeEmailPage /></MemoryRouter>);
    });

    it('يغيّر البريد بعد كلمة المرور ورمز التحقق', async () => {
        fill('البريد الإلكتروني الجديد', 'new@reemlink.test');
        fill('كلمة المرور الحالية للتأكيد', 'secret-pass');
        click('إرسال رمز التحقق');
        await screen.findByRole('heading', { name: 'التحقق من البريد الجديد' });
        fill('رمز التحقق', '000000');
        click('تأكيد البريد الإلكتروني الجديد');
        await screen.findByText('رمز التحقق غير صحيح.');
        expect(useAuthStore.getState().user?.email).toBe('super-a@reemlink.test');
        fill('رمز التحقق', '724915');
        click('تأكيد البريد الإلكتروني الجديد');
        await screen.findByRole('heading', { name: 'تم تغيير البريد الإلكتروني بنجاح' });
        expect(useAuthStore.getState().user?.email).toBe('new@reemlink.test');
    });

    it('يرفض البريد المطابق للحالي وكلمة المرور الفارغة', () => {
        fill('البريد الإلكتروني الجديد', 'super-a@reemlink.test');
        click('إرسال رمز التحقق');
        expect(screen.getByText('البريد الجديد مطابق للبريد الحالي.')).toBeInTheDocument();
        expect(screen.getByText('أدخل كلمة المرور الحالية.')).toBeInTheDocument();
    });
});

describe('AdminSessionExpiredPage', () => {
    it('يعرض الحساب وينهي الجلسة', () => {
        signIn();
        render(
            <MemoryRouter initialEntries={[{ pathname: '/x', state: { name: 'سامر خليل', email: 'super-a@reemlink.test' } }]}>
                <Routes><Route path="/x" element={<AdminSessionExpiredPage />} /></Routes>
            </MemoryRouter>,
        );
        expect(screen.getByRole('heading', { name: 'انتهت صلاحية الجلسة' })).toBeInTheDocument();
        expect(screen.getByText('سامر خليل')).toBeInTheDocument();
        expect(useAuthStore.getState().token).toBeNull();
    });
});
