import type { Currency } from '@/types/money';
import type {
  AdminDeliveryMethod,
  AdminRequestStatus,
  AdminRequestType,
} from '@/features/admin/requests';
import type { ShareholderRecord } from './shareholders.types.ts';

export interface ShareholderDetailedWallet {
  currency: Currency;
  capital: string;
  profit: string;
  reservedProfit: string;
  reservedCapital: string;
  withdrawable: string;
  totalBalance: string;
  lastMovementLabel: string;
}

export interface ShareholderProfileRequest {
  id: string;
  reference: string;
  type: AdminRequestType;
  status: AdminRequestStatus;
  amount: string;
  currency: Currency;
  createdAt: string;
  deliveryMethod?: AdminDeliveryMethod;
  deliveryReference?: string;
  deliveredAt?: string;
  dueDate?: string;
  daysRemaining?: number;
}

export type ShareholderStatementTxType =
  | 'capital_deposit'
  | 'profit_distributed'
  | 'profit_withdrawal'
  | 'profit_reinvest'
  | 'capital_withdrawal'
  | 'adjustment';

export interface ShareholderStatementTx {
  id: string;
  serialNo: number;
  documentNo: string;
  effectiveDate: string;
  type: ShareholderStatementTxType;
  bucket: 'capital' | 'profit';
  narration: string;
  currency: Currency;
  debit: string | null;
  credit: string | null;
  balanceAfter: string;
  createdBy: string;
}

export interface ShareholderDetailsData {
  shareholder: ShareholderRecord;
  addedBy: string;
  wallets: ShareholderDetailedWallet[];
  requests: ShareholderProfileRequest[];
  transactions: ShareholderStatementTx[];
}

export interface PrintableStatementData {
  statementRef: string;
  shareholderName: string;
  accountNumber: string;
  joinedAt: string;
  currency: Currency;
  from: string;
  to: string;
  issuedAt: string;
  issuedBy: string;
  openingCapital: string;
  openingProfit: string;
  openingTotal: string;
  periodCapitalDeposits: string;
  periodDistributedProfits: string;
  periodWithdrawals: string;
  closingCapital: string;
  closingProfit: string;
  closingTotal: string;
  debitTotal: string;
  creditTotal: string;
  rows: ShareholderStatementTx[];
}
