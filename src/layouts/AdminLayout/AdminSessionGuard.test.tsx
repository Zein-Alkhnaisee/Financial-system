import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { mockAdminSession } from '@/mocks/adminSessions.mock';
import { useAuthStore } from '@/store/authStore';
import { AdminSessionGuard } from './AdminSessionGuard.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

const MINUTE = 60_000;

function renderAs(email: string) {
  const s = mockAdminSession(email);
  useAuthStore.setState({ token: s.token, role: 'admin', user: s.user, permissions: s.permissions });
  render(
    <MemoryRouter initialEntries={['/admin/x']}>
      <Routes>
        <Route element={<AdminSessionGuard />}><Route path="/admin/x" element={<p>page</p>} /></Route>
        <Route path="/admin/session-expired" element={<p>expired</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => { sessionStorage.clear(); vi.useFakeTimers(); });
afterEach(() => vi.useRealTimers());

it('مدير المنصة: تنبيه عند الدقيقة 29 يمكن تمديده، وخروج عند الدقيقة 30', () => {
  renderAs('platform@reemlink.test');
  act(() => vi.advanceTimersByTime(28 * MINUTE));
  expect(screen.queryByRole('alertdialog')).toBeNull();
  act(() => vi.advanceTimersByTime(MINUTE));
  expect(screen.getByTestId('session-countdown').textContent).toBe('01:00');
  fireEvent.click(screen.getByRole('button', { name: 'متابعة الجلسة' }));
  expect(screen.queryByRole('alertdialog')).toBeNull();
  act(() => vi.advanceTimersByTime(30 * MINUTE));
  expect(screen.getByText('expired')).toBeTruthy();
});

it('السوبر أدمن: يبقى الخروج عند الدقيقة 15', () => {
  renderAs('super-a@reemlink.test');
  act(() => vi.advanceTimersByTime(15 * MINUTE));
  expect(screen.getByText('expired')).toBeTruthy();
});
