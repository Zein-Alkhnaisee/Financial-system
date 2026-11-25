import { env } from '@/configs/env';
import { toWesternDigits } from '@/utils';
import {
  recordMockCapitalWithdrawal,
  recordMockProfitWithdrawal,
  recordMockReinvest,
  releaseMockCancelledRequest,
} from '@/features/shareholder/wallet/services/walletService';
import type {
  CreateCapitalWithdrawalInput,
  CreateProfitWithdrawalInput,
  CreateReinvestInput,
  ShareholderRequestItem,
  SubmittedRequestReceipt,
} from '../types/requests.types.ts';

export const MIN_WITHDRAWAL_USD = '100.00';
export const CAPITAL_NOTICE_DAYS = 30;
export const REQUEST_OTP_RESEND_SECONDS = 60;
const MOCK_INVALID_OTP = '000000';
const MOCK_MAX_ATTEMPTS = 5;

export type RequestApiErrorCode = 'invalid-code' | 'rate-limited' | 'unknown';

export class RequestApiError extends Error {
  constructor(
    readonly code: RequestApiErrorCode,
    readonly attemptsLeft?: number,
  ) {
    super(code);
    this.name = 'RequestApiError';
  }
}

const INITIAL_MOCK_REQUESTS: readonly ShareholderRequestItem[] = [
  {
    id: 'req-413',
    reference: 'REQ-413',
    kind: 'capital_withdrawal',
    amount: '2000.00',
    currency: 'USD',
    status: 'approved',
    createdDate: '2026-11-23',
    createdTimeLabel: '23/11 09:10',
    approvedTimeLabel: '23/11 11:30',
    dueDate: '2026-12-23',
    dueShortLabel: '23/12',
    daysRemaining: 30,
  },
  {
    id: 'req-412',
    reference: 'REQ-412',
    kind: 'profit_withdrawal',
    amount: '200.00',
    currency: 'USD',
    status: 'pending',
    createdDate: '2026-11-21',
    createdTimeLabel: '21/11 14:20',
    payoutMethod: 'cash_office',
  },
  {
    id: 'req-300',
    reference: 'REQ-300',
    kind: 'profit_withdrawal',
    amount: '300.00',
    currency: 'USD',
    status: 'completed',
    createdDate: '2025-11-15',
    createdTimeLabel: '15/11 10:05',
    payoutMethod: 'cash_office',
  },
  {
    id: 'req-284',
    reference: 'REQ-284',
    kind: 'reinvest',
    amount: '500.00',
    currency: 'USD',
    status: 'completed',
    createdDate: '2025-09-02',
    createdTimeLabel: '02/09 16:40',
  },
];

const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms));

let nextRequestSeq = 414;
let otpAttemptsLeft = MOCK_MAX_ATTEMPTS;
let mockRequests: ShareholderRequestItem[] = INITIAL_MOCK_REQUESTS.map((item) => ({ ...item }));

export function resetRequestsMockState() {
  nextRequestSeq = 414;
  otpAttemptsLeft = MOCK_MAX_ATTEMPTS;
  mockRequests = INITIAL_MOCK_REQUESTS.map((item) => ({ ...item }));
}

function nowDateAndTime(): { date: string; timestamp: string; shortTime: string } {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return {
    date,
    timestamp: `${date} ${time}`,
    shortTime: `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${time}`,
  };
}

