import { apiRequest } from '@/api';
import { getAdminsAndInvitations } from '@/features/admin/admins';
import { env } from '@/configs/env';
import { MOCK_COMPANIES } from '../mocks/companies.mock.ts';
import type { CreateCompanyInput, PlatformCompaniesOverview, PlatformCompany } from '../types/companies.types.ts';

/** وقت آخر تحديث للبيانات التجريبية */
export const REPORTED_AT = '2026-12-23T09:42';

const wait = (ms = 160) => new Promise((r) => setTimeout(r, ms));

/** نسخة قابلة للتعديل في الذاكرة */
let store = structuredClone(MOCK_COMPANIES);

export function resetCompaniesMock() {
  store = structuredClone(MOCK_COMPANIES);
}

/** الوقت المحلي بصيغة YYYY-MM-DDTHH:mm */
const localNow = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);

export class CompanyError extends Error {
  constructor(public code: 'slug-taken' | 'email-taken' | 'failed') {
    super(code);
  }
}

/**
 * مع الـ API الفعلي لا endpoint لقائمة الشركات. المتاح شركة الحساب الداخل فقط:
 * رقمها واسمها من `tenant` في /admin/auth/me، وأدمنها من /admin/admins.
 */
async function ownCompany(): Promise<PlatformCompaniesOverview> {
  const [{ data: me }, { admins }] = await Promise.all([
    apiRequest<{ tenant: { id: number; name: string } | null }>('/admin/auth/me'),
    getAdminsAndInvitations(),
  ]);
  const owner = admins.find((a) => a.isSuperAdmin);
  const companies: PlatformCompany[] = me.tenant
    ? [{
        id: String(me.tenant.id),
        name: me.tenant.name,
        slug: String(me.tenant.id),
        superAdminName: owner?.name ?? '',
        superAdminEmail: owner?.email ?? '',
        shareholdersCount: null,
        adminsCount: admins.length,
        createdAt: '',
        updatedAt: '',
        // الشركة الموقوفة لا يدخل أدمنها أصلًا (TENANT_SUSPENDED)
        status: 'active',
        history: [],
      }]
    : [];
  return { totalCompanies: companies.length, activeCompanies: companies.length, suspendedCompanies: 0, generatedAt: localNow(), companies };
}

/** لا يوجد في الـ API أي endpoint للشركات بعد (TODO) */
function requireMock() {
  if (!env.useMocks) throw new Error('companies API غير موصول بعد');
}

export async function getPlatformCompanies(preview?: string | null): Promise<PlatformCompaniesOverview> {
  if (!env.useMocks) return ownCompany();
  await wait();
  if (preview === 'error') throw new Error('Platform companies preview error');
  const companies = preview === 'empty' ? [] : structuredClone(store);
  const active = companies.filter((c) => c.status === 'active').length;
  return { totalCompanies: companies.length, activeCompanies: active, suspendedCompanies: companies.length - active, generatedAt: REPORTED_AT, companies };
}

export async function getPlatformCompany(id: string): Promise<PlatformCompany | null> {
  requireMock();
  await wait();
  return structuredClone(store.find((c) => c.id === id) ?? null);
}

/**
 * وضع المعاينة: معرف أو بريد مستخدم ← خطأ على الحقل، وبريد يبدأ بـ fail ← تعذّر الإنشاء.
 */
export async function createPlatformCompany(input: CreateCompanyInput, delay = 1800): Promise<PlatformCompany> {
  requireMock();
  await wait(delay);
  const email = input.superAdminEmail.toLowerCase();
  if (store.some((c) => c.slug === input.slug)) throw new CompanyError('slug-taken');
  if (store.some((c) => c.superAdminEmail.toLowerCase() === email)) throw new CompanyError('email-taken');
  if (email.startsWith('fail')) throw new CompanyError('failed');
  const now = localNow();
  const company: PlatformCompany = {
    ...input,
    id: `cmp-${store.length + 1}`,
    shareholdersCount: 0,
    adminsCount: 1,
    createdAt: now,
    updatedAt: now,
    status: 'active',
    history: [{ action: 'created', statusAfter: 'active', at: now, actor: 'مدير المنصة', reason: 'تهيئة الشركة بنجاح.' }],
  };
  store = [company, ...store];
  return structuredClone(company);
}

/** إيقاف الشركة أو إعادة تفعيلها، والسبب يُحفظ في سجل حالتها */
export async function changeCompanyStatus(id: string, action: 'suspended' | 'reactivated', reason: string): Promise<PlatformCompany> {
  requireMock();
  await wait();
  const company = store.find((c) => c.id === id);
  if (!company || !reason.trim()) throw new CompanyError('failed');
  const status = action === 'suspended' ? 'suspended' : 'active';
  company.status = status;
  company.history = [{ action, statusAfter: status, at: localNow(), actor: 'مدير المنصة', reason: reason.trim() }, ...company.history];
  return structuredClone(company);
}

/** توثيق مساعدة استعادة وصول السوبر أدمن. وضع المعاينة: ملاحظة تبدأ بـ fail ← تعذّر */
export async function requestAccessRecovery(id: string, notes: string): Promise<void> {
  requireMock();
  await wait();
  if (!store.some((c) => c.id === id) || notes.trim().toLowerCase().startsWith('fail')) throw new CompanyError('failed');
}
