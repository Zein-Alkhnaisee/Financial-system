import { ApiError, apiRequest, toE164 } from '@/api';
import type { CreatedShareholderResult, CreateShareholderInput } from './shareholdersApi.ts';
import type { ShareholderRecord } from '../types/shareholders.types.ts';

/** الاتصال الفعلي لإضافة مساهم (POST /admin/shareholders). يُستدعى من shareholdersApi عندما VITE_USE_MOCKS=false */

interface ApiShareholder {
  id: number;
  full_name: string;
  phone: string;
  joined_at: string;
  status: string;
  activation_status: string;
  notes: string | null;
  wallets: Array<{ currency: string; capital_balance: string; profit_balance: string }>;
}

/** الرقم مسجّل لمساهم آخر في الشركة (422 PHONE_TAKEN) */
export class PhoneTakenError extends Error {
  constructor(readonly existingId: string, readonly existingName: string) {
    super('PHONE_TAKEN');
    this.name = 'PhoneTakenError';
  }
}

function toRecord(s: ApiShareholder): ShareholderRecord {
  return {
    id: String(s.id),
    name: s.full_name,
    phone: s.phone,
    // الخادم لا يعيد رقم حساب منفصل: نستعمل معرّف المساهم
    accountNumber: String(s.id),
    joinedAt: s.joined_at,
    status: s.status === 'suspended' ? 'suspended' : 'active',
    notes: s.notes ?? undefined,
    wallets: s.wallets.map((w) => ({ currency: w.currency, capital: w.capital_balance, profit: w.profit_balance })),
  };
}

/**
 * مفتاح منع التكرار: يبقى نفسه عند إعادة المحاولة بالجسم نفسه بعد انقطاع أو خطأ خادم
 * (قد تكون العملية نُفّذت ولم يصل الرد)، ويتجدد بعد أي رد حاسم.
 */
let unconfirmed: { body: string; key: string } | null = null;

export async function postShareholder(input: CreateShareholderInput): Promise<CreatedShareholderResult> {
  const deposits = input.initialDeposits ?? [];
  const body = {
    full_name: input.name.trim(),
    phone: toE164(input.phone),
    joined_at: input.joinedAt,
    notes: input.notes?.trim() || null,
    capital: deposits.map((d) => ({ currency: d.currency, amount: d.amount })),
    send_invitation: input.sendInvitation ?? false,
  };
  const fingerprint = JSON.stringify(body);
  if (unconfirmed?.body !== fingerprint) unconfirmed = { body: fingerprint, key: crypto.randomUUID() };
  try {
    const { data } = await apiRequest<ApiShareholder>('/admin/shareholders', {
      method: 'POST',
      idempotencyKey: unconfirmed.key,
      body,
    });
    unconfirmed = null;
    return { shareholder: toRecord(data), initialDeposits: deposits, invited: data.activation_status === 'invited' };
  } catch (error) {
    if (error instanceof ApiError && error.status > 0 && error.status < 500) unconfirmed = null;
    if (error instanceof ApiError && error.code === 'PHONE_TAKEN') {
      const existing = error.body?.existing_shareholder as { id: number; full_name: string } | undefined;
      throw new PhoneTakenError(String(existing?.id ?? ''), existing?.full_name ?? '');
    }
    throw error;
  }
}
