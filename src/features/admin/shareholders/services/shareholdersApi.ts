import { PhoneTakenError, postShareholder } from './shareholdersHttp.ts';
import { env } from '@/configs/env';
import { addAmounts, subtractAmounts } from '@/features/shareholder/requests/utils/moneyMath';
import type { Currency } from '@/types/money';
import { MOCK_SHAREHOLDERS_EMPTY, MOCK_SHAREHOLDERS_OVERVIEW } from '../mocks/shareholders.mock.ts';
import { issueMockInvitation, resetMockInvitations } from '../mocks/shareholderInvitations.mock.ts';
import type {
  ShareholderRecord,
  ShareholdersOverviewData,
  ShareholdersScenario,
} from '../types/shareholders.types.ts';

export interface InitialDeposit {
  amount: string;
  currency: Currency;
  effectiveDate: string;
}

export interface CreateShareholderInput {
  name: string;
  phone: string;
  joinedAt: string;
  notes?: string;
  /** إيداع افتتاحي لكل عملة على الأكثر */
  initialDeposits?: InitialDeposit[];
  /** إرسال دعوة التفعيل برسالة واتساب بعد الإضافة */
  sendInvitation?: boolean;
  createdBy: string;
}

export interface CreatedShareholderResult {
  shareholder: ShareholderRecord;
  initialDeposits: InitialDeposit[];
  /** صدرت دعوة التفعيل. قد تُطلب ولا تصدر مع نجاح الإضافة */
  invited: boolean;
}

export interface MockCapitalDeposit {
  currency: Currency;
  amount: string;
  date: string;
  note: string;
  createdBy: string;
}

export interface MockAdjustment {
  currency: Currency;
  bucket: 'capital' | 'profit';
  direction: 'credit' | 'debit';
  /** مبلغ موجب دائمًا؛ الاتجاه في direction */
  amount: string;
  reason: string;
  date: string;
  createdBy: string;
}

export interface ShareholderCreationMeta {
  addedBy: string;
  initialDepositDate?: string;
}

export class DuplicateShareholderPhoneError extends Error {
  readonly existingId: string;
  readonly existingName: string;

  constructor(existingId: string, existingName: string) {
    super('DUPLICATE_PHONE');
    this.name = 'DuplicateShareholderPhoneError';
    this.existingId = existingId;
    this.existingName = existingName;
  }
}

const wait = (ms = 180) => new Promise((r) => setTimeout(r, ms));

function cloneOverview(src: ShareholdersOverviewData): ShareholdersOverviewData {
  return {
    ...src,
    totalCapital: src.totalCapital.map((m) => ({ ...m })),
    availableProfit: src.availableProfit.map((m) => ({ ...m })),
    shareholders: src.shareholders.map((sh) => ({
      ...sh,
      wallets: sh.wallets.map((w) => ({ ...w })),
    })),
  };
}

let mockOverviewState: ShareholdersOverviewData = cloneOverview(MOCK_SHAREHOLDERS_OVERVIEW);
let mockCreationMeta: Record<string, ShareholderCreationMeta> = {};
let mockDeposits: Record<string, MockCapitalDeposit[]> = {};
let mockAdjustments: Record<string, MockAdjustment[]> = {};
let nextMockSeq = 8;
let nextAccountSeq = 101000600;

export function resetShareholdersMockState(): void {
  mockOverviewState = cloneOverview(MOCK_SHAREHOLDERS_OVERVIEW);
  resetMockInvitations();
  mockCreationMeta = {};
  mockDeposits = {};
  mockAdjustments = {};
  nextMockSeq = 8;
  nextAccountSeq = 101000600;
}

export function normalizePhoneKey(phone: string): string {
  return phone.replace(/[^\d+]/g, '');
}

export function getLiveMockShareholders(): ShareholderRecord[] {
  return mockOverviewState.shareholders;
}

export function getMockShareholderMeta(id: string): ShareholderCreationMeta | undefined {
  return mockCreationMeta[id];
}

export function findShareholderByPhone(phone: string): ShareholderRecord | null {
  const target = normalizePhoneKey(phone);
  if (!target) return null;
  return (
    mockOverviewState.shareholders.find((sh) => normalizePhoneKey(sh.phone) === target) ?? null
  );
}

export async function getShareholdersOverview(
  scenario: ShareholdersScenario = 'default',
): Promise<ShareholdersOverviewData> {
  if (!env.useMocks) {
    throw new Error('Shareholders API is not connected yet');
  }
  return scenario === 'empty' ? MOCK_SHAREHOLDERS_EMPTY : cloneOverview(mockOverviewState);
}

