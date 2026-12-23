import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '@/store/authStore';
import { PlatformLoginPage } from './PlatformLoginPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

function renderLogin() {
  render(
    <MemoryRouter initialEntries={['/admin/platform/login']}>
      <Routes>
        <Route path="/admin/platform/login" element={<PlatformLoginPage />} />
        <Route path="/admin/companies" element={<p>companies-page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

function submit(email: string) {
  fireEvent.change(screen.getByLabelText('البريد الإلكتروني'), { target: { value: email } });
  fireEvent.change(screen.getByLabelText('كلمة المرور'), { target: { value: 'correct-pass1' } });
  fireEvent.click(screen.getByRole('button', { name: 'تسجيل الدخول' }));
}

describe('دخول مدير المنصة', () => {
  beforeEach(() => useAuthStore.getState().logout());

  it('يُدخل مدير المنصة إلى الشركات', async () => {
    renderLogin();
    submit('platform@reemlink.test');
    expect(await screen.findByText('companies-page')).toBeTruthy();
  });

  it('يرفض حساب أدمن شركة ولا يحفظ جلسته', async () => {
    renderLogin();
    submit('admin-a@reemlink.test');
    expect(await screen.findByText('البريد الإلكتروني أو كلمة المرور غير صحيحة.')).toBeTruthy();
    expect(useAuthStore.getState().token).toBeFalsy();
  });

  it('يعطّل زر الدخول بعد تجاوز المحاولات', async () => {
    renderLogin();
    submit('locked@reemlink.test');
    expect(await screen.findByText(/تم تجاوز عدد المحاولات/)).toBeTruthy();
    expect((screen.getByRole('button', { name: 'تسجيل الدخول' }) as HTMLButtonElement).disabled).toBe(true);
  });
});
