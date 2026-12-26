import { afterEach, describe, expect, it, vi } from 'vitest';
import { postShareholder } from './shareholdersHttp.ts';
import {
  cancelShareholderInvitation,
  fetchShareholderInvitations,
  reissueShareholderInvitation,
  sendShareholderInvitation,
} from './shareholderInvitationsApi.ts';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: false } }));

const invitation = {
  id: 31, status: 'pending', phone: '+963933123456', expires_at: '2026-11-12T08:30:00Z', issued_by: { id: 7, name: 'رنا سعيد' },
  created_at: '2026-11-10T08:30:00Z', cancelled_by: null, cancelled_reason: null, cancelled_at: null, accepted_at: null,
};

function stubFetch(status: number, body: unknown) {
  const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('دعوات المساهم على الخادم', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('ترسل كل عملية بالطريقة والمسار الصحيحين', async () => {
    const fetchMock = stubFetch(200, { data: invitation });
    await sendShareholderInvitation('15');
    await reissueShareholderInvitation('15');
    await cancelShareholderInvitation('15', '  الرقم خاطئ ');
    const calls = fetchMock.mock.calls.map(([url, init]) => [init.method, url, init.body]);
    expect(calls).toEqual([
      ['POST', '/api/v1/admin/shareholders/15/invitations', undefined],
      ['POST', '/api/v1/admin/shareholders/15/invitations/reissue', undefined],
      ['DELETE', '/api/v1/admin/shareholders/15/invitations', JSON.stringify({ reason: 'الرقم خاطئ' })],
    ]);
  });

  it('تقرأ القائمة، وتعيد null لمساهم غير موجود', async () => {
    stubFetch(200, { data: [{ ...invitation, issued_by: null }] });
    expect(await fetchShareholderInvitations('15')).toMatchObject([{ id: '31', status: 'pending', issuedBy: null }]);
    stubFetch(404, { code: 'NOT_FOUND', message: 'المساهم غير موجود' });
    expect(await fetchShareholderInvitations('99')).toBeNull();
  });

  it('إضافة مساهم مع دعوة: ترسل send_invitation وتقرأ activation_status', async () => {
    const created = { id: 15, full_name: 'أحمد علي', phone: '+963933123456', joined_at: '2026-11-01', status: 'active', activation_status: 'not_invited', notes: null, wallets: [] };
    const fetchMock = stubFetch(201, { data: created });
    const result = await postShareholder({ name: 'أحمد علي', phone: '+963 933 123 456', joinedAt: '2026-11-01', createdBy: 'x', sendInvitation: true });
    expect(JSON.parse(fetchMock.mock.calls[0][1].body as string).send_invitation).toBe(true);
    expect(result.invited).toBe(false);
  });
});