/** POST /admin/shareholders (الفعلي عبر shareholdersHttp.ts) */
export async function createShareholder(
  input: CreateShareholderInput,
): Promise<CreatedShareholderResult> {
  if (!env.useMocks) {
    try {
      return await postShareholder(input);
    } catch (error) {
      if (error instanceof PhoneTakenError) throw new DuplicateShareholderPhoneError(error.existingId, error.existingName);
      throw error;
    }
  }
  await wait();

  const existing = findShareholderByPhone(input.phone);
  if (existing) {
    throw new DuplicateShareholderPhoneError(existing.id, existing.name);
  }

  const id = `sh-${nextMockSeq++}`;
  const accountNumber = String(++nextAccountSeq);
  const deposits = input.initialDeposits ?? [];

  const record: ShareholderRecord = {
    id,
    name: input.name.trim(),
    phone: input.phone.trim(),
    accountNumber,
    joinedAt: input.joinedAt,
    status: 'active',
    notes: input.notes?.trim() || undefined,
    wallets: deposits.map((d) => ({ currency: d.currency, capital: d.amount, profit: '0.00' })),
  };

  // المجموع لكل عملة على حدة، بلا أي جمع بين العملات
  const totalCapital = mockOverviewState.totalCapital.map((m) => ({ ...m }));
  for (const deposit of deposits) {
    const total = totalCapital.find((m) => m.currency === deposit.currency);
    if (total) total.amount = addAmounts(total.amount, deposit.amount);
    else totalCapital.push({ currency: deposit.currency, amount: deposit.amount });
  }

  mockOverviewState = {
    ...mockOverviewState,
    activeCount: mockOverviewState.activeCount + 1,
    totalCount: mockOverviewState.totalCount + 1,
    totalCapital,
    shareholders: [record, ...mockOverviewState.shareholders],
  };

  mockCreationMeta[id] = {
    addedBy: input.createdBy,
    initialDepositDate: deposits[0]?.effectiveDate,
  };

  if (input.sendInvitation) issueMockInvitation(id, record.phone);

  return {
    shareholder: { ...record, wallets: record.wallets.map((w) => ({ ...w })) },
    initialDeposits: deposits,
    invited: Boolean(input.sendInvitation),
  };
}

export function getMockDeposits(id: string): MockCapitalDeposit[] {
  return mockDeposits[id] ?? [];
}

function patchRecord(id: string, patch: (sh: ShareholderRecord) => ShareholderRecord) {
  mockOverviewState = {
    ...mockOverviewState,
    shareholders: mockOverviewState.shareholders.map((sh) => (sh.id === id ? patch(sh) : sh)),
  };
}

/** TODO: PATCH /admin/shareholders/:id */
export async function updateShareholder(
  id: string,
  patch: Partial<Pick<ShareholderRecord, 'name' | 'phone' | 'notes' | 'status'>>,
): Promise<void> {
  if (!env.useMocks) throw new Error('PATCH /admin/shareholders/:id غير موصول بعد');
  await wait();
  const existing = patch.phone ? findShareholderByPhone(patch.phone) : null;
  if (existing && existing.id !== id) {
    throw new DuplicateShareholderPhoneError(existing.id, existing.name);
  }
  patchRecord(id, (sh) => ({ ...sh, ...patch }));
}

/** TODO: POST /admin/shareholders/:id/deposits */
export async function depositCapital(id: string, deposit: MockCapitalDeposit): Promise<void> {
  if (!env.useMocks) throw new Error('POST /admin/shareholders/:id/deposits غير موصول بعد');
  await wait();
  mockDeposits = { ...mockDeposits, [id]: [...getMockDeposits(id), deposit] };
  patchRecord(id, (sh) => ({
    ...sh,
    wallets: sh.wallets.some((w) => w.currency === deposit.currency)
      ? sh.wallets.map((w) =>
          w.currency === deposit.currency
            ? { ...w, capital: addAmounts(w.capital, deposit.amount) }
            : w,
        )
      : [...sh.wallets, { currency: deposit.currency, capital: deposit.amount, profit: '0.00' }],
  }));
}

export function getMockAdjustments(id: string): MockAdjustment[] {
  return mockAdjustments[id] ?? [];
}

/** TODO: POST /admin/shareholders/:id/adjustments — قيد جديد دون تعديل القيود السابقة */
export async function recordAdjustment(id: string, adjustment: MockAdjustment): Promise<void> {
  if (!env.useMocks) throw new Error('POST /admin/shareholders/:id/adjustments غير موصول بعد');
  await wait();
  const apply = adjustment.direction === 'credit' ? addAmounts : subtractAmounts;
  mockAdjustments = { ...mockAdjustments, [id]: [...getMockAdjustments(id), adjustment] };
  patchRecord(id, (sh) => ({
    ...sh,
    wallets: sh.wallets.map((w) =>
      w.currency === adjustment.currency
        ? { ...w, [adjustment.bucket]: apply(w[adjustment.bucket], adjustment.amount) }
        : w,
    ),
  }));
}
