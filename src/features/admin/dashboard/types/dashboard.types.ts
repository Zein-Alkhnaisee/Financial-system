import type { Money } from '@/types/money';

export interface DepositItem {
  id: string;
  shareholderName: string;
  money: Money;
  /** تاريخ الإيداع بصيغة YYYY-MM-DD */
  date: string;
  recordedBy: string;
}

export interface OperationItem {
  id: string;
  /** وصف العملية كما يعرضه سجل التدقيق، مثل «إيداع رأس مال» */
  action: string;
  /** الهدف: اسم المساهم أو الأدمن الذي طالته العملية */
  target: string;
  actor: string;
  /** وقت العملية بصيغة YYYY-MM-DD HH:mm */
  at: string;
}

export interface PendingInvite {
  id: string;
  name: string;
  email: string;
  status: 'pending' | 'expired';
  /** الساعات المتبقية قبل انتهاء الدعوة (للدعوات المعلّقة فقط) */
  expiresInHours?: number;
}

export interface DashboardData {
  activeShareholders: number;
  suspendedShareholders: number;
  newShareholdersThisMonth: number;
  /** مبلغ لكل عملة على حدة. لا يُجمع بين العملات. أول عنصر هو الأساسي في العرض */
  totalCapital: Money[];
  availableProfit: Money[];
  depositsThisMonth: { count: number; lastDate: string | null };
  recentDeposits: DepositItem[];
  recentOperations: OperationItem[];
  pendingInvites: PendingInvite[];
}

/** شركة جديدة بلا مساهمين: تظهر لها قائمة البدء بدل الأرقام */
export function isNewCompany(d: DashboardData): boolean {
  return d.activeShareholders + d.suspendedShareholders === 0;
}
