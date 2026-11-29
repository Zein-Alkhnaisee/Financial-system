import { act, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '@/store/authStore';
import { ForbiddenState, NotFoundPage } from './ErrorStates.tsx';
import { OfflineBanner } from './OfflineBanner.tsx';

function renderAt(path: string, element: React.ReactNode, client = new QueryClient()) {
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/admin/home" element={<p>admin-home</p>} />
          <Route path="/admin/*" element={element} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Shared error states', () => {
  afterEach(() => {
    useAuthStore.getState().logout();
    vi.restoreAllMocks();
  });

  it('404: مسار غير معروف يعرض الرمز وزر الرجوع للرئيسية', () => {
    useAuthStore.setState({ token: 't', role: 'admin' });
    renderAt('/admin/unknown-page', <NotFoundPage />);
    expect(screen.getByText('404')).toBeInTheDocument();
    expect(screen.getByText('لم نجد هذه الصفحة')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'العودة للرئيسية' }));
    expect(screen.getByText('admin-home')).toBeInTheDocument();
  });

  it('403: يعرض العنوان المخصّص', () => {
    useAuthStore.setState({ token: 't', role: 'admin' });
    renderAt('/admin/x', <ForbiddenState title="للسوبر أدمن فقط" />);
    expect(screen.getByText('403')).toBeInTheDocument();
    expect(screen.getByText('للسوبر أدمن فقط')).toBeInTheDocument();
  });

  it('انقطاع الاتصال: تنبيه بوقت آخر تحديث، وإعادة المحاولة تعيد جلب البيانات', () => {
    const client = new QueryClient();
    const refetch = vi.spyOn(client, 'refetchQueries').mockResolvedValue(undefined);
    renderAt('/admin/x', <OfflineBanner />, client);
    expect(screen.queryByText('لا يوجد اتصال بالخادم')).not.toBeInTheDocument();

    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    act(() => {
      window.dispatchEvent(new Event('offline'));
    });
    expect(screen.getByText('لا يوجد اتصال بالخادم')).toBeInTheDocument();
    expect(screen.getByText(/البيانات المعروضة من آخر تحديث الساعة \d{2}:\d{2}/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'إعادة المحاولة' }));
    expect(refetch).toHaveBeenCalledWith({ type: 'active' });

    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    expect(screen.queryByText('لا يوجد اتصال بالخادم')).not.toBeInTheDocument();
  });
});
