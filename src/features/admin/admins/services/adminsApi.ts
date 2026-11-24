import { env } from '@/configs/env';
import { MOCK_ADMIN_EXTRAS } from '../mocks/adminDetails.mock.ts';
import { INITIAL_MOCK_ADMINS, INITIAL_MOCK_INVITATIONS } from '../mocks/admins.mock.ts';
import type {
  AdminDetails,
  AdminInvitation,
  AdminMember,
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

/** يُستخدم في الاختبارات لإعادة حالة المحاكاة إلى وضعها الابتدائي */
export function resetAdminsMockState() {
  mockAdmins = INITIAL_MOCK_ADMINS.map((a) => ({ ...a, permissions: [...a.permissions] }));
  mockInvitations = INITIAL_MOCK_INVITATIONS.map((i) => ({ ...i, permissions: [...i.permissions] }));
}

function nowTimestamp(offsetHours = 0): string {
  const d = new Date(Date.now() + offsetHours * 3_600_000);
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

export async function inviteAdmin(input: InviteAdminInput): Promise<InviteAdminResult> {
  if (!env.useMocks) throw new Error('admins-api-not-connected');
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

function newInviteUrl(): string {
  const token = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  return `https://app.reemlink.com/invite/${token}`;
}

/** يُبطل الرابط السابق ويرسل رابطًا جديدًا صالحًا 48 ساعة بالصلاحيات نفسها */
export async function resendInvitation(invitationId: string): Promise<InviteAdminResult> {
  if (!env.useMocks) throw new Error('admins-api-not-connected');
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
  if (!env.useMocks) throw new Error('admins-api-not-connected');
  await wait(250);
  const target = mockInvitations.find((i) => i.id === invitationId);
  if (!target) throw new Error('تعذّر العثور على الدعوة.');
  const updated: AdminInvitation = { ...target, status: 'canceled' };
  mockInvitations = mockInvitations.map((i) => (i.id === invitationId ? updated : i));
  return { invitation: { ...updated, permissions: [...updated.permissions] }, inviteUrl: newInviteUrl() };
}

/** يُلغي الدعوة: يتوقف رابطها فورًا وتبقى في القائمة بحالة «ملغاة» */
export async function cancelInvitation(invitationId: string): Promise<AdminInvitation> {
  if (!env.useMocks) throw new Error('admins-api-not-connected');
  await wait(250);
  const target = mockInvitations.find((i) => i.id === invitationId);
  if (!target) throw new Error('تعذّر العثور على الدعوة.');
  const updated: AdminInvitation = { ...target, status: 'canceled' };
  mockInvitations = mockInvitations.map((i) => (i.id === invitationId ? updated : i));
  return { ...updated, permissions: [...updated.permissions] };
}

/** يلغي ربط تطبيق المصادقة؛ يُطلب من الأدمن إعداده من جديد عند دخوله التالي */
export async function resetAdminTwoFactor(adminId: string): Promise<AdminMember> {
  if (!env.useMocks) throw new Error('admins-api-not-connected');
  await wait(250);
  const target = mockAdmins.find((a) => a.id === adminId);
  if (!target) throw new Error('تعذّر العثور على حساب الأدمن.');
  if (target.isSuperAdmin) throw new Error('لا يمكن إعادة تعيين التحقق الثنائي للسوبر أدمن من هنا.');
  const updated: AdminMember = { ...target, twoFactorEnabled: false };
  mockAdmins = mockAdmins.map((a) => (a.id === adminId ? updated : a));
  return { ...updated, permissions: [...updated.permissions] };
}

/** يلغي ربط تطبيق المصادقة؛ يُطلب من الأدمن إعداده من جديد عند دخوله التالي */
export async function resetAdminTwoFactor(adminId: string): Promise<AdminMember> {
  if (!env.useMocks) throw new Error('admins-api-not-connected');
  await wait(250);
  const target = mockAdmins.find((a) => a.id === adminId);
  if (!target) throw new Error('تعذّر العثور على حساب الأدمن.');
  if (target.isSuperAdmin) throw new Error('لا يمكن إعادة تعيين التحقق الثنائي للسوبر أدمن من هنا.');
  const updated: AdminMember = { ...target, twoFactorEnabled: false };
  mockAdmins = mockAdmins.map((a) => (a.id === adminId ? updated : a));
  return { ...updated, permissions: [...updated.permissions] };
}

/** تفاصيل أدمن واحد لصفحة التفاصيل. يُرجع null إن لم يوجد */
export async function getAdminDetails(adminId: string): Promise<AdminDetails | null> {
  if (!env.useMocks) throw new Error('admins-api-not-connected');
  await wait();
  const admin = mockAdmins.find((a) => a.id === adminId);
  if (!admin) return null;
  const extras = MOCK_ADMIN_EXTRAS[adminId] ?? {
    phone: null,
    invitedBy: null,
    openSessions: 0,
    suspension: null,
    permissionsUpdatedAt: null,
    permissionsUpdatedBy: null,
    stats: { shareholdersAdded: 0, depositsCount: 0, lastDepositAt: null, depositsTotal: '0.00', depositsCurrency: 'USD' as const },
    operations: [],
    accountEvents: [],
  };
  return {
    ...extras,
    admin: { ...admin, permissions: [...admin.permissions] },
    operations: extras.operations.map((o) => ({ ...o })),
    accountEvents: extras.accountEvents.map((e) => ({ ...e })),
  };
}
