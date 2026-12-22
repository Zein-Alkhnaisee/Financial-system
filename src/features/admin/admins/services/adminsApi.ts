import { env } from '@/configs/env';
import { resetTwoFactorForAccount } from '@/features/auth/services/adminTwoFactorService';
import {
  cancelInvitationRequest,
  fetchAdminDetails,
  fetchAdminsAndInvitations,
  NOT_SUPPORTED_BY_API,
  patchAdminPermissions,
  resendInvitationRequest,
  sendInvitation,
  setAdminActive,
} from './adminsHttp.ts';
import { MOCK_ADMIN_EXTRAS } from '../mocks/adminDetails.mock.ts';
import { INITIAL_MOCK_ADMINS, INITIAL_MOCK_INVITATIONS } from '../mocks/admins.mock.ts';
import type {
  AdminDetails,
  AdminInvitation,
  AdminMember,
  AdminSession,
  AdminsInvitationsData,
  AdminsScenario,
  InviteAdminInput,
  InviteAdminResult,
  ToggleAdminStatusInput,
  UpdateAdminPermissionsInput,
} from '../types/admins.types.ts';

/** خطأ من الـ API مرتبط بحقل محدد في النموذج ليُعرض تحته بدل أعلى النافذة */
export class AdminsApiError extends Error {
  constructor(message: string, readonly field?: 'email') {
    super(message);
    this.name = 'AdminsApiError';
  }
}

export const INVITE_VALID_HOURS = 48;

const wait = (ms = 350) => new Promise((resolve) => setTimeout(resolve, ms));

let mockAdmins: AdminMember[] = INITIAL_MOCK_ADMINS.map((a) => ({ ...a, permissions: [...a.permissions] }));
let mockInvitations: AdminInvitation[] = INITIAL_MOCK_INVITATIONS.map((i) => ({ ...i, permissions: [...i.permissions] }));

const initialSessions = (): Record<string, AdminSession[]> =>
  Object.fromEntries(Object.entries(MOCK_ADMIN_EXTRAS).map(([id, x]) => [id, x.sessions.map((x) => ({ ...x }))]));
let mockSessions: Record<string, AdminSession[]> = initialSessions();

/** يُستخدم في الاختبارات لإعادة حالة المحاكاة إلى وضعها الابتدائي */
export function resetAdminsMockState() {
  mockAdmins = INITIAL_MOCK_ADMINS.map((a) => ({ ...a, permissions: [...a.permissions] }));
  mockInvitations = INITIAL_MOCK_INVITATIONS.map((i) => ({ ...i, permissions: [...i.permissions] }));
  mockSessions = initialSessions();
}

