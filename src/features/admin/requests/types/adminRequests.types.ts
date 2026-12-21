import type { Currency, Money } from '@/types/money';

export type AdminRequestType = 'profit_withdrawal' | 'capital_withdrawal' | 'reinvest' | 'capital_increase';

export type AdminRequestStatus =
  | 'pending'
  | 'approved'
  | 'ready'
  | 'completed'
  | 'rejected'
  | 'cancelled';

export type AdminRequestStatusFilter = 'open' | 'all' | AdminRequestStatus;

export type AdminDeliveryMethod = 'cash_office' | 'bank_transfer' | 'company_transfer';

export type AdminRequestsScenario = 'empty' | 'error';

export interface AdminRequestRecord {
  id: string;
  /** رقم الطلب المرجعي مثل REQ-412 */
  reference: string;
  type: AdminRequestType;
  status: AdminRequestStatus;
  shareholderId: string;
  shareholderName: string;
  accountNumber: string;
  /** مبلغ الطلب نصيًا بخانتين عشريتين (أبدًا ليس number) */
  amount: string;
  currency: Currency;
  /** رصيد الربح المتاح حاليًا للمساهم (نصي) */
  shareholderAvailableProfit: string;
  /** رأس مال المساهم بنفس عملة الطلب (نصي) */
  shareholderCapital: string;
  /** تاريخ ووقت إنشاء الطلب بصيغة YYYY-MM-DD HH:mm */
  createdAt: string;
  /** زيادة رأس المال: آخر موعد لاستلام المبلغ من المساهم YYYY-MM-DD */
  receiptDeadline?: string;
  /** تاريخ الاستحقاق لطلبات سحب رأس المال بصيغة YYYY-MM-DD */
  dueDate?: string;
  /** الأيام المتبقية في مهلة رأس المال */
  daysRemaining?: number;
  /** طريقة الاستلام المفضلة أو الفعلية */
  deliveryMethod?: AdminDeliveryMethod;
  /** الرقم المرجعي عند تأكيد التسليم */
  deliveryReference?: string;
  /** تاريخ التسليم الفعلي YYYY-MM-DD */
  deliveredAt?: string;
  /** زيادة رأس المال: المبلغ المستلم فعليًا إن اختلف عن المطلوب */
  receivedAmount?: string;
  /** ملاحظة التسليم أو المساهم */
  note?: string;
  /** سبب الرفض عند الحالة rejected */
  rejectionReason?: string;
  /** سبب تقصير المهلة إن تم تقصيرها */
  shortenReason?: string;
}

export interface AdminRequestsSummary {
  pendingCount: number;
  /** معرّفات الطلبات التي بانتظار المراجعة لحساب الشارة غير المقروءة بدقة */
  pendingIds: string[];
  readyToDeliverCount: number;
  capitalInGraceCount: number;
  /** مجموع سحوبات رأس المال المستحقة خلال 30 يومًا لكل عملة على حدة دون جمع بين العملات */
  dueWithin30Days: Money[];
}

export interface ApproveRequestPayload {
  requestId: string;
  idempotencyKey: string;
}

export interface RejectRequestPayload {
  requestId: string;
  reason: string;
  idempotencyKey: string;
}

export interface ConfirmDeliveryPayload {
  requestId: string;
  method: AdminDeliveryMethod;
  reference: string;
  deliveredAt: string;
  note?: string;
  /** زيادة رأس المال: المبلغ المستلم فعليًا (نصي). الافتراضي مبلغ الطلب */
  receivedAmount?: string;
  idempotencyKey: string;
}

export interface ShortenGracePayload {
  requestId: string;
  newDueDate: string;
  reason: string;
  idempotencyKey: string;
}
