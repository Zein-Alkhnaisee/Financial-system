import type { Currency } from '@/types/money';

export type AuditActionType =
  | 'capital_deposit'
  | 'shareholder_create'
  | 'admin_invite'
  | 'phone_change'
  | 'shareholder_suspend'
  | 'permissions_change'
  | 'admin_suspend'
  | 'request_approve'
  | 'profit_distribute';

export type AuditTargetKind = 'shareholder' | 'admin' | 'invitation' | 'system';

export interface AuditDiffField {
  key: string;
  labelKey: string;
  before: string | null;
  after: string | null;
  isLtr?: boolean;
  money?: {
    beforeAmount?: string | null;
    afterAmount?: string | null;
    currency: Currency;
  };
}

export interface AuditSummaryChange {
  kind: 'money_add' | 'capital_init' | 'added_text' | 'diff_text';
  before?: string | null;
  after?: string | null;
  isLtr?: boolean;
  amount?: string;
  currency?: Currency;
}

export interface AuditLogEntry {
  id: string;
  reference: string;
  occurredAt: string;
  dateOnly: string;
  actorName: string;
  /** معرف المنفّذ على الخادم؛ غائب للنظام وفي المحاكاة */
  actorId?: string;
  /** معروف (AuditActionType) في المحاكاة، وأي فعل نصي من الخادم في الوضع الفعلي */
  action: string;
  /** تسمية الفعل بالعربية من الخادم؛ تتقدم على الترجمة المحلية */
  actionLabel?: string;
  targetKind: AuditTargetKind;
  /** نوع الكيان كما في الخادم */
  entityType?: string;
  targetId?: string;
  targetLabel: string;
  targetMeta?: string;
  targetIsLtr?: boolean;
  ipAddress: string;
  device: string;
  summary: AuditSummaryChange;
  changes: AuditDiffField[];
}

export interface AuditLogsResponse {
  items: AuditLogEntry[];
  totalCount: number;
}
