import { describe, expect, it } from 'vitest';
import { PERM } from '@/configs/permissions';
import { sessionFromProfile } from './adminAuthService.ts';

type Profile = Parameters<typeof sessionFromProfile>[1];

const profile = (over: Partial<Profile>) =>
  ({ id: '1', name: 'سامر', email: 'a@b.test', permissions: [], is_super_admin: false, is_platform_admin: false, tenant: null, ...over }) as Profile;

describe('sessionFromProfile', () => {
  it('سوبر أدمن الخادم هو مدير المنصة: الشركات والأدمن والدعوات', () => {
    const s = sessionFromProfile('t', profile({ is_super_admin: true }));
    expect(s.permissions).toEqual([PERM.platformCompaniesView, PERM.invitesManage]);
    expect(s.user.roleLabel).toBe('مدير المنصة');
  });

  it('الأدمن العادي يأخذ مفاتيح الـ API كما هي', () => {
    const s = sessionFromProfile('t', profile({ permissions: [PERM.auditView] }));
    expect(s.permissions).toEqual([PERM.auditView]);
    expect(s.user.roleLabel).toBe('أدمن');
  });
});
