import { describe, expect, it, vi } from 'vitest';
import { getPlatformCompanies } from './companiesApi.ts';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: false } }));
vi.mock('@/api', () => ({ apiRequest: async () => ({ data: { tenant: { id: 4, name: 'شركة النور' } } }) }));
vi.mock('@/features/admin/admins', () => ({
  getAdminsAndInvitations: async () => ({
    invitations: [],
    admins: [
      { id: '1', name: 'سامر', email: 'me@a.test', isSuperAdmin: true },
      { id: '2', name: 'رنا', email: 'rana@a.test', isSuperAdmin: false },
    ],
  }),
}));

describe('getPlatformCompanies (API فعلي)', () => {
  it('يعرض شركة الحساب من tenant مع عدد أدمنها، لا الأدمن كشركات', async () => {
    const data = await getPlatformCompanies();
    expect(data.totalCompanies).toBe(1);
    expect(data.companies[0]).toMatchObject({ id: '4', name: 'شركة النور', adminsCount: 2, superAdminEmail: 'me@a.test', shareholdersCount: null });
  });
});
