import { ApiError, apiRequest } from '@/api';
import { env } from '@/configs/env';
import { COMPANY_ADMIN_PERMISSIONS, PERM } from '@/configs/permissions';
import { useAuthStore } from '@/store/authStore';
import { mockAdminSession } from '@/mocks/adminSessions.mock';
import { getTwoFactorAccount } from '../mocks/twoFactorAccount.mock.ts';
import { AuthApiError, type AdminLoginResult, type AdminSession } from '../types/auth.types.ts';
import { createTwoFactorChallenge } from './adminTwoFactorService.ts';

/** ملف الحساب كما يرجعه الـ API (login و me) */
interface ApiAdminProfile {
  id: number;
  name: string;
  email: string;
  is_super_admin: boolean;
  is_platform_admin: boolean;
  permissions: string[];
  tenant: { id: number; name: string } | null;
}

/**
 * يحوّل ملف الـ API إلى جلسة الواجهة. الواجهة تبني التنقل على الصلاحيات، لذلك:
 * مدير المنصة (permissions فارغة من الخادم) ← صلاحية المنصة المعزولة، والسوبر أدمن (واحد لكل شركة)
 * ← كل صلاحيات الشركة.
 */
export function sessionFromProfile(token: string, profile: ApiAdminProfile): AdminSession {
  const permissions = profile.is_platform_admin
    ? [PERM.platformCompaniesView]
    : profile.is_super_admin
      ? [...COMPANY_ADMIN_PERMISSIONS]
      : [...profile.permissions];
  const roleLabel = profile.is_platform_admin ? 'مدير المنصة' : profile.is_super_admin ? 'سوبر أدمن' : 'أدمن';
  return {
    token,
    permissions,
    user: {
      id: profile.id,
      name: profile.name,
      email: profile.email,
      roleLabel,
      isSuperAdmin: profile.is_super_admin,
      isPlatformAdmin: profile.is_platform_admin,
      tenantName: profile.tenant?.name ?? null,
    },
  };
}

/** رموز الخطأ من الخادم ← رموز الشاشات */
function toAuthError(error: unknown): unknown {
  if (!(error instanceof ApiError)) return error;
  switch (error.code) {
    case 'INVALID_CREDENTIALS': return new AuthApiError('invalid-credentials');
    case 'ACCOUNT_SUSPENDED': return new AuthApiError('suspended');
    case 'TENANT_SUSPENDED': return new AuthApiError('company-suspended');
    case 'TOO_MANY_ATTEMPTS':
    case 'TOO_MANY_REQUESTS': return new AuthApiError('rate-limited');
    case 'INVALID_RESET_TOKEN':
    case 'INVITATION_EXPIRED': return new AuthApiError('invite-expired');
    case 'INVITATION_USED': return new AuthApiError('invite-used');
    case 'INVITATION_INVALID':
    case 'INVITATION_CANCELLED': return new AuthApiError('invalid-token');
    default: return error.status === 410 || error.status === 404 ? new AuthApiError('invalid-token') : new AuthApiError('unknown');
  }
}

const wait = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms));

// TODO(F5): ربط الدوال الأربع بالـ API الفعلي. بدونه (VITE_USE_MOCKS=false) تفشل كلها بخطأ unknown.
// عند 401 من أي طلب محمي: logout() ثم التحويل لشاشة الدخول مع state { notice: 'session-expired' }.

/** محاكاة: من دخل بكلمة مرور مؤقتة ولم يغيّرها بعد */
const temporaryLogins = new Map<string, string>();

/**
 * وضع المعاينة (VITE_USE_MOCKS=true) لتجربة كل حالات الشاشة:
 * - كلمة المرور wrong-password  ← بيانات غير صحيحة
 * - بريد يبدأ بـ locked        ← محاولات كثيرة
 * - بريد يبدأ بـ suspended     ← حساب موقوف
 * - بريد يبدأ بـ limited       ← أدمن بصلاحية عرض فقط (limited@reemlink.test)
 * - بريد يبدأ بـ temp          ← كلمة مرور مؤقتة (مسار أول دخول)
 * - أي شيء آخر                 ← دخول ناجح كسوبر أدمن
 * التحقق الثنائي اختياري: المصدر الوحيد هو حالة الحساب المحفوظة (غير المضبوط = معطّل). مفعّل ← تحدّي كود قبل إصدار الجلسة،
 * معطّل ← جلسة مباشرة مع علم يقول هل تُعرض توصية أول دخول (غير حاجبة).
 */
