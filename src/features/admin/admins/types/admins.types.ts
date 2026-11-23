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

export type AdminInvitationStatus = 'pending' | 'expired';

export interface AdminInvitation {
  id: string;
  name: string;
  email: string;
  phone?: string;
  permissions: Permission[];
  sentAt: string;
  status: AdminInvitationStatus;
  expiresInHours?: number;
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

export type AdminsScenario = 'empty';
