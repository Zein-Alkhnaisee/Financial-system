import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  approveAdminRequest,
  computeAdminRequestsSummary,
  confirmRequestDelivery,
  getAdminRequests,
  resetAdminRequestsMockState,
} from './adminRequestsApi.ts';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

describe('زيادة رأس المال', () => {
  beforeEach(() => resetAdminRequestsMockState());

  it('الموافقة لا تضيف المبلغ؛ يُضاف فقط عند تأكيد الاستلام', async () => {
    const approved = await approveAdminRequest({ requestId: 'adm-req-399', idempotencyKey: 'a' });
    expect(approved.status).toBe('approved');
    expect(approved.shareholderCapital).toBe('32000.00');
    expect(approved.receiptDeadline).toBe('2026-11-29');

    const done = await confirmRequestDelivery({
      requestId: 'adm-req-399',
      method: 'cash_office',
      reference: 'REC-1',
      deliveredAt: '2026-11-23',
      idempotencyKey: 'b',
    });
    expect(done.status).toBe('completed');
    expect(done.shareholderCapital).toBe('47000.00');
    expect(done.shareholderAvailableProfit).toBe('4210.90');
  });

  it('لا تُحسب ضمن «جاهز للتسليم» بعد الموافقة', async () => {
    const before = computeAdminRequestsSummary(await getAdminRequests()).readyToDeliverCount;
    await approveAdminRequest({ requestId: 'adm-req-399', idempotencyKey: 'c' });
    expect(computeAdminRequestsSummary(await getAdminRequests()).readyToDeliverCount).toBe(before);
  });
});
