import type { Permission } from '@/configs/permissions';

export type AdminStatus = 'active' | 'suspended';

export interface AdminMember {
  id: string;
  name: string;
  email: string;
  isSuperAdmin: boolean;
  permissions: Permission[];
  lastLoginAt: string | null;
  status: AdminStatus;
  /** هل ربط تطبيق المصادقة الثنائية */
  twoFactorEnabled: boolean;
  /** تاريخ قبول الدعوة وإنشاء الحساب */
  joinedAt: string;
}

export type AdminInvitationStatus = 'pending' | 'expired' | 'canceled';

export interface AdminInvitation {
  id: string;
  name: string;
  email: string;
  phone?: string;
  permissions: Permission[];
  sentAt: string;
  /** نهاية صلاحية الرابط (بعد 48 ساعة من الإرسال) */
  expiresAt: string;
  status: AdminInvitationStatus;
}

export interface AdminsInvitationsData {
  admins: AdminMember[];
  invitations: AdminInvitation[];
}

export interface InviteAdminInput {
  name: string;
  email: string;
  /** بصيغة دولية كاملة، مثل ‎+963944552100 */
  phone?: string;
  permissions: Permission[];
}

export interface InviteAdminResult {
  invitation: AdminInvitation;
  /** رابط القبول؛ يُعرض مرة واحدة فقط بعد الإرسال */
  inviteUrl: string;
}

export interface UpdateAdminPermissionsInput {
  adminId: string;
  permissions: Permission[];
}

export interface ToggleAdminStatusInput {
  adminId: string;
  status: AdminStatus;
}

export type AdminsScenario = 'empty' | 'error';

export type AdminOperationType = 'capital_deposit' | 'shareholder_created' | 'shareholder_updated' | 'shareholder_suspended';

/** عملية نفّذها الأدمن على مساهم. المبلغ نصّي دائمًا */
export interface AdminOperation {
  id: string;
  at: string;
  type: AdminOperationType;
  shareholderName: string;
  amount: string | null;
  currency: 'USD' | 'EUR' | 'GOLD' | null;
}

export type AdminAccountEventType =
  | 'invite_sent'
  | 'invite_accepted'
  | 'login'
  | 'password_changed'
  | 'permissions_changed'
  | 'two_factor_enabled'
  | 'two_factor_reset'
  | 'suspended'
  | 'reactivated';

/** حدث على حساب الأدمن نفسه (دخول، تغيير صلاحيات، إيقاف…) */
export interface AdminAccountEvent {
  id: string;
  at: string;
  type: AdminAccountEventType;
  /** من نفّذ الحدث: الأدمن نفسه أو السوبر أدمن */
  actorName: string;
  detail: string | null;
}

/** جلسة مفتوحة لأدمن على تطبيق سطح المكتب */
export interface AdminSession {
  id: string;
  /** مثل: REEMLINK Desktop · Windows 11 */
  device: string;
  ip: string;
  /** آخر نشاط YYYY-MM-DD HH:mm */
  lastActiveAt: string;
  startedAt: string;
}

export interface AdminDetails {
  admin: AdminMember;
  phone: string | null;
  invitedBy: string | null;
  openSessions: number;
  sessions: AdminSession[];
  /** متى ومن أوقف الحساب (null إن كان نشطًا) */
  suspension: { at: string; by: string } | null;
  permissionsUpdatedAt: string | null;
  permissionsUpdatedBy: string | null;
  stats: {
    shareholdersAdded: number;
    depositsCount: number;
    lastDepositAt: string | null;
    /** مجموع إيداعات عملة واحدة فقط (لا نجمع عبر العملات) */
    depositsTotal: string;
    depositsCurrency: 'USD';
  };
  operations: AdminOperation[];
  accountEvents: AdminAccountEvent[];
}
