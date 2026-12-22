import { afterEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '@/store/authStore';
import { ApiError } from './ApiError.ts';
import { apiRequest } from './client.ts';

function mockFetch(status: number, body: unknown, headers: Record<string, string> = {}) {
  const fn = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status, headers }));
  vi.stubGlobal('fetch', fn);
  return fn;
}

afterEach(() => {
  vi.unstubAllGlobals();
  useAuthStore.setState({ token: null, role: null, user: null, permissions: [] });
});

describe('apiRequest', () => {
  it('يفك غلاف data/meta ويرسل Bearer للمسارات المحمية', async () => {
    useAuthStore.setState({ token: 'rl_abc' });
    const fn = mockFetch(200, { data: [{ id: 1 }], meta: { current_page: 1, per_page: 20, total: 1, last_page: 1 } });
    const res = await apiRequest<Array<{ id: number }>>('/admin/admins', { query: { per_page: 100, empty: '' } });
    expect(res.data).toEqual([{ id: 1 }]);
    expect(res.meta?.total).toBe(1);
    const [url, init] = fn.mock.calls[0];
    expect(url).toBe('/api/v1/admin/admins?per_page=100');
    expect((init as RequestInit).headers).toMatchObject({ Authorization: 'Bearer rl_abc' });
  });

  it('يحوّل خطأ الخادم إلى ApiError بالرمز والرسالة و Retry-After', async () => {
    mockFetch(429, { message: 'محاولات كثيرة', code: 'TOO_MANY_ATTEMPTS' }, { 'Retry-After': '60', 'X-Request-Id': 'req-1' });
    await expect(apiRequest('/admin/auth/login', { method: 'POST', body: {}, auth: false })).rejects.toMatchObject({
      status: 429,
      code: 'TOO_MANY_ATTEMPTS',
      message: 'محاولات كثيرة',
      retryAfter: 60,
      requestId: 'req-1',
    });
  });

  it('401 على طلب محمي يمسح الجلسة', async () => {
    useAuthStore.setState({ token: 'rl_old', role: 'admin' });
    mockFetch(401, { message: 'يجب تسجيل الدخول', code: 'UNAUTHENTICATED' });
    await expect(apiRequest('/admin/auth/me')).rejects.toBeInstanceOf(ApiError);
    expect(useAuthStore.getState().token).toBeNull();
  });

  it('انقطاع الشبكة يصير NETWORK_ERROR', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(apiRequest('/health', { auth: false })).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
  });
});
