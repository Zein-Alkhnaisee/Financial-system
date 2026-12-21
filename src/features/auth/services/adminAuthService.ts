import { env } from '@/configs/env';
import { mockAdminSession } from '@/mocks/adminSessions.mock';
import { getTwoFactorAccount } from '../mocks/twoFactorAccount.mock.ts';
import { AuthApiError, type AdminLoginResult, type AdminSession } from '../types/auth.types.ts';
import { createTwoFactorChallenge } from './adminTwoFactorService.ts';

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
  if (!env.useMocks) throw new AuthApiError('unknown');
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
  void email;
  if (!env.useMocks) throw new AuthApiError('unknown');
  await wait();
}

/** يتحقق من رابط إعادة التعيين ويرجّع البريد المرتبط به لعرضه في الشاشة */
export async function validateResetToken(token: string, mockEmail?: string): Promise<{ email: string }> {
  if (!env.useMocks) throw new AuthApiError('unknown');
  await wait(250);
  if (token === 'expired') throw new AuthApiError('invalid-token');
  return { email: mockEmail || 'super-a@reemlink.test' };
}

export async function resetPassword(token: string, password: string): Promise<void> {
  void password;
  if (!env.useMocks) throw new AuthApiError('unknown');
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
}

/** TODO: GET /admin/invitations/:token. وضع المعاينة: التوكن expired ← رابط غير صالح */
export async function validateInviteToken(token: string): Promise<InviteInfo> {
  if (!env.useMocks) throw new AuthApiError('unknown');
  await wait(250);
  if (token === 'expired') throw new AuthApiError('invalid-token');
  return { email: 'omar.haddad@reemlink.com', name: 'عمر حداد', roleLabel: 'أدمن مالي', permissionsCount: 4 };
}

/** TODO: POST /admin/invitations/:token/accept. يُنشئ الحساب ويعيد جلسة جاهزة */
export async function acceptAdminInvite(token: string, input: { name: string; password: string }): Promise<AdminSession> {
  void input.password;
  if (!env.useMocks) throw new AuthApiError('unknown');
  await wait();
  if (token === 'expired') throw new AuthApiError('invalid-token');
  const info = await validateInviteToken(token);
  return {
    token: 'mock-invited-admin-token',
    user: { name: input.name.trim(), email: info.email, roleLabel: info.roleLabel },
    permissions: ['shareholders.view', 'statements.view'],
  };
}
