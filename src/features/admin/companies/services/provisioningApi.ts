import { env } from '@/configs/env';
import { mockError, mockStore } from './companiesApi.ts';
import { deleteRequest, fetchInvitee, fetchRequest, fetchRequests, postRequestRetry, postSuperAdminInvitation, postTenant } from './companiesHttp.ts';
import type { CompanyRequest, CompanyRequestsPageData, CompanyRequestStatus, CreateCompanyInput, SuperAdminInvitation, SuperAdminInvitee } from '../types/companies.types.ts';

/** طلبات إنشاء الشركات ودعوة السوبر أدمن. وضع المعاينة: بريد يبدأ بـ fail ← تفشل خطوة الدعوة */

export const REQUESTS_PER_PAGE = 20;
/** كل كم نسأل عن طلب لم ينتهِ */
export const POLL_MS = env.useMocks ? 1000 : 3000;
export const isRunning = (status?: CompanyRequestStatus) => status === 'queued' || status === 'provisioning';
/** الخادم يلغي طلبًا في الطابور، أو فاشلًا لم تُنشأ شركته */
export const isCancellable = (r: CompanyRequest) => r.status === 'queued' || (r.status === 'failed' && !r.companyId);

const wait = () => new Promise((r) => setTimeout(r, 160));
const emailTaken = () => mockError('EMAIL_TAKEN', 'البريد الإلكتروني مسجل لحساب آخر');

const seed = (id: number, name: string, slug: string, patch: Partial<CompanyRequest>): CompanyRequest => ({
  id: String(id), name, slug, superAdminName: 'سامر خليل', superAdminEmail: `super@${slug}.example`, status: 'completed', error: null,
  companyId: null, requestedBy: 'مدير المنصة', attempts: 1, cancelledReason: null, createdAt: '2026-12-22T10:00', completedAt: null, ...patch,
});
const seeds = () => [
  seed(3, 'شركة الضفاف', 'al-difaf', { status: 'failed', error: { code: 'SERVER_ERROR', message: 'تعذّر إنشاء قاعدة بيانات الشركة' } }),
  seed(2, 'شركة الأمان المكررة', 'al-aman-2', { status: 'cancelled', cancelledReason: 'طلب مكرر', createdAt: '2026-11-21T10:30' }),
  seed(1, 'شركة الأمان', 'al-aman', { companyId: 'cmp-1', createdAt: '2026-11-21T09:59', completedAt: '2026-11-21T10:00' }),
];
let requests = seeds();

export function resetProvisioningMock() {
  requests = seeds();
}

function mockRequest(id: string): CompanyRequest {
  const found = requests.find((r) => r.id === id);
  if (!found) throw mockError('NOT_FOUND', 'طلب الإنشاء غير موجود', 404);
  return found;
}

/** يتقدم الطلب خطوة مع كل قراءة، كأن الخادم ينفّذه */
function advance(r: CompanyRequest) {
  if (r.status === 'queued') {
    r.status = 'provisioning';
    r.attempts += 1;
  } else if (r.status === 'provisioning' && !r.companyId) {
    r.companyId = mockStore.add(r).id;
  } else if (r.status === 'provisioning') {
    const failed = r.superAdminEmail.startsWith('fail');
    r.status = failed ? 'failed' : 'completed';
    r.error = failed ? { code: 'EMAIL_TAKEN', message: 'البريد الإلكتروني مسجل لحساب آخر' } : null;
    r.completedAt = failed ? null : mockStore.now();
  }
}

export async function createCompany(input: CreateCompanyInput): Promise<CompanyRequest> {
  if (!env.useMocks) return postTenant(input);
  await wait();
  const superAdminEmail = input.superAdminEmail.toLowerCase();
  const open = requests.find((r) => r.slug === input.slug && (isRunning(r.status) || r.status === 'failed'));
  if (open && open.name === input.name && open.superAdminName === input.superAdminName && open.superAdminEmail === superAdminEmail) return structuredClone(open);
  if (open || mockStore.find((c) => c.slug === input.slug)) throw mockError('TENANT_SLUG_TAKEN', 'معرّف الشركة مستخدم');
  if (mockStore.find((c) => c.superAdminEmail.toLowerCase() === superAdminEmail)) throw emailTaken();
  const created = seed(requests.length + 1, input.name, input.slug, { ...input, superAdminEmail, status: 'queued', attempts: 0, createdAt: mockStore.now() });
  requests = [created, ...requests];
  return structuredClone(created);
}