export async function loginAdmin(email: string, password: string): Promise<AdminLoginResult> {
  if (!env.useMocks) {
    try {
      const { data } = await apiRequest<{ token: string; expires_at: string; admin: ApiAdminProfile }>('/admin/auth/login', {
        method: 'POST',
        body: { email, password },
        auth: false,
      });
      // الخادم لا يدعم التحقق الثنائي بعد: جلسة مباشرة بلا توصية
      return { status: 'authenticated', session: sessionFromProfile(data.token, data.admin), showTwoFactorRecommendation: false };
    } catch (error) {
      throw toAuthError(error);
    }
  }
  await wait();
  if (email.startsWith('locked')) throw new AuthApiError('rate-limited');
  if (email.startsWith('suspended')) throw new AuthApiError('suspended');
  if (password === 'wrong-password') throw new AuthApiError('invalid-credentials');
  const account = getTwoFactorAccount(email);
  if (email.startsWith('temp') && !account.enabled) {
    const challengeId = crypto.randomUUID();
    temporaryLogins.set(challengeId, email);
    return { status: 'password-change-required', challengeId, email };
  }
  if (account.enabled) return { status: 'two-factor-required', challengeId: createTwoFactorChallenge(email, 'login'), email };
  return { status: 'authenticated', session: mockAdminSession(email), showTwoFactorRecommendation: !account.recommendationDismissed };
}

/** يغيّر كلمة المرور المؤقتة ويجهّز ربط التطبيق. الجلسة تُستخدم بعد إكمال الربط فقط */
export async function changeTemporaryPassword(challengeId: string, current: string, password: string): Promise<{ session: AdminSession; setupId: string }> {
  void password;
  if (!env.useMocks) throw new AuthApiError('unknown');
  await wait();
  const email = temporaryLogins.get(challengeId);
  if (!email) throw new AuthApiError('invalid-token');
  if (current === 'wrong-password') throw new AuthApiError('invalid-credentials');
  temporaryLogins.delete(challengeId);
  return { session: mockAdminSession(email), setupId: createTwoFactorChallenge(email, 'setup') };
}

/** الرد نفسه سواء كان البريد مسجّلًا أم لا، حتى لا يُكشف وجود الحسابات */
export async function requestPasswordReset(email: string): Promise<void> {
  if (!env.useMocks) {
    try {
      await apiRequest('/admin/auth/forgot-password', { method: 'POST', body: { email }, auth: false });
      return;
    } catch (error) {
      throw toAuthError(error);
    }
  }
  await wait();
}

/** يتحقق من رابط إعادة التعيين ويرجّع البريد المرتبط به لعرضه في الشاشة */
export async function validateResetToken(token: string, mockEmail?: string): Promise<{ email: string }> {
  // الخادم لا يوفر مسار تحقق من الرابط: يُتحقق منه عند الإرسال (INVALID_RESET_TOKEN). البريد يأتي من الرابط نفسه
  if (!env.useMocks) {
    if (!token || !mockEmail) throw new AuthApiError('invalid-token');
    return { email: mockEmail };
  }
  await wait(250);
  if (token === 'expired') throw new AuthApiError('invalid-token');
  return { email: mockEmail || 'super-a@reemlink.test' };
}

export async function resetPassword(token: string, password: string, email = ''): Promise<void> {
  if (!env.useMocks) {
    try {
      await apiRequest('/admin/auth/reset-password', {
        method: 'POST',
        body: { email, token, password, password_confirmation: password },
        auth: false,
      });
      return;
    } catch (error) {
      throw toAuthError(error);
    }
  }
  void password;
  await wait();
  if (token === 'expired') throw new AuthApiError('invalid-token');
}

