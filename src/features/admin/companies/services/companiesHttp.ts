import { apiRequest, toStamp } from '@/api';
import type {
  CompanyRequest, CompanyRequestsPageData, CompanyRequestStatus, CompanyStatusEvent, CreateCompanyInput,
  PlatformCompany, PlatformCompanyStatus, SuperAdminInvitation, SuperAdminInvitee, SuperAdminRecovery,
} from '../types/companies.types.ts';

/** الاتصال الفعلي (/platform/tenants، لمدير المنصة فقط) */

interface ApiStatusChange {
  to_status: PlatformCompanyStatus;
  reason: string;
  changed_by: { id: number; name: string } | null;
  changed_at: string;
}

interface ApiTenant {
  id: number;
  name: string;
  slug: string;
  status: PlatformCompanyStatus;
  shareholders_count: number;
  admins_count: number;
  counts_updated_at: string | null;
  created_at: string;
  status_history?: ApiStatusChange[];
}

const local = (iso: string) => toStamp(iso).replace(' ', 'T');

const toEvent = (e: ApiStatusChange): CompanyStatusEvent => ({
  action: e.to_status === 'suspended' ? 'suspended' : 'reactivated',
  statusAfter: e.to_status,
  at: local(e.changed_at),
  actor: e.changed_by?.name ?? '—',
  reason: e.reason,
});

export function toCompany(t: ApiTenant): PlatformCompany {
  return {
    id: String(t.id),
    name: t.name,
    slug: t.slug,
    // الخادم لا يرجع بيانات السوبر أدمن لمدير المنصة
    superAdminName: '',
    superAdminEmail: '',
    shareholdersCount: t.counts_updated_at ? t.shareholders_count : null,
    adminsCount: t.counts_updated_at ? t.admins_count : null,
    createdAt: local(t.created_at),
    updatedAt: t.counts_updated_at ? local(t.counts_updated_at) : null,
    status: t.status,
    history: (t.status_history ?? []).map(toEvent),
  };
}

/** كل الصفحات: البحث والتصفية والأعداد تُحسب في الشاشة */
export async function fetchTenants(): Promise<PlatformCompany[]> {
  const all: ApiTenant[] = [];
  for (let page = 1; ; page += 1) {
    const { data, meta } = await apiRequest<ApiTenant[]>('/platform/tenants', { query: { page, per_page: 100 } });
    all.push(...data);
    if (page >= (meta?.last_page ?? 1)) break;
  }
  return all.map(toCompany);
}

export async function fetchTenant(id: string): Promise<PlatformCompany> {
  const { data } = await apiRequest<ApiTenant>(`/platform/tenants/${encodeURIComponent(id)}`);
  return toCompany(data);
}

export async function changeTenantStatus(id: string, active: boolean, reason: string): Promise<PlatformCompany> {
  const { data } = await apiRequest<ApiTenant>(`/platform/tenants/${encodeURIComponent(id)}/${active ? 'activate' : 'suspend'}`, {
    method: 'POST',
    body: { reason: reason.trim() },
  });
  return toCompany(data);
}

interface ApiProvisioningRequest {
  id: number;
  name: string;
  slug: string;
  admin_name: string;
  admin_email: string;
  status: CompanyRequestStatus;
  error: { code: string; message: string } | null;
  tenant_id: number | null;
  requested_by: { id: number; name: string } | null;
  attempts: number;
  cancelled_reason: string | null;
  created_at: string;
  completed_at: string | null;
}

const REQUESTS = '/platform/tenants/provisioning-requests';
const requestUrl = (id: string) => `${REQUESTS}/${encodeURIComponent(id)}`;

const toRequest = (r: ApiProvisioningRequest): CompanyRequest => ({
  id: String(r.id),
  name: r.name,
  slug: r.slug,
  superAdminName: r.admin_name,
  superAdminEmail: r.admin_email,
  status: r.status,
  error: r.error,
  companyId: r.tenant_id === null ? null : String(r.tenant_id),
  requestedBy: r.requested_by?.name ?? null,
  attempts: r.attempts,
  cancelledReason: r.cancelled_reason,
  createdAt: local(r.created_at),
  completedAt: r.completed_at ? local(r.completed_at) : null,
});

/** 202: الخادم يحفظ الطلب وينفّذه في الخلفية. تكرار البيانات نفسها يعيد الطلب نفسه */
export async function postTenant(input: CreateCompanyInput): Promise<CompanyRequest> {
  const { data } = await apiRequest<ApiProvisioningRequest>('/platform/tenants', {
    method: 'POST',
    body: { name: input.name, slug: input.slug, admin_name: input.superAdminName, admin_email: input.superAdminEmail },
  });
  return toRequest(data);
}

export async function fetchRequests(status: string, page: number, perPage: number): Promise<CompanyRequestsPageData> {
  const { data, meta } = await apiRequest<ApiProvisioningRequest[]>(REQUESTS, { query: { status, page, per_page: perPage } });
  return { requests: data.map(toRequest), total: meta?.total ?? data.length, lastPage: Math.max(1, meta?.last_page ?? 1) };
}

export async function fetchRequest(id: string): Promise<CompanyRequest> {
  return toRequest((await apiRequest<ApiProvisioningRequest>(requestUrl(id))).data);
}

/** البريد يُرسل عند تصحيحه فقط */
export async function postRequestRetry(id: string, email?: string): Promise<CompanyRequest> {
  const { data } = await apiRequest<ApiProvisioningRequest>(`${requestUrl(id)}/retry`, { method: 'POST', body: email ? { admin_email: email } : {} });
  return toRequest(data);
}

export async function deleteRequest(id: string, reason: string): Promise<CompanyRequest> {
  return toRequest((await apiRequest<ApiProvisioningRequest>(requestUrl(id), { method: 'DELETE', body: { reason: reason.trim() } })).data);
}

export async function postSuperAdminInvitation(companyId: string, name: string, email: string): Promise<SuperAdminInvitation> {
  const { data } = await apiRequest<{ admin_name: string; admin_email: string; expires_at: string }>(`/platform/tenants/${encodeURIComponent(companyId)}/super-admin-invitation`, {
    method: 'POST',
    body: { ...(name && { admin_name: name }), ...(email && { admin_email: email }) },
  });
  return { name: data.admin_name, email: data.admin_email, expiresAt: local(data.expires_at) };
}

/** ينقل حساب السوبر أدمن نفسه إلى بريد جديد، ويلغي كلمة مروره وجلساته */
export async function postSuperAdminRecovery(companyId: string, newEmail: string, reason: string): Promise<SuperAdminRecovery> {
  const { data } = await apiRequest<{ admin_name: string; admin_email: string; reset_link_expires_at: string }>(`/platform/tenants/${encodeURIComponent(companyId)}/super-admin-recovery`, {
    method: 'POST',
    body: { new_email: newEmail, reason: reason.trim() },
  });
  return { name: data.admin_name, email: data.admin_email, linkExpiresAt: local(data.reset_link_expires_at) };
}

/** الخادم لا يعيد الدعوة مع الشركة: نأخذ المدعو من طلب إنشائها. null لشركة بلا طلب */
export async function fetchInvitee(companyId: string): Promise<SuperAdminInvitee | null> {
  for (let page = 1; ; page += 1) {
    const { requests, lastPage } = await fetchRequests('', page, 100);
    const found = requests.find((r) => r.companyId === companyId);
    if (found) return { name: found.superAdminName, email: found.superAdminEmail, fromRequest: true };
    if (page >= lastPage) return null;
  }
}
