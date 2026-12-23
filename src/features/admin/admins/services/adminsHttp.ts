import { ApiError, apiRequest, toDateOnly, toE164, toStamp } from '@/api';
import type { Permission } from '@/configs/permissions';
import type {
  AdminDetails,
  AdminInvitation,
  AdminInvitationStatus,
  AdminMember,
  AdminsInvitationsData,
  InviteAdminInput,
  InviteAdminResult,
} from '../types/admins.types.ts';

/** الاتصال الفعلي بالـ API (يُستدعى من adminsApi عندما VITE_USE_MOCKS=false) */

interface ApiAdminListItem {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  is_super_admin: boolean;
  is_active: boolean;
  permissions: string[];
  last_login_at: string | null;
  created_at: string;
}

interface ApiAdminRef { id: number; name: string }

interface ApiInvitation {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  permissions: string[];
  status: string;
  expires_at: string;
  invited_by: ApiAdminRef;
  sent_count: number;
  created_at: string;
  invite_url?: string;
}

interface ApiAdminDetails extends ApiAdminListItem {
  permissions_updated_at: string | null;
  permissions_updated_by: ApiAdminRef | null;
  invited_by: ApiAdminRef | null;
  active_sessions: number;
  suspended_at: string | null;
  suspended_by: ApiAdminRef | null;
  stats: {
    shareholders_created: number;
    deposits_count: number;
    last_deposit_at: string | null;
    deposits_total: Record<string, string>;
  };
}

/** أخطاء الخادم المرتبطة بحقل البريد تظهر تحته بدل أعلى الصفحة */
const EMAIL_CODES = new Set(['EMAIL_TAKEN', 'INVITATION_EXISTS']);

export function toAdminMember(a: ApiAdminListItem): AdminMember {
  return {
    id: String(a.id),
    name: a.name,
    email: a.email,
    isSuperAdmin: a.is_super_admin,
    permissions: a.permissions as Permission[],
    lastLoginAt: a.last_login_at ? toStamp(a.last_login_at) : null,
    status: a.is_active ? 'active' : 'suspended',
    // الخادم لا يدعم التحقق الثنائي بعد
    twoFactorEnabled: false,
    joinedAt: toDateOnly(a.created_at),
  };
}

function toInvitationStatus(status: string): AdminInvitationStatus | null {
  if (status === 'pending' || status === 'expired') return status;
  if (status === 'cancelled') return 'canceled';
  // المقبولة صارت حسابات في قائمة الأدمن
  return null;
}

export function toInvitation(i: ApiInvitation): AdminInvitation {
  return {
    id: String(i.id),
    name: i.name,
    email: i.email,
    phone: i.phone ?? undefined,
    permissions: i.permissions as Permission[],
    sentAt: toStamp(i.created_at),
    expiresAt: toStamp(i.expires_at),
    status: toInvitationStatus(i.status) ?? 'expired',
  };
}

function rethrowEmailError(error: unknown): never {
  if (error instanceof ApiError && EMAIL_CODES.has(error.code)) {
    const field = new Error(error.message) as Error & { field?: 'email' };
    field.field = 'email';
    throw field;
  }
  throw error;
}

export async function fetchAdminsAndInvitations(): Promise<AdminsInvitationsData> {
  const [admins, invitations] = await Promise.all([
    apiRequest<ApiAdminListItem[]>('/admin/admins', { query: { per_page: 100 } }),
    // الدعوات للسوبر أدمن فقط: غيره يرى القائمة بلا دعوات بدل خطأ
    apiRequest<ApiInvitation[]>('/admin/invitations', { query: { per_page: 100 } }).catch((e: unknown) => {
      if (e instanceof ApiError && e.status === 403) return { data: [] as ApiInvitation[] };
      throw e;
    }),
  ]);
  return {
    admins: admins.data.map(toAdminMember),
    invitations: invitations.data.filter((i) => toInvitationStatus(i.status) !== null).map(toInvitation),
  };
}

