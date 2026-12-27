import { beforeEach, describe, expect, it, vi } from 'vitest';
import { changeCompanyStatus, getPlatformCompanies, getPlatformCompany, recoverSuperAdmin } from './companiesApi.ts';
import { cancelCompanyRequest, createCompany, getCompanyRequests, getInvitee, inviteSuperAdmin, retryCompanyRequest } from './provisioningApi.ts';

const api = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: false } }));
vi.mock('@/api', async (original) => ({ ...(await original<typeof import('@/api')>()), apiRequest: api.request }));

const tenant = (id: number, status: 'active' | 'suspended') => ({
  id, name: `شركة ${id}`, slug: `company-${id}`, status, shareholders_count: 6, admins_count: 1,
  counts_updated_at: '2026-11-10T08:15:00Z', created_at: '2026-10-01T09:00:00Z',
});

describe('الشركات (API فعلي)', () => {
  beforeEach(() => api.request.mockReset());

  it('القائمة تجمع كل الصفحات وتحسب النشطة والموقوفة', async () => {
    api.request
      .mockResolvedValueOnce({ data: [tenant(2, 'suspended')], meta: { last_page: 2 } })
      .mockResolvedValueOnce({ data: [tenant(1, 'active')], meta: { last_page: 2 } });
    const data = await getPlatformCompanies();
    expect(data).toMatchObject({ totalCompanies: 2, activeCompanies: 1, suspendedCompanies: 1 });
    expect(data.companies[0]).toMatchObject({ id: '2', slug: 'company-2', shareholdersCount: 6, adminsCount: 1 });

    api.request.mockResolvedValueOnce({ data: { ...tenant(3, 'active'), counts_updated_at: null } });
    expect(await getPlatformCompany('3')).toMatchObject({ shareholdersCount: null, adminsCount: null, updatedAt: null });
    expect(api.request).toHaveBeenCalledWith('/platform/tenants', { query: { page: 2, per_page: 100 } });
  });

  it('التفاصيل تحوّل سجل الحالة، والإيقاف يرسل السبب', async () => {
    const history = [{ to_status: 'suspended', reason: 'مراجعة', changed_by: { id: 1, name: 'مدير' }, changed_at: '2026-11-10T08:30:00Z' }];
    api.request.mockResolvedValue({ data: { ...tenant(1, 'suspended'), status_history: history } });
    expect((await getPlatformCompany('1'))?.history[0]).toMatchObject({ action: 'suspended', actor: 'مدير', reason: 'مراجعة' });

    await changeCompanyStatus('1', 'suspended', '  مراجعة  ');
    expect(api.request).toHaveBeenLastCalledWith('/platform/tenants/1/suspend', { method: 'POST', body: { reason: 'مراجعة' } });
  });

  it('استعادة السوبر أدمن ترسل البريد الجديد والسبب وتقرأ صلاحية الرابط', async () => {
    api.request.mockResolvedValue({ data: { tenant_id: 4, admin_id: 9, admin_name: 'ليث حداد', admin_email: 'new@company-d.com', reset_link_expires_at: '2026-11-10T09:30:00Z' } });
    const moved = await recoverSuperAdmin('4', 'new@company-d.com', '  تحقق هاتفي  ');
    expect(moved).toMatchObject({ name: 'ليث حداد', email: 'new@company-d.com' });
    expect(moved.linkExpiresAt).toMatch(/^2026-11-10T\d\d:30$/);
    expect(api.request).toHaveBeenLastCalledWith('/platform/tenants/4/super-admin-recovery', { method: 'POST', body: { new_email: 'new@company-d.com', reason: 'تحقق هاتفي' } });
  });

  it('طلبات الإنشاء ودعوة السوبر أدمن ترسل ما يطلبه الخادم وتقرأ رده', async () => {
    const raw = {
      id: 12, name: 'شركة د', slug: 'company-d', admin_name: 'ليث حداد', admin_email: 'super-d@company-d.com', status: 'failed', step: 'super_admin_invitation',
      error: { code: 'EMAIL_TAKEN', message: 'مسجل' }, tenant_id: 4, requested_by: null, attempts: 1, cancelled_reason: null, created_at: '2026-11-10T08:30:00Z', completed_at: null,
    };
    api.request.mockResolvedValue({ data: raw });
    const created = await createCompany({ name: 'شركة د', slug: 'company-d', superAdminName: 'ليث حداد', superAdminEmail: 'super-d@company-d.com' });
    expect(created).toMatchObject({ id: '12', companyId: '4', superAdminEmail: 'super-d@company-d.com', requestedBy: null, error: { code: 'EMAIL_TAKEN' } });
    expect(api.request).toHaveBeenLastCalledWith('/platform/tenants', {
      method: 'POST', body: { name: 'شركة د', slug: 'company-d', admin_name: 'ليث حداد', admin_email: 'super-d@company-d.com' },
    });

    await retryCompanyRequest('12', 'laith@company-d.com');
    expect(api.request).toHaveBeenLastCalledWith('/platform/tenants/provisioning-requests/12/retry', { method: 'POST', body: { admin_email: 'laith@company-d.com' } });
    await cancelCompanyRequest('12', ' طلب مكرر ');
    expect(api.request).toHaveBeenLastCalledWith('/platform/tenants/provisioning-requests/12', { method: 'DELETE', body: { reason: 'طلب مكرر' } });

    api.request.mockResolvedValueOnce({ data: [raw], meta: { total: 21, last_page: 2 } });
    expect(await getCompanyRequests('failed', 1, 20)).toMatchObject({ total: 21, lastPage: 2 });
    expect(api.request).toHaveBeenLastCalledWith('/platform/tenants/provisioning-requests', { query: { status: 'failed', page: 1, per_page: 20 } });

    // المدعو يُستخرج من طلب الإنشاء ولو كان في صفحة لاحقة
    api.request.mockResolvedValueOnce({ data: [{ ...raw, tenant_id: 9 }], meta: { total: 101, last_page: 2 } });
    api.request.mockResolvedValueOnce({ data: [raw], meta: { total: 101, last_page: 2 } });
    expect(await getInvitee('4')).toEqual({ name: 'ليث حداد', email: 'super-d@company-d.com', fromRequest: true });

    api.request.mockResolvedValueOnce({ data: { admin_name: 'ليث حداد', admin_email: 'laith@company-d.com', expires_at: '2026-11-12T08:30:00Z' } });
    expect((await inviteSuperAdmin('4', '', 'laith@company-d.com')).email).toBe('laith@company-d.com');
    expect(api.request).toHaveBeenLastCalledWith('/platform/tenants/4/super-admin-invitation', { method: 'POST', body: { admin_email: 'laith@company-d.com' } });
  });
});
