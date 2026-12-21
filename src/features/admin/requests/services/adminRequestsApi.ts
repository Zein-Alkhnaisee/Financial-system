import { env } from '@/configs/env';
import { addAmounts, subtractAmounts } from '@/utils';
import type { Currency, Money } from '@/types/money';
import {
  DEFAULT_GRACE_DAYS,
  INITIAL_ADMIN_REQUESTS,
  MOCK_REQUESTS_TODAY,
} from '../mocks/adminRequests.mock.ts';
import type {
  AdminRequestRecord,
  AdminRequestStatus,
  AdminRequestsScenario,
  AdminRequestsSummary,
  ApproveRequestPayload,
  ConfirmDeliveryPayload,
  RejectRequestPayload,
  ShortenGracePayload,
} from '../types/adminRequests.types.ts';

const wait = (ms = 180) => new Promise((r) => setTimeout(r, ms));
const CURRENCY_ORDER: readonly Currency[] = ['USD', 'EUR', 'GOLD'];

let mockStore: AdminRequestRecord[] = INITIAL_ADMIN_REQUESTS.map((r) => ({ ...r }));
const usedIdempotencyKeys = new Map<string, AdminRequestRecord>();

export function resetAdminRequestsMockState() {
  mockStore = INITIAL_ADMIN_REQUESTS.map((r) => ({ ...r }));
  usedIdempotencyKeys.clear();
}

export function isOpenRequestStatus(status: AdminRequestStatus): boolean {
  return status === 'pending' || status === 'approved' || status === 'ready';
}

export function isReadyForDelivery(req: AdminRequestRecord): boolean {
  return (
    req.status === 'ready' ||
    (req.type === 'profit_withdrawal' && req.status === 'approved')
  );
}

export function isCapitalInGrace(req: AdminRequestRecord): boolean {
  return req.type === 'capital_withdrawal' && req.status === 'approved';
}

/** زيادة رأس مال موافق عليها وبانتظار استلام المبلغ */
export function isAwaitingReceipt(req: AdminRequestRecord): boolean {
  return req.type === 'capital_increase' && req.status === 'approved';
}

/** مهلة استلام مبلغ زيادة رأس المال بعد الموافقة (محاكاة؛ القيمة الفعلية من الخادم) */
const RECEIPT_DAYS = 7;

/** يحسب عدد الأيام بين تاريخين YYYY-MM-DD باستخدام UTC لتجنب انحراف التوقيت الصيفي */
export function daysBetweenIso(fromIso: string, toIso: string): number {
  const [fy, fm, fd] = fromIso.split('-').map(Number);
  const [ty, tm, td] = toIso.split('-').map(Number);
  const fromMs = Date.UTC(fy, (fm || 1) - 1, fd || 1);
  const toMs = Date.UTC(ty, (tm || 1) - 1, td || 1);
  return Math.round((toMs - fromMs) / 86_400_000);
}

/** يضيف عدد أيام إلى تاريخ YYYY-MM-DD بصيغة UTC */
export function addDaysIso(baseIso: string, days: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + days));
  return dt.toISOString().slice(0, 10);
}

