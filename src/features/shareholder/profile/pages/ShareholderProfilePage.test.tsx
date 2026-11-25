import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { changeLanguage } from '@/i18n';
import { useAuthStore } from '@/store/authStore';
import { ShareholderProfilePage } from './ShareholderProfilePage.tsx';

function renderProfile() {
  return render(
    <MemoryRouter initialEntries={['/app/profile']}>
      <Routes>
        <Route path="/app/login" element={<p>login-page</p>} />
        <Route path="/app/profile" element={<ShareholderProfilePage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('شاشة حسابي (/app/profile)', () => {
  beforeEach(async () => {
    await act(async () => {
      await changeLanguage('ar');
    });
    useAuthStore.getState().login({
      token: 'mock-shareholder-token',
      role: 'shareholder',
      user: {
        name: 'رنا الحسن',
        roleLabel: 'مساهم',
        accountNumber: '101000245',
        phone: '+963933765210',
      },
    });
  });

  afterEach(async () => {
    await act(async () => {
      await changeLanguage('ar');
    });
  });

  it('تعرض بطاقة هوية المساهم وتبدّل اللغة وتفتح تفاصيل التواصل', async () => {
    renderProfile();
    expect(screen.getByText('رنا الحسن')).toBeInTheDocument();
    expect(screen.getByText('101000245')).toBeInTheDocument();
    expect(screen.getByText('2024-06-01')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /تواصل مع الإدارة/ }));
    expect(screen.getByText('+963 11 000 0000')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /اللغة/ }));
    expect(await screen.findByRole('heading', { name: 'My Account' })).toBeInTheDocument();
  });

  it('تسجيل الخروج يفتح نافذة التأكيد ثم ينهي الجلسة ويحوّل إلى شاشة الدخول', () => {
    renderProfile();
    fireEvent.click(screen.getByRole('button', { name: 'تسجيل الخروج' }));

    const dialog = screen.getByRole('alertdialog', { name: 'تسجيل الخروج؟' });
    expect(within(dialog).getByText('للعودة تحتاج رمزًا جديدًا يصلك على واتساب.')).toBeInTheDocument();
    expect(useAuthStore.getState().token).not.toBeNull();

    fireEvent.click(within(dialog).getByRole('button', { name: 'تسجيل الخروج' }));
    expect(screen.getByText('login-page')).toBeInTheDocument();
    expect(useAuthStore.getState().token).toBeNull();
  });
});