export interface InviteInfo {
  email: string;
  name: string;
  /** مثل: أدمن مالي */
  roleLabel: string;
  /** عدد الصلاحيات الممنوحة (للعرض فقط) */
  permissionsCount: number;
  companyName?: string;
  invitedBy?: string;
  /** أسماء الصلاحيات الممنوحة بالعربية */
  permissionNames?: string[];
}

/** GET /invitations/{token} (عام). وضع المعاينة: التوكن expired ← رابط غير صالح */
export async function validateInviteToken(token: string): Promise<InviteInfo> {
  if (!env.useMocks) {
    try {
      const { data } = await apiRequest<{
        company_name: string; name: string; email: string; invited_by: string;
        permissions: Array<{ key: string; name_ar: string }>; expires_at: string;
      }>(`/invitations/${encodeURIComponent(token)}`, { auth: false });
      return {
        email: data.email,
        name: data.name,
        roleLabel: 'أدمن',
        permissionsCount: data.permissions.length,
        companyName: data.company_name,
        invitedBy: data.invited_by,
        permissionNames: data.permissions.map((p) => p.name_ar),
      };
    } catch (error) {
      throw toAuthError(error);
    }
  }
  await wait(250);
  if (token === 'expired') throw new AuthApiError('invite-expired');
  if (token === 'used') throw new AuthApiError('invite-used');
  if (token === 'cancelled') throw new AuthApiError('invalid-token');
  return { email: 'omar.haddad@reemlink.com', name: 'عمر حداد', roleLabel: 'أدمن مالي', permissionsCount: 4 };
}

/**
 * POST /invitations/{token}/accept. في الوضع الفعلي يُنشئ الحساب ولا يسجّل الدخول (يعيد null)،
 * وفي وضع المعاينة يعيد جلسة جاهزة.
 */
export async function acceptAdminInvite(token: string, input: { name: string; password: string }): Promise<AdminSession | null> {
  if (!env.useMocks) {
    try {
      await apiRequest('/invitations/' + encodeURIComponent(token) + '/accept', {
        method: 'POST',
        auth: false,
        body: { name: input.name, password: input.password, password_confirmation: input.password },
      });
      return null;
    } catch (error) {
      if (error instanceof ApiError && error.code === 'EMAIL_TAKEN') throw error;
      throw toAuthError(error);
    }
  }
  void input.password;
  await wait();
  if (token === 'expired') throw new AuthApiError('invalid-token');
  const info = await validateInviteToken(token);
  return {
    token: 'mock-invited-admin-token',
    user: { name: input.name.trim(), email: info.email, roleLabel: info.roleLabel },
    permissions: [PERM.shareholdersView, PERM.reportsView],
  };
}


/** ينهي جلسة الخادم الحالية (POST /admin/auth/logout). أفضل جهد: الخروج المحلي يتم دائمًا حتى لو فشل */
export async function revokeAdminSession(token = useAuthStore.getState().token): Promise<void> {
  if (env.useMocks || !token) return;
  try {
    await apiRequest('/admin/auth/logout', { method: 'POST', token });
  } catch {
    // جلسة منتهية أو انقطاع شبكة: لا يمنع الخروج
  }
}

/**
 * بعد تحديث الصفحة: يعيد قراءة الدور والصلاحيات من الخادم (GET /admin/auth/me) بدل الاكتفاء بالمحفوظ.
 * الجلسة الملغاة أو المنتهية (401) يعالجها apiRequest، وانقطاع الشبكة يُبقي المحفوظ.
 */
export async function refreshAdminSession(): Promise<void> {
  const { token, role } = useAuthStore.getState();
  if (env.useMocks || !token || role !== 'admin') return;
  try {
    const { data } = await apiRequest<ApiAdminProfile>('/admin/auth/me');
    if (useAuthStore.getState().token !== token) return; // خرج أو بدّل الحساب أثناء الطلب
    const { user, permissions } = sessionFromProfile(token, data);
    useAuthStore.setState({ user, permissions });
  } catch {
    // انظر التعليق أعلاه
  }
}