function addDaysInfo(days: number): { iso: string; short: string } {
  const d = new Date(Date.now() + days * 86_400_000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    iso: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    short: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`,
  };
}

function assertValidMockOtp(otpCode: string) {
  if (otpAttemptsLeft <= 0) throw new RequestApiError('rate-limited');
  if (toWesternDigits(otpCode) === MOCK_INVALID_OTP) {
    otpAttemptsLeft -= 1;
    throw new RequestApiError(otpAttemptsLeft > 0 ? 'invalid-code' : 'rate-limited', otpAttemptsLeft);
  }
}

export function isActiveRequestStatus(status: ShareholderRequestItem['status']): boolean {
  return status === 'pending' || status === 'approved' || status === 'ready';
}

export function canCancelRequest(item: ShareholderRequestItem): boolean {
  if (item.status === 'pending') return true;
  if (item.kind === 'capital_withdrawal' && (item.status === 'approved' || item.status === 'ready')) {
    return true;
  }
  return false;
}

/** TODO: GET /app/me/requests */
export async function getShareholderRequests(): Promise<ShareholderRequestItem[]> {
  if (!env.useMocks) throw new RequestApiError('unknown');
  await wait(200);
  return mockRequests.map((item) => ({ ...item }));
}

/** TODO: POST /app/me/requests/{id}/cancel */
export async function cancelShareholderRequest(requestId: string): Promise<ShareholderRequestItem> {
  if (!env.useMocks) throw new RequestApiError('unknown');
  await wait(200);
  const target = mockRequests.find((item) => item.id === requestId);
  if (!target || !canCancelRequest(target)) throw new RequestApiError('unknown');
  const updated: ShareholderRequestItem = { ...target, status: 'cancelled' };
  mockRequests = mockRequests.map((item) => (item.id === requestId ? updated : item));
  releaseMockCancelledRequest(target.kind, target.amount, target.reference);
  return { ...updated };
}

/** TODO: POST /app/auth/otp/request (غرض تأكيد عملية مالية) */
export async function requestFinancialOtp(): Promise<{ resendAfterSeconds: number }> {
  if (!env.useMocks) throw new RequestApiError('unknown');
  await wait(200);
  otpAttemptsLeft = MOCK_MAX_ATTEMPTS;
  return { resendAfterSeconds: REQUEST_OTP_RESEND_SECONDS };
}

/** TODO: POST /app/me/requests/profit-withdrawal مع هيدر Idempotency-Key */
export async function submitProfitWithdrawal(
  input: CreateProfitWithdrawalInput,
): Promise<SubmittedRequestReceipt> {
  if (!env.useMocks) throw new RequestApiError('unknown');
  await wait();
  assertValidMockOtp(input.otpCode);
  const reference = `REQ-${nextRequestSeq}`;
  nextRequestSeq += 1;
  const now = nowDateAndTime();
  const id = `req-${reference.toLowerCase()}`;
  mockRequests = [
    {
      id,
      reference,
      kind: 'profit_withdrawal',
      amount: input.amount,
      currency: input.currency,
      status: 'pending',
      createdDate: now.date,
      createdTimeLabel: now.shortTime,
      payoutMethod: input.payoutMethod,
    },
    ...mockRequests,
  ];
  recordMockProfitWithdrawal(input.amount, reference);
  return {
    id,
    reference,
    kind: 'profit_withdrawal',
    amount: input.amount,
    currency: input.currency,
    createdAt: now.timestamp,
    payoutMethod: input.payoutMethod,
    status: 'pending',
  };
}

/** TODO: POST /app/me/reinvest مع هيدر Idempotency-Key */
export async function submitReinvest(input: CreateReinvestInput): Promise<SubmittedRequestReceipt> {
  if (!env.useMocks) throw new RequestApiError('unknown');
  await wait();
  assertValidMockOtp(input.otpCode);
  const reference = `REQ-${nextRequestSeq}`;
  nextRequestSeq += 1;
  const now = nowDateAndTime();
  const id = `req-${reference.toLowerCase()}`;
  mockRequests = [
    {
      id,
      reference,
      kind: 'reinvest',
      amount: input.amount,
      currency: input.currency,
      status: 'pending',
      createdDate: now.date,
      createdTimeLabel: now.shortTime,
    },
    ...mockRequests,
  ];
  recordMockReinvest(input.amount, reference);
  return {
    id,
    reference,
    kind: 'reinvest',
    amount: input.amount,
    currency: input.currency,
    createdAt: now.timestamp,
    status: 'pending',
  };
}

/** TODO: POST /app/me/requests/capital-withdrawal مع هيدر Idempotency-Key */
export async function submitCapitalWithdrawal(
  input: CreateCapitalWithdrawalInput,
): Promise<SubmittedRequestReceipt> {
  if (!env.useMocks) throw new RequestApiError('unknown');
  await wait();
  assertValidMockOtp(input.otpCode);
  const reference = `REQ-${nextRequestSeq}`;
  nextRequestSeq += 1;
  const now = nowDateAndTime();
  const due = addDaysInfo(CAPITAL_NOTICE_DAYS);
  const id = `req-${reference.toLowerCase()}`;
  mockRequests = [
    {
      id,
      reference,
      kind: 'capital_withdrawal',
      amount: input.amount,
      currency: input.currency,
      status: 'pending',
      createdDate: now.date,
      createdTimeLabel: now.shortTime,
      dueDate: due.iso,
      dueShortLabel: due.short,
      daysRemaining: CAPITAL_NOTICE_DAYS,
    },
    ...mockRequests,
  ];
  recordMockCapitalWithdrawal({
    id,
    reference,
    amount: input.amount,
    currency: input.currency,
    dueDate: due.iso,
    daysRemaining: CAPITAL_NOTICE_DAYS,
  });
  return {
    id,
    reference,
    kind: 'capital_withdrawal',
    amount: input.amount,
    currency: input.currency,
    createdAt: now.timestamp,
    status: 'pending',
  };
}