/** ترتيب الطلبات حسب F19: pending أولًا ثم الأحدث */
export function sortAdminRequests(list: readonly AdminRequestRecord[]): AdminRequestRecord[] {
  return [...list].sort((a, b) => {
    const aPending = a.status === 'pending' ? 0 : 1;
    const bPending = b.status === 'pending' ? 0 : 1;
    if (aPending !== bPending) return aPending - bPending;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

/** يحسب ملخص الطلبات الأربعة (بدون جمع بين العملات أبدًا — BigInt لكل عملة على حدة) */
export function computeAdminRequestsSummary(
  list: readonly AdminRequestRecord[],
): AdminRequestsSummary {
  let pendingCount = 0;
  const pendingIds: string[] = [];
  let readyToDeliverCount = 0;
  let capitalInGraceCount = 0;
  const dueTotals = new Map<Currency, string>();

  for (const req of list) {
    if (req.status === 'pending') {
      pendingCount += 1;
      pendingIds.push(req.id);
    }
    if (isReadyForDelivery(req)) readyToDeliverCount += 1;
    if (isCapitalInGrace(req)) capitalInGraceCount += 1;

    // سحوبات رأس المال الجاهزة للتسليم أو التي تستحق خلال 30 يومًا (للتخطيط للسيولة)
    if (
      req.type === 'capital_withdrawal' &&
      (req.status === 'ready' ||
        (req.status === 'approved' && (req.daysRemaining ?? DEFAULT_GRACE_DAYS) <= 30))
    ) {
      const prev = dueTotals.get(req.currency) ?? '0.00';
      dueTotals.set(req.currency, addAmounts(prev, req.amount));
    }
  }

  const dueWithin30Days: Money[] = [];
  for (const curr of CURRENCY_ORDER) {
    const amount = dueTotals.get(curr);
    if (amount && amount !== '0.00') {
      dueWithin30Days.push({ currency: curr, amount });
    }
  }

  return {
    pendingCount,
    pendingIds,
    readyToDeliverCount,
    capitalInGraceCount,
    dueWithin30Days,
  };
}

/** TODO: GET /admin/requests */
export async function getAdminRequests(
  scenario?: AdminRequestsScenario,
): Promise<AdminRequestRecord[]> {
  if (!env.useMocks) throw new Error('GET /admin/requests غير موصول بعد');
  await wait();
  if (scenario === 'error') throw new Error('MOCK_REQUESTS_ERROR');
  if (scenario === 'empty') return [];
  return sortAdminRequests(mockStore).map((r) => ({ ...r }));
}

/** TODO: GET /admin/requests/summary */
export async function getAdminRequestsSummary(
  scenario?: AdminRequestsScenario,
): Promise<AdminRequestsSummary> {
  if (!env.useMocks) throw new Error('GET /admin/requests/summary غير موصول بعد');
  await wait(120);
  if (scenario === 'error') throw new Error('MOCK_REQUESTS_SUMMARY_ERROR');
  if (scenario === 'empty') return computeAdminRequestsSummary([]);
  return computeAdminRequestsSummary(mockStore);
}

/** TODO: POST /admin/requests/:id/approve (Idempotency-Key header) */
export async function approveAdminRequest(
  payload: ApproveRequestPayload,
): Promise<AdminRequestRecord> {
  if (!env.useMocks) throw new Error('POST /admin/requests/:id/approve غير موصول بعد');
  const cached = usedIdempotencyKeys.get(payload.idempotencyKey);
  if (cached) return { ...cached };
  await wait();

  const idx = mockStore.findIndex((r) => r.id === payload.requestId);
  if (idx === -1) throw new Error('REQUEST_NOT_FOUND');
  const current = mockStore[idx];
  if (current.status !== 'pending') return { ...current };

  let updated: AdminRequestRecord;
  if (current.type === 'reinvest') {
    updated = {
      ...current,
      status: 'completed',
      deliveredAt: MOCK_REQUESTS_TODAY,
      shareholderAvailableProfit: subtractAmounts(current.shareholderAvailableProfit, current.amount),
      shareholderCapital: addAmounts(current.shareholderCapital, current.amount),
    };
  } else if (current.type === 'capital_withdrawal') {
    updated = {
      ...current,
      status: 'approved',
      dueDate: addDaysIso(MOCK_REQUESTS_TODAY, DEFAULT_GRACE_DAYS),
      daysRemaining: DEFAULT_GRACE_DAYS,
    };
  } else if (current.type === 'capital_increase') {
    updated = {
      ...current,
      status: 'approved',
      receiptDeadline: addDaysIso(MOCK_REQUESTS_TODAY, RECEIPT_DAYS),
    };
  } else {
    updated = {
      ...current,
      status: 'approved',
    };
  }

  mockStore[idx] = updated;
  usedIdempotencyKeys.set(payload.idempotencyKey, updated);
  return { ...updated };
}

/** TODO: POST /admin/requests/:id/reject (Idempotency-Key header) */
export async function rejectAdminRequest(
  payload: RejectRequestPayload,
): Promise<AdminRequestRecord> {
  if (!env.useMocks) throw new Error('POST /admin/requests/:id/reject غير موصول بعد');
  const reason = payload.reason.trim();
  if (!reason) throw new Error('REASON_REQUIRED');
  const cached = usedIdempotencyKeys.get(payload.idempotencyKey);
  if (cached) return { ...cached };
  await wait();

  const idx = mockStore.findIndex((r) => r.id === payload.requestId);
  if (idx === -1) throw new Error('REQUEST_NOT_FOUND');
  const current = mockStore[idx];

  const updated: AdminRequestRecord = {
    ...current,
    status: 'rejected',
    rejectionReason: reason,
  };
  mockStore[idx] = updated;
  usedIdempotencyKeys.set(payload.idempotencyKey, updated);
  return { ...updated };
}

/** TODO: POST /admin/requests/:id/deliver (Idempotency-Key header) */
export async function confirmRequestDelivery(
  payload: ConfirmDeliveryPayload,
): Promise<AdminRequestRecord> {
  if (!env.useMocks) throw new Error('POST /admin/requests/:id/deliver غير موصول بعد');
  const reference = payload.reference.trim();
  if (!reference) throw new Error('REFERENCE_REQUIRED');
  const cached = usedIdempotencyKeys.get(payload.idempotencyKey);
  if (cached) return { ...cached };
  await wait();

  const idx = mockStore.findIndex((r) => r.id === payload.requestId);
  if (idx === -1) throw new Error('REQUEST_NOT_FOUND');
  const current = mockStore[idx];

  const received = payload.receivedAmount?.trim() || current.amount;
  if (current.type === 'capital_increase' && /^0+(\.0+)?$/.test(received)) throw new Error('AMOUNT_REQUIRED');

  const updated: AdminRequestRecord = {
    ...current,
    status: 'completed',
    receivedAmount: current.type === 'capital_increase' ? received : current.receivedAmount,
    deliveryMethod: payload.method,
    deliveryReference: reference,
    deliveredAt: payload.deliveredAt,
    note: payload.note?.trim() || current.note,
    shareholderAvailableProfit:
      current.type === 'profit_withdrawal'
        ? subtractAmounts(current.shareholderAvailableProfit, current.amount)
        : current.shareholderAvailableProfit,
    shareholderCapital:
      current.type === 'capital_withdrawal'
        ? subtractAmounts(current.shareholderCapital, current.amount)
        : current.type === 'capital_increase'
          ? addAmounts(current.shareholderCapital, received)
          : current.shareholderCapital,
  };
  mockStore[idx] = updated;
  usedIdempotencyKeys.set(payload.idempotencyKey, updated);
  return { ...updated };
}

/** TODO: POST /admin/requests/:id/shorten-grace (Idempotency-Key header) */
export async function shortenCapitalGrace(
  payload: ShortenGracePayload,
): Promise<AdminRequestRecord> {
  if (!env.useMocks) throw new Error('POST /admin/requests/:id/shorten-grace غير موصول بعد');
  const reason = payload.reason.trim();
  if (!reason) throw new Error('REASON_REQUIRED');
  const cached = usedIdempotencyKeys.get(payload.idempotencyKey);
  if (cached) return { ...cached };
  await wait();

  const idx = mockStore.findIndex((r) => r.id === payload.requestId);
  if (idx === -1) throw new Error('REQUEST_NOT_FOUND');
  const current = mockStore[idx];
  if (current.dueDate && payload.newDueDate >= current.dueDate) {
    throw new Error('INVALID_NEW_DUE_DATE');
  }

  const remaining = Math.max(0, daysBetweenIso(MOCK_REQUESTS_TODAY, payload.newDueDate));
  const updated: AdminRequestRecord = {
    ...current,
    dueDate: payload.newDueDate,
    daysRemaining: remaining,
    status: remaining === 0 ? 'ready' : 'approved',
    shortenReason: reason,
  };
  mockStore[idx] = updated;
  usedIdempotencyKeys.set(payload.idempotencyKey, updated);
  return { ...updated };
}
