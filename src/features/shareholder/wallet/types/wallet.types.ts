/** المبالغ نصوص كما ترجع من الـ API، وتُعرض عبر <Amount /> فقط */
export type MovementType = 'profit' | 'deposit' | 'withdrawal' | 'reinvest';

export interface PortfolioMovement {
  id: string;
  type: MovementType;
  amount: string;
  /** YYYY-MM-DD */
  date: string;
  /** رقم مرجعي مثل DIST-2026-0011 */
  reference: string;
}

export interface MonthlyProfit {
  /** YYYY-MM */
  month: string;
  amount: string;
}

export interface PendingWithdrawal {
  amount: string;
  reference: string;
  kind: 'profit' | 'capital';
}

export interface OpenCapitalRequest {
  id: string;
  reference: string;
  amount: string;
  currency: string;
  /** YYYY-MM-DD تاريخ استحقاق الاستلام */
  dueDate: string;
  daysRemaining: number;
}

export interface PortfolioSummary {
  currency: string;
  /** رأس المال + الربح المتاح */
  total: string;
  capital: string;
  profit: string;
  /** المحجوز لطلب قيد المراجعة */
  reserved: string;
  /** المتاح للسحب الآن = الربح − المحجوز */
  availableToWithdraw: string;
  /** نسبة الربح من الإجمالي كنص (مثل «9.9») يحسبها الخادم */
  profitPercent: string;
  monthlyProfits: MonthlyProfit[];
  /** مجموع الأرباح الشهرية المعروضة (يحسبه الخادم) */
  monthlyProfitsTotal: string;
  newDistributionToday: boolean;
  movements: PortfolioMovement[];
  pendingWithdrawal: PendingWithdrawal | null;
  openCapitalRequest: OpenCapitalRequest | null;
}

export type NotificationKind = 'profit' | 'request' | 'delivered' | 'security';

export interface ShareholderNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  /** نص زمني جاهز من الخادم */
  timeLabel: string;
  read: boolean;
}
