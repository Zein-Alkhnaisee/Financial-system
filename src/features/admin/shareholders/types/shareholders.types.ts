import type { Currency, Money } from '@/types/money';

export type ShareholderStatus = 'active' | 'suspended';

export interface ShareholderWallet {
  currency: Currency;
  capital: string;
  profit: string;
}

export interface ShareholderRecord {
  id: string;
  name: string;
  phone: string;
  accountNumber: string;
  joinedAt: string;
  status: ShareholderStatus;
  wallets: ShareholderWallet[];
  notes?: string;
}

export interface ShareholdersOverviewData {
  activeCount: number;
  suspendedCount: number;
  totalCount: number;
  totalCapital: Money[];
  availableProfit: Money[];
  shareholders: ShareholderRecord[];
}

export type ShareholdersScenario = 'default' | 'empty';
