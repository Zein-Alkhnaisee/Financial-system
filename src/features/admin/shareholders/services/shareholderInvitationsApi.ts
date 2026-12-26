import { ApiError, apiRequest, toStamp } from '@/api';
import { env } from '@/configs/env';
import { issueMockInvitation, mockInvitationsOf, setMockInvitations } from '../mocks/shareholderInvitations.mock.ts';
import { getLiveMockShareholders } from './shareholdersApi.ts';
import type { ShareholderInvitation, ShareholderInvitationStatus } from '../types/shareholderInvitations.types.ts';

/** دعوات تفعيل حساب المساهم: /admin/shareholders/{id}/invitations. الرابط يصل برسالة واتساب فقط ولا يعود في أي رد */

interface ApiShareholderInvitation {
  id: number;
  status: ShareholderInvitationStatus;
  phone: string;
  expires_at: string;
  issued_by: { id: number; name: string } | null;
  created_at: string;
  cancelled_reason: string | null;
}

const toInvitation = (i: ApiShareholderInvitation): ShareholderInvitation => ({
  id: String(i.id),
  status: i.status,
  phone: i.phone,
  issuedAt: toStamp(i.created_at),
  expiresAt: toStamp(i.expires_at),
  issuedBy: i.issued_by?.name ?? null,
  cancelledReason: i.cancelled_reason,
});

const url = (shareholderId: string) => `/admin/shareholders/${encodeURIComponent(shareholderId)}/invitations`;

/** الدعوة القائمة (سارية أو انتهت مهلتها): الوحيدة التي يُعاد إصدارها أو تُلغى */
export const openInvitationOf = (list: ShareholderInvitation[]) =>
  list.find((i) => i.status === 'pending' || i.status === 'expired');

const wait = () => new Promise((r) => setTimeout(r, 180));
const mockError = (status: number, code: string, message: string) => new ApiError({ status, code, message });

async function mockShareholder(id: string) {
  await wait();
  const shareholder = getLiveMockShareholders().find((s) => s.id === id);
  if (!shareholder) throw mockError(404, 'NOT_FOUND', 'المساهم غير موجود');
  return shareholder;
}

function requireOpen(id: string): ShareholderInvitation {
  const open = openInvitationOf(mockInvitationsOf(id));
  if (!open) throw mockError(422, 'INVITATION_NOT_PENDING', 'لا توجد دعوة قائمة');
  return open;
}

/** الأحدث أولًا، أو null إن لم يوجد المساهم */
export async function fetchShareholderInvitations(id: string): Promise<ShareholderInvitation[] | null> {
  try {
    if (env.useMocks) {
      await mockShareholder(id);
      return mockInvitationsOf(id);
    }
    const { data } = await apiRequest<ApiShareholderInvitation[]>(url(id));
    return data.map(toInvitation);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function sendShareholderInvitation(id: string): Promise<ShareholderInvitation> {
  if (env.useMocks) {
    const { phone } = await mockShareholder(id);
    if (openInvitationOf(mockInvitationsOf(id))?.status === 'pending') {
      throw mockError(422, 'INVITATION_EXISTS', 'للمساهم دعوة قائمة، أعد إرسالها أو ألغها');
    }
    return issueMockInvitation(id, phone);
  }
  return toInvitation((await apiRequest<ApiShareholderInvitation>(url(id), { method: 'POST' })).data);
}

export async function reissueShareholderInvitation(id: string): Promise<ShareholderInvitation> {
  if (env.useMocks) {
    const { phone } = await mockShareholder(id);
    requireOpen(id);
    return issueMockInvitation(id, phone);
  }
  return toInvitation((await apiRequest<ApiShareholderInvitation>(`${url(id)}/reissue`, { method: 'POST' })).data);
}

export async function cancelShareholderInvitation(id: string, reason: string): Promise<ShareholderInvitation> {
  if (env.useMocks) {
    await mockShareholder(id);
    const cancelled = { ...requireOpen(id), status: 'cancelled' as const, cancelledReason: reason.trim() };
    setMockInvitations(id, mockInvitationsOf(id).map((i) => (i.id === cancelled.id ? cancelled : i)));
    return cancelled;
  }
  return toInvitation(
    (await apiRequest<ApiShareholderInvitation>(url(id), { method: 'DELETE', body: { reason: reason.trim() } })).data,
  );
}
