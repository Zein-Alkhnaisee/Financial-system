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
}

export type AdminInvitationStatus = 'pending' | 'expired';

export interface AdminInvitation {
  id: string;
  name: string;
  email: string;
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
  permissions: Permission[];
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
