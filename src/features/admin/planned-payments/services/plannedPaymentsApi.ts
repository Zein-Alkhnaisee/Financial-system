import { env } from '@/configs/env';
import { INITIAL_PLANNED_PAYMENTS, INITIAL_SETTINGS } from '../mocks/plannedPayments.mock.ts';
import type { PlannedPayment, PlannedPaymentsSettings } from '../types/plannedPayments.types.ts';

const wait = (ms = 200) => new Promise((r) => setTimeout(r, ms));

let payments: PlannedPayment[] = INITIAL_PLANNED_PAYMENTS.map((p) => ({ ...p }));
let settings: PlannedPaymentsSettings = { ...INITIAL_SETTINGS };

export function resetPlannedPaymentsMockState() {
  payments = INITIAL_PLANNED_PAYMENTS.map((p) => ({ ...p }));
  settings = { ...INITIAL_SETTINGS };
}

/** TODO: GET /admin/planned-payments/review */
export async function getPaymentsNeedingReview(): Promise<PlannedPayment[]> {
  if (!env.useMocks) throw new Error('GET /admin/planned-payments/review غير موصول بعد');
  await wait();
  return payments.filter((p) => p.status === 'awaiting_second_approval' || p.status === 'unmatched').map((p) => ({ ...p }));
}

/** TODO: GET /admin/planned-payments/settings */
export async function getPlannedPaymentsSettings(): Promise<PlannedPaymentsSettings> {
  if (!env.useMocks) throw new Error('GET /admin/planned-payments/settings غير موصول بعد');
  await wait(100);
  return { ...settings };
}

/** TODO: PUT /admin/planned-payments/settings */
export async function updateDailyLimit(dailyLimit: string): Promise<PlannedPaymentsSettings> {
  if (!env.useMocks) throw new Error('PUT /admin/planned-payments/settings غير موصول بعد');
  if (!/^\d+(\.\d{1,2})?$/.test(dailyLimit) || /^0+(\.0+)?$/.test(dailyLimit)) throw new Error('INVALID_LIMIT');
  await wait();
  settings = { ...settings, dailyLimit };
  return { ...settings };
}

/**
 * TODO: POST /admin/planned-payments/:id/resolve
 * موافقة ثانية (يجب أن تكون من أدمن غير من أنشأ الدفعة) أو مطابقة يدوية مع كشف المورد
 */
export async function resolvePlannedPayment(id: string, actorName: string): Promise<PlannedPayment> {
  if (!env.useMocks) throw new Error('POST /admin/planned-payments/:id/resolve غير موصول بعد');
  await wait();
  const current = payments.find((p) => p.id === id);
  if (!current) throw new Error('PAYMENT_NOT_FOUND');
  if (current.status === 'awaiting_second_approval' && current.createdBy === actorName) {
    throw new Error('SAME_ACTOR');
  }
  if (current.status !== 'awaiting_second_approval' && current.status !== 'unmatched') {
    throw new Error('ALREADY_RESOLVED');
  }
  const updated: PlannedPayment = { ...current, status: current.status === 'unmatched' ? 'matched' : 'approved' };
  payments = payments.map((p) => (p.id === id ? updated : p));
  return { ...updated };
}