function nowTimestamp(offsetHours = 0): string {
  const d = new Date(Date.now() + offsetHours * 3_600_000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// الوضع الفعلي (VITE_USE_MOCKS=false) يمر عبر adminsHttp.ts. المحاكاة أدناه للمعاينة والاختبارات فقط.
export async function getAdminsAndInvitations(scenario?: AdminsScenario): Promise<AdminsInvitationsData> {
  if (!env.useMocks) return fetchAdminsAndInvitations();
  await wait();
  if (scenario === 'error') {
    throw new Error('admins-load-failed');
  }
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

export async function inviteAdmin(input: InviteAdminInput): Promise<InviteAdminResult> {
  if (!env.useMocks) {
    try {
      return await sendInvitation(input);
    } catch (error) {
      if ((error as { field?: 'email' }).field === 'email') throw new AdminsApiError((error as Error).message, 'email');
      throw error;
    }
  }
  await wait(250);
  const normalizedEmail = input.email.trim().toLowerCase();
  const existsInAdmins = mockAdmins.some((a) => a.email.toLowerCase() === normalizedEmail);
  const existsInInvites = mockInvitations.some((i) => i.status === 'pending' && i.email.toLowerCase() === normalizedEmail);
  if (existsInAdmins) {
    throw new AdminsApiError('هذا البريد مسجّل مسبقًا كأدمن في الشركة.', 'email');
  }
  if (existsInInvites) {
    throw new AdminsApiError('توجد دعوة قائمة بالفعل لهذا البريد الإلكتروني.', 'email');
  }
  const invitation: AdminInvitation = {
    id: `inv-${Date.now()}`,
    name: input.name.trim(),
    email: normalizedEmail,
    phone: input.phone,
    permissions: [...input.permissions],
    sentAt: nowTimestamp(),
    expiresAt: nowTimestamp(INVITE_VALID_HOURS),
    status: 'pending',
  };
  mockInvitations = [invitation, ...mockInvitations];
  return {
    invitation: { ...invitation, permissions: [...invitation.permissions] },
    inviteUrl: newInviteUrl(),
  };
}

export async function updateAdminPermissions({ adminId, permissions }: UpdateAdminPermissionsInput): Promise<AdminMember> {
  if (!env.useMocks) return patchAdminPermissions(adminId, permissions);
  await wait(250);
  const target = mockAdmins.find((a) => a.id === adminId);
  if (!target) throw new Error('تعذّر العثور على حساب الأدمن.');
  if (target.isSuperAdmin) throw new Error('لا يمكن تعديل صلاحيات السوبر أدمن.');
  const updated: AdminMember = { ...target, permissions: [...permissions] };
  mockAdmins = mockAdmins.map((a) => (a.id === adminId ? updated : a));
  return { ...updated, permissions: [...updated.permissions] };
}

export async function toggleAdminStatus({ adminId, status }: ToggleAdminStatusInput): Promise<AdminMember> {
  if (!env.useMocks) return setAdminActive(adminId, status === 'active');
  await wait(250);
  const target = mockAdmins.find((a) => a.id === adminId);
  if (!target) throw new Error('تعذّر العثور على حساب الأدمن.');
  if (target.isSuperAdmin) throw new Error('لا يمكن إيقاف حساب السوبر أدمن.');
  const updated: AdminMember = { ...target, status };
  if (status === 'suspended') mockSessions = { ...mockSessions, [adminId]: [] };
  mockAdmins = mockAdmins.map((a) => (a.id === adminId ? updated : a));
  return { ...updated, permissions: [...updated.permissions] };
}

function newInviteUrl(): string {
  const token = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  return `https://app.reemlink.com/invite/${token}`;
}

/** يُبطل الرابط السابق ويرسل رابطًا جديدًا صالحًا 48 ساعة بالصلاحيات نفسها */
export async function resendInvitation(invitationId: string): Promise<InviteAdminResult> {
  if (!env.useMocks) return resendInvitationRequest(invitationId);
  await wait(250);
  const target = mockInvitations.find((i) => i.id === invitationId);
  if (!target) throw new Error('تعذّر العثور على الدعوة.');
  const updated: AdminInvitation = {
    ...target,
    sentAt: nowTimestamp(),
    expiresAt: nowTimestamp(INVITE_VALID_HOURS),
    status: 'pending',
  };
  mockInvitations = mockInvitations.map((i) => (i.id === invitationId ? updated : i));
  return { invitation: { ...updated, permissions: [...updated.permissions] }, inviteUrl: newInviteUrl() };
}

/** يُلغي الدعوة: يتوقف رابطها فورًا وتبقى في القائمة بحالة «ملغاة» */
export async function cancelInvitation(invitationId: string): Promise<AdminInvitation> {
  if (!env.useMocks) return cancelInvitationRequest(invitationId);
  await wait(250);
  const target = mockInvitations.find((i) => i.id === invitationId);
  if (!target) throw new Error('تعذّر العثور على الدعوة.');
  const updated: AdminInvitation = { ...target, status: 'canceled' };
  mockInvitations = mockInvitations.map((i) => (i.id === invitationId ? updated : i));
  return { ...updated, permissions: [...updated.permissions] };
}

/** يلغي ربط تطبيق المصادقة؛ يعود الأدمن لدخول بكلمة المرور فقط ولا يُفرض عليه ربط جديد (التحقق الثنائي اختياري) */
export async function resetAdminTwoFactor(adminId: string): Promise<AdminMember> {
  if (!env.useMocks) throw new Error(NOT_SUPPORTED_BY_API);
  await wait(250);
  const target = mockAdmins.find((a) => a.id === adminId);
  if (!target) throw new Error('تعذّر العثور على حساب الأدمن.');
  if (target.isSuperAdmin) throw new Error('لا يمكن إعادة تعيين التحقق الثنائي للسوبر أدمن من هنا.');
  resetTwoFactorForAccount(target.email);
  const updated: AdminMember = { ...target, twoFactorEnabled: false };
  mockSessions = { ...mockSessions, [adminId]: [] };
  mockAdmins = mockAdmins.map((a) => (a.id === adminId ? updated : a));
  return { ...updated, permissions: [...updated.permissions] };
}

/** تفاصيل أدمن واحد لصفحة التفاصيل. يُرجع null إن لم يوجد */
export async function getAdminDetails(adminId: string): Promise<AdminDetails | null> {
  if (!env.useMocks) return fetchAdminDetails(adminId);
  await wait();
  const admin = mockAdmins.find((a) => a.id === adminId);
  if (!admin) return null;
  const extras = MOCK_ADMIN_EXTRAS[adminId] ?? {
    phone: null,
    invitedBy: null,
    openSessions: 0,
    sessions: [],
    suspension: null,
    permissionsUpdatedAt: null,
    permissionsUpdatedBy: null,
    stats: { shareholdersAdded: 0, depositsCount: 0, lastDepositAt: null, depositsTotal: '0.00', depositsCurrency: 'USD' as const },
    operations: [],
    accountEvents: [],
  };
  const sessions = (mockSessions[adminId] ?? extras.sessions).map((x) => ({ ...x }));
  return {
    ...extras,
    sessions,
    openSessions: sessions.length,
    admin: { ...admin, permissions: [...admin.permissions] },
    operations: extras.operations.map((o) => ({ ...o })),
    accountEvents: extras.accountEvents.map((e) => ({ ...e })),
  };
}

/** إنهاء جلسة واحدة مفتوحة لأدمن (يخرج من ذلك الجهاز فقط) */
export async function endAdminSession(adminId: string, sessionId: string): Promise<void> {
  if (!env.useMocks) throw new Error(NOT_SUPPORTED_BY_API);
  await wait(250);
  const list = mockSessions[adminId] ?? [];
  if (!list.some((x) => x.id === sessionId)) throw new Error('تعذّر العثور على هذه الجلسة، ربما انتهت.');
  mockSessions = { ...mockSessions, [adminId]: list.filter((x) => x.id !== sessionId) };
}
