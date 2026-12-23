import { afterEach, describe, expect, it, vi } from 'vitest';
import { toE164 } from '@/api';
import { postShareholder } from './shareholdersHttp.ts';

const input = { name: 'رنا الحسن', phone: '+963 0944 123 456', joinedAt: '2026-12-23', createdBy: 'x', initialDeposits: [] };
const created = { id: 7, full_name: 'رنا الحسن', phone: '+963944123456', joined_at: '2026-12-23', status: 'active', notes: null, wallets: [] };

describe('POST /admin/shareholders', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('يعيد مفتاح منع التكرار نفسه بعد انقطاع، ويجدده بعد النجاح', async () => {
    const fetchMock = vi.fn()
      .mockRejectedValueOnce(new TypeError('offline'))
      .mockImplementation(async () => new Response(JSON.stringify({ data: created }), { status: 201 }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(postShareholder(input)).rejects.toMatchObject({ status: 0 });
    await postShareholder(input);
    await postShareholder(input);
    const [first, retry, next] = fetchMock.mock.calls.map((c) => c[1].headers['Idempotency-Key']);
    expect(retry).toBe(first);
    expect(next).not.toBe(first);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).phone).toBe('+963944123456');
    expect(fetchMock.mock.calls[0][1].headers['Accept-Language']).toBe('ar');
  });

  it('يحوّل الهاتف إلى E.164', () => {
    expect(toE164('+963 944 123 456')).toBe('+963944123456');
    expect(toE164('+963944123456')).toBe('+963944123456');
  });
});
