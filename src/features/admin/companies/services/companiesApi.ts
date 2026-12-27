import { env } from '@/configs/env';
import { ApiError } from '@/api';
import { MOCK_COMPANIES } from '../mocks/companies.mock.ts';
import { changeTenantStatus, fetchTenant, fetchTenants, postSuperAdminRecovery } from './companiesHttp.ts';
import type { CreateCompanyInput, PlatformCompaniesOverview, PlatformCompany, SuperAdminRecovery } from '../types/companies.types.ts';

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

/** خطأ تجريبي بشكل أخطاء الخادم نفسه */
export const mockError = (code: string, message: string, status = 422) => new ApiError({ status, code, message });

function overview(companies: PlatformCompany[], generatedAt: string): PlatformCompaniesOverview {
  const active = companies.filter((c) => c.status === 'active').length;
  return { totalCompanies: companies.length, activeCompanies: active, suspendedCompanies: companies.length - active, generatedAt, companies };
}

/** تاريخ «اليوم» المعروض بجانب آخر تحديث */
export const reportedDay = () => (env.useMocks ? REPORTED_AT : localNow()).slice(0, 10);

export async function getPlatformCompanies(preview?: string | null): Promise<PlatformCompaniesOverview> {
  if (!env.useMocks) return overview(await fetchTenants(), localNow());
  await wait();
  if (preview === 'error') throw new Error('Platform companies preview error');
  return overview(preview === 'empty' ? [] : structuredClone(store), REPORTED_AT);
}

export async function getPlatformCompany(id: string): Promise<PlatformCompany | null> {
  if (!env.useMocks) {
    try {
      return await fetchTenant(id);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  }
  await wait();
  return structuredClone(store.find((c) => c.id === id) ?? null);
}

/** للمحاكاة: شركات الذاكرة التي يقرؤها ويضيف إليها provisioningApi */
export const mockStore = {
  find: (match: (c: PlatformCompany) => boolean) => store.find(match),
  now: localNow,
  /** شركة جديدة بلا سوبر أدمن مفعّل، كما ينشئها الخادم */
  add(input: CreateCompanyInput): PlatformCompany {
    const now = localNow();
    const company: PlatformCompany = {
      ...input,
      id: `cmp-${store.length + 1}`,
      shareholdersCount: 0,
      adminsCount: 0,
      createdAt: now,
      updatedAt: now,
      status: 'active',
      history: [],
    };
    store = [company, ...store];
    return company;
  },
};

/** إيقاف الشركة أو إعادة تفعيلها، والسبب يُحفظ في سجل حالتها */
export async function changeCompanyStatus(id: string, action: 'suspended' | 'reactivated', reason: string): Promise<PlatformCompany> {
  if (!env.useMocks) return changeTenantStatus(id, action === 'reactivated', reason);
  await wait();
  const company = store.find((c) => c.id === id);
  if (!company || !reason.trim()) throw mockError('NOT_FOUND', 'الشركة غير موجودة', 404);
  const status = action === 'suspended' ? 'suspended' : 'active';
  company.status = status;
  company.history = [{ action, statusAfter: status, at: localNow(), actor: 'مدير المنصة', reason: reason.trim() }, ...company.history];
  return structuredClone(company);
}

/** نقل حساب السوبر أدمن إلى بريد جديد بعد تحقق موثوق. وضع المعاينة: سبب يبدأ بـ fail ← تعذّر */
export async function recoverSuperAdmin(id: string, newEmail: string, reason: string): Promise<SuperAdminRecovery> {
  if (!env.useMocks) return postSuperAdminRecovery(id, newEmail, reason);
  await wait();
  const company = store.find((c) => c.id === id);
  const email = newEmail.toLowerCase();
  if (!company) throw mockError('NOT_FOUND', 'الشركة غير موجودة', 404);
  if (company.status === 'suspended') throw mockError('TENANT_SUSPENDED_FOR_RECOVERY', 'الشركة موقوفة. أعد تفعيلها أولًا');
  if (!company.adminsCount) throw mockError('SUPER_ADMIN_NOT_FOUND', 'لا يوجد سوبر أدمن مفعّل لهذه الشركة');
  if (store.some((c) => c.superAdminEmail.toLowerCase() === email)) throw mockError('EMAIL_TAKEN', 'البريد الإلكتروني مسجل لحساب آخر');
  if (reason.trim().toLowerCase().startsWith('fail')) throw mockError('SERVER_ERROR', 'تعذر تنفيذ الإجراء', 500);
  company.superAdminEmail = email;
  const expires = new Date(Date.now() + 3600_000 - new Date().getTimezoneOffset() * 60_000);
  return { name: company.superAdminName, email, linkExpiresAt: expires.toISOString().slice(0, 16) };
}
