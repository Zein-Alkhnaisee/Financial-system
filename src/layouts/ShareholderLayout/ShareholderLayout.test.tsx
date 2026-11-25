import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '@/store/authStore';
import { ShareholderLayout } from './ShareholderLayout.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

function renderLayout() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/app/wallet']}>
        <Routes>
          <Route path="/app/login" element={<p>login-page</p>} />
          <Route path="/app" element={<ShareholderLayout />}>
            <Route path="wallet" element={<p>wallet-page</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
const advance = (s: number) => act(() => void vi.advanceTimersByTime(s * 1000));

describe('إطار المساهم وانتهاء الجلسة', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useAuthStore.getState().login({ token: 't', role: 'shareholder', user: { name: 'رنا الحسن' } });
  });
  afterEach(() => vi.useRealTimers());

  it('نافذة التنبيه بعد 14:15 ثم «متابعة» تغلقها', () => {
    renderLayout();
    expect(screen.queryByRole('alertdialog')).toBeNull();
    advance(856);
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'متابعة الجلسة' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('انتهاء العدّاد يخرج ويحوّل لشاشة الدخول', () => {
    renderLayout();
    advance(905);
    expect(screen.getByText('login-page')).toBeInTheDocument();
    expect(useAuthStore.getState().token).toBeNull();
  });

  it('«تسجيل الخروج» من النافذة يخرج فورًا', () => {
    renderLayout();
    advance(856);
    fireEvent.click(screen.getByRole('button', { name: 'تسجيل الخروج' }));
    expect(screen.getByText('login-page')).toBeInTheDocument();
  });

  it('الشريط العلوي: التبويبات وزر العين يبدّل الإخفاء', () => {
    renderLayout();
    expect(screen.getByRole('link', { name: /المحفظة/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /الحركات/ })).toBeInTheDocument();
    const eye = screen.getByRole('button', { name: 'إخفاء الأرصدة' });
    fireEvent.click(eye);
    expect(screen.getByRole('button', { name: 'إظهار الأرصدة' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('عدّاد النافذة بالثواني', () => {
    renderLayout();
    advance(856);
    expect(Number(screen.getByTestId('session-countdown').textContent)).toBeLessThanOrEqual(45);
  });

  it('تسجيل الخروج من قائمة الحساب يطلب تأكيدًا قبل إنهاء الجلسة', () => {
    renderLayout();
    fireEvent.click(screen.getByRole('button', { name: 'قائمة الحساب' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'تسجيل خروج' }));
    expect(screen.getByRole('alertdialog', { name: 'تسجيل الخروج؟' })).toBeInTheDocument();
    expect(useAuthStore.getState().token).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'تسجيل الخروج' }));
    expect(screen.getByText('login-page')).toBeInTheDocument();
    expect(useAuthStore.getState().token).toBeNull();
  });
});
