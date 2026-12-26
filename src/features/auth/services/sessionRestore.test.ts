import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PERM } from '@/configs/permissions';
import { AUTH_STORAGE_KEY, useAuthStore } from '@/store/authStore';
import { refreshAdminSession } from './adminAuthService.ts';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: false } }));

const reply = (status: number, body: unknown) => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status })));
const profile = { id: 1, name: 'مدير', email: 'p@x.test', is_super_admin: false, is_platform_admin: true, permissions: [], tenant: null };

describe('بقاء الجلسة بعد تحديث الصفحة (API فعلي)', () => {
  beforeEach(() => {
    useAuthStore.getState().logout();
    useAuthStore.getState().login({ token: 'rl_1', role: 'admin', user: { name: 'قديم' }, permissions: [PERM.shareholdersView] });
  });

  it('تُستعاد من التبويب، ثم يصحّح الخادم الدور والصلاحيات', async () => {
    const saved = sessionStorage.getItem(AUTH_STORAGE_KEY)!;
    useAuthStore.setState({ token: null, role: null });
    sessionStorage.setItem(AUTH_STORAGE_KEY, saved);
    await useAuthStore.persist.rehydrate();
    expect(useAuthStore.getState().token).toBe('rl_1');

    reply(200, { data: profile });
    await refreshAdminSession();
    expect(useAuthStore.getState()).toMatchObject({ user: { roleLabel: 'مدير المنصة' }, permissions: [PERM.platformCompaniesView] });
  });

  it('جلسة ألغاها الخادم تُمسح، وخطأ الخادم لا يُخرج المستخدم', async () => {
    reply(500, {});
    await refreshAdminSession();
    expect(useAuthStore.getState().token).toBe('rl_1');
    reply(401, { code: 'UNAUTHENTICATED', message: '' });
    await refreshAdminSession();
    expect(useAuthStore.getState().token).toBeNull();
    expect(sessionStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
  });
});