export async function sendInvitation(input: InviteAdminInput): Promise<InviteAdminResult> {
  try {
    const { data } = await apiRequest<ApiInvitation>('/admin/invitations', {
      method: 'POST',
      body: { name: input.name.trim(), email: input.email.trim(), phone: input.phone ? toE164(input.phone) : undefined, permissions: input.permissions },
    });
    return { invitation: toInvitation(data), inviteUrl: data.invite_url ?? '' };
  } catch (error) {
    return rethrowEmailError(error);
  }
}

export async function patchAdminPermissions(adminId: string, permissions: Permission[]): Promise<AdminMember> {
  const { data } = await apiRequest<ApiAdminListItem>(`/admin/admins/${adminId}/permissions`, { method: 'PATCH', body: { permissions } });
  return toAdminMember(data);
}

export async function setAdminActive(adminId: string, active: boolean): Promise<AdminMember> {
  const { data } = await apiRequest<ApiAdminListItem>(`/admin/admins/${adminId}/${active ? 'activate' : 'suspend'}`, { method: 'POST' });
  return toAdminMember(data);
}

export async function resendInvitationRequest(invitationId: string): Promise<InviteAdminResult> {
  const { data } = await apiRequest<ApiInvitation>(`/admin/invitations/${invitationId}/resend`, { method: 'POST' });
  return { invitation: toInvitation(data), inviteUrl: data.invite_url ?? '' };
}

export async function cancelInvitationRequest(invitationId: string): Promise<AdminInvitation> {
  const { data } = await apiRequest<ApiInvitation>(`/admin/invitations/${invitationId}/cancel`, { method: 'POST' });
  return toInvitation(data);
}

export async function fetchAdminDetails(adminId: string): Promise<AdminDetails | null> {
  try {
    const { data } = await apiRequest<ApiAdminDetails>(`/admin/admins/${adminId}`);
    // لا نجمع عبر العملات: نعرض إجمالي الدولار، وغيره يبقى خارج البطاقة
    const usd = data.stats.deposits_total?.USD ?? '0.00';
    return {
      admin: toAdminMember(data),
      phone: data.phone,
      invitedBy: data.invited_by?.name ?? null,
      openSessions: data.active_sessions,
      // الخادم يعيد عدد الجلسات فقط، لا قائمتها
      sessions: [],
      suspension: data.suspended_at ? { at: toStamp(data.suspended_at), by: data.suspended_by?.name ?? '—' } : null,
      permissionsUpdatedAt: data.permissions_updated_at ? toStamp(data.permissions_updated_at) : null,
      permissionsUpdatedBy: data.permissions_updated_by?.name ?? null,
      stats: {
        shareholdersAdded: data.stats.shareholders_created,
        depositsCount: data.stats.deposits_count,
        lastDepositAt: data.stats.last_deposit_at ? toStamp(data.stats.last_deposit_at) : null,
        depositsTotal: usd,
        depositsCurrency: 'USD',
      },
      operations: [],
      accountEvents: [],
    };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export interface PermissionCatalogItem {
  key: string;
  nameAr: string;
  groupAr: string;
  /** صلاحيات يجب منحها معها */
  requires: string[];
}

/** كتالوج الصلاحيات (للسوبر أدمن). مصدر الحقيقة لمفاتيح الدعوات وتعديل الصلاحيات */
export async function fetchPermissionCatalog(): Promise<PermissionCatalogItem[]> {
  const { data } = await apiRequest<Array<{ key: string; name_ar: string; group_ar: string; requires: string[] }>>('/admin/permissions');
  return data.map((p) => ({ key: p.key, nameAr: p.name_ar, groupAr: p.group_ar, requires: p.requires }));
}

export const NOT_SUPPORTED_BY_API = 'هذه الخاصية غير متوفرة في الخادم بعد.';
