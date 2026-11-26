import { env } from '@/configs/env';
import { addAmounts } from '@/features/shareholder/requests/utils/moneyMath';
import type { Currency } from '@/types/money';
import { MOCK_SHAREHOLDERS_EMPTY, MOCK_SHAREHOLDERS_OVERVIEW } from '../mocks/shareholders.mock.ts';
import type {
  ShareholderRecord,
  ShareholdersOverviewData,
  ShareholdersScenario,
} from '../types/shareholders.types.ts';

export interface CreateShareholderInput {
  name: string;
  phone: string;
  joinedAt: string;
  notes?: string;
  initialDeposit?: {
    amount: string;
    currency: Currency;
    effectiveDate: string;
  } | null;
  createdBy: string;
}

export interface CreatedShareholderResult {
  shareholder: ShareholderRecord;
  initialDeposit: {
    amount: string;
    currency: Currency;
    effectiveDate: string;
  } | null;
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
let nextMockSeq = 8;
let nextAccountSeq = 101000600;

export function resetShareholdersMockState(): void {
  mockOverviewState = cloneOverview(MOCK_SHAREHOLDERS_OVERVIEW);
  mockCreationMeta = {};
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

/** TODO: POST /admin/shareholders */
export async function createShareholder(
  input: CreateShareholderInput,
): Promise<CreatedShareholderResult> {
  if (!env.useMocks) {
    throw new Error('POST /admin/shareholders غير موصول بعد');
  }
  await wait();

  const existing = findShareholderByPhone(input.phone);
  if (existing) {
    throw new DuplicateShareholderPhoneError(existing.id, existing.name);
  }

  const id = `sh-${nextMockSeq++}`;
  const accountNumber = String(++nextAccountSeq);
  const deposit = input.initialDeposit ?? null;

  const wallets = deposit
    ? [{ currency: deposit.currency, capital: deposit.amount, profit: '0.00' }]
    : [];

  const record: ShareholderRecord = {
    id,
    name: input.name.trim(),
    phone: input.phone.trim(),
    accountNumber,
    joinedAt: input.joinedAt,
    status: 'active',
    notes: input.notes?.trim() || undefined,
    wallets,
  };

  mockOverviewState = {
    ...mockOverviewState,
    activeCount: mockOverviewState.activeCount + 1,
    totalCount: mockOverviewState.totalCount + 1,
    totalCapital: deposit
      ? mockOverviewState.totalCapital.some((m) => m.currency === deposit.currency)
        ? mockOverviewState.totalCapital.map((m) =>
            m.currency === deposit.currency
              ? { ...m, amount: addAmounts(m.amount, deposit.amount) }
              : m,
          )
        : [...mockOverviewState.totalCapital, { currency: deposit.currency, amount: deposit.amount }]
      : mockOverviewState.totalCapital,
    shareholders: [record, ...mockOverviewState.shareholders],
  };

  mockCreationMeta[id] = {
    addedBy: input.createdBy,
    initialDepositDate: deposit?.effectiveDate,
  };

  return {
    shareholder: { ...record, wallets: record.wallets.map((w) => ({ ...w })) },
    initialDeposit: deposit,
  };
}
