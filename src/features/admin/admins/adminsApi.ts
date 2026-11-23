import { env } from '@/configs/env';
import { INITIAL_MOCK_ADMINS, INITIAL_MOCK_INVITATIONS } from '@/mocks/admins.mock';
import type {
  AdminInvitation,
  AdminMember,
  AdminsInvitationsData,
  InviteAdminInput,
  ToggleAdminStatusInput,
  UpdateAdminPermissionsInput,
} from '@/types/admins';

export type AdminsScenario = 'empty';

const wait = (ms = 350) => new Promise((resolve) => setTimeout(resolve, ms));

let mockAdmins: AdminMember[] = INITIAL_MOCK_ADMINS.map((a) => ({ ...a, permissions: [...a.permissions] }));
let mockInvitations: AdminInvitation[] = INITIAL_MOCK_INVITATIONS.map((i) => ({ ...i, permissions: [...i.permissions] }));

/** يُستخدم في الاختبارات لإعادة حالة المحاكاة إلى وضعها الابتدائي */
export function resetAdminsMockState() {
  mockAdmins = INITIAL_MOCK_ADMINS.map((a) => ({ ...a, permissions: [...a.permissions] }));
  mockInvitations = INITIAL_MOCK_INVITATIONS.map((i) => ({ ...i, permissions: [...i.permissions] }));
}

function nowTimestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// TODO: ربط الدوال بالـ API الفعلي. بدونه (VITE_USE_MOCKS=false) تفشل بخطأ.
export async function getAdminsAndInvitations(scenario?: AdminsScenario): Promise<AdminsInvitationsData> {
  if (!env.useMocks) throw new Error('admins-api-not-connected');
  await wait();
  if (scenario === 'empty') {
    return {
      admins: mockAdmins.filter((a) => a.isSuperAdmin).map((a) => ({ ...a, permissions: [...a.permissions] })),
      invitations: [],
    };
  }
  return {
    admins: mockAdmins.map((a) => ({ ...a, permissions: [...a.permissions] })),
    invitations: mockInvitations.map((i) => ({ ...i, permissions: [...i.permissions] })),
  };
}

export async function inviteAdmin(input: InviteAdminInput): Promise<AdminInvitation> {
  if (!env.useMocks) throw new Error('admins-api-not-connected');
  await wait(250);
  const normalizedEmail = input.email.trim().toLowerCase();
  const existsInAdmins = mockAdmins.some((a) => a.email.toLowerCase() === normalizedEmail);
  const existsInInvites = mockInvitations.some((i) => i.email.toLowerCase() === normalizedEmail);
  if (existsInAdmins) {
    throw new Error('هذا البريد مسجّل مسبقًا كأدمن في الشركة.');
  }
  if (existsInInvites) {
    throw new Error('توجد دعوة قائمة بالفعل لهذا البريد الإلكتروني.');
  }
  const invitation: AdminInvitation = {
    id: `inv-${Date.now()}`,
    name: input.name.trim(),
    email: normalizedEmail,
    permissions: [...input.permissions],
    sentAt: nowTimestamp(),
    status: 'pending',
    expiresInHours: 24,
  };
  mockInvitations = [invitation, ...mockInvitations];
  return { ...invitation, permissions: [...invitation.permissions] };
}

export async function updateAdminPermissions({ adminId, permissions }: UpdateAdminPermissionsInput): Promise<AdminMember> {
  if (!env.useMocks) throw new Error('admins-api-not-connected');
  await wait(250);
  const target = mockAdmins.find((a) => a.id === adminId);
  if (!target) throw new Error('تعذّر العثور على حساب الأدمن.');
  if (target.isSuperAdmin) throw new Error('لا يمكن تعديل صلاحيات السوبر أدمن.');
  const updated: AdminMember = { ...target, permissions: [...permissions] };
  mockAdmins = mockAdmins.map((a) => (a.id === adminId ? updated : a));
  return { ...updated, permissions: [...updated.permissions] };
}

export async function toggleAdminStatus({ adminId, status }: ToggleAdminStatusInput): Promise<AdminMember> {
  if (!env.useMocks) throw new Error('admins-api-not-connected');
  await wait(250);
  const target = mockAdmins.find((a) => a.id === adminId);
  if (!target) throw new Error('تعذّر العثور على حساب الأدمن.');
  if (target.isSuperAdmin) throw new Error('لا يمكن إيقاف حساب السوبر أدمن.');
  const updated: AdminMember = { ...target, status };
  mockAdmins = mockAdmins.map((a) => (a.id === adminId ? updated : a));
  return { ...updated, permissions: [...updated.permissions] };
}

export async function resendInvitation(invitationId: string): Promise<AdminInvitation> {
  if (!env.useMocks) throw new Error('admins-api-not-connected');
  await wait(250);
  const target = mockInvitations.find((i) => i.id === invitationId);
  if (!target) throw new Error('تعذّر العثور على الدعوة.');
  const updated: AdminInvitation = {
    ...target,
    sentAt: nowTimestamp(),
    status: 'pending',
    expiresInHours: 24,
  };
  mockInvitations = mockInvitations.map((i) => (i.id === invitationId ? updated : i));
  return { ...updated, permissions: [...updated.permissions] };
}

export async function cancelInvitation(invitationId: string): Promise<void> {
  if (!env.useMocks) throw new Error('admins-api-not-connected');
  await wait(250);
  mockInvitations = mockInvitations.filter((i) => i.id !== invitationId);
}