export async function getCompanyRequests(status: CompanyRequestStatus | '', page: number): Promise<CompanyRequestsPageData> {
  if (!env.useMocks) return fetchRequests(status, page, REQUESTS_PER_PAGE);
  await wait();
  const matching = requests.filter((r) => !status || r.status === status);
  return {
    requests: structuredClone(matching.slice((page - 1) * REQUESTS_PER_PAGE, page * REQUESTS_PER_PAGE)),
    total: matching.length,
    lastPage: Math.max(1, Math.ceil(matching.length / REQUESTS_PER_PAGE)),
  };
}

export async function getCompanyRequest(id: string): Promise<CompanyRequest> {
  if (!env.useMocks) return fetchRequest(id);
  await wait();
  const request = mockRequest(id);
  advance(request);
  return structuredClone(request);
}

/** يستأنف الطلب الفاشل من خطوته، مع بريد مصحّح اختياريًا */
export async function retryCompanyRequest(id: string, correctedEmail?: string): Promise<CompanyRequest> {
  if (!env.useMocks) return postRequestRetry(id, correctedEmail);
  await wait();
  const request = mockRequest(id);
  if (request.status !== 'failed') throw mockError('PROVISIONING_NOT_FAILED', 'طلب الإنشاء ليس فاشلًا');
  Object.assign(request, { status: 'queued', error: null, attempts: 0, superAdminEmail: correctedEmail?.toLowerCase() ?? request.superAdminEmail });
  return structuredClone(request);
}

export async function cancelCompanyRequest(id: string, reason: string): Promise<CompanyRequest> {
  if (!env.useMocks) return deleteRequest(id, reason);
  await wait();
  const request = mockRequest(id);
  if (!isCancellable(request)) throw mockError('PROVISIONING_NOT_CANCELLABLE', 'لا يمكن إلغاء طلب الإنشاء');
  Object.assign(request, { status: 'cancelled', cancelledReason: reason.trim() });
  return structuredClone(request);
}

/** لشركة بلا سوبر أدمن مفعّل. يلغي الدعوة السابقة ويرسل جديدة صالحة 48 ساعة */
export async function inviteSuperAdmin(companyId: string, name: string, email: string): Promise<SuperAdminInvitation> {
  if (!env.useMocks) return postSuperAdminInvitation(companyId, name, email);
  await wait();
  const company = mockStore.find((c) => c.id === companyId);
  if (!company) throw mockError('NOT_FOUND', 'الشركة غير موجودة', 404);
  if (company.adminsCount) throw mockError('SUPER_ADMIN_EXISTS', 'للشركة سوبر أدمن بالفعل');
  if (email.startsWith('fail') || (email && mockStore.find((c) => c.id !== companyId && c.superAdminEmail.toLowerCase() === email.toLowerCase()))) throw emailTaken();
  if (name) company.superAdminName = name;
  if (email) company.superAdminEmail = email.toLowerCase();
  const expires = new Date(Date.now() + 48 * 3600_000 - new Date().getTimezoneOffset() * 60_000);
  return { name: company.superAdminName, email: company.superAdminEmail, expiresAt: expires.toISOString().slice(0, 16) };
}

export async function getInvitee(companyId: string): Promise<SuperAdminInvitee | null> {
  if (!env.useMocks) return fetchInvitee(companyId);
  await wait();
  const company = mockStore.find((c) => c.id === companyId);
  return company?.superAdminEmail ? { name: company.superAdminName, email: company.superAdminEmail, fromRequest: false } : null;
}
