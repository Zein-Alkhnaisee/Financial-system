import { env } from '@/configs/env';
import { mockAdminSession } from '@/mocks/adminSessions.mock';
import type { AuthUser } from '@/store/authStore';

export type AuthErrorCode = 'invalid-credentials' | 'rate-limited' | 'suspended' | 'invalid-token' | 'unknown';

export class AuthApiError extends Error {
  readonly code: AuthErrorCode;
  constructor(code: AuthErrorCode) {
    super(code);
    this.name = 'AuthApiError';
    this.code = code;
  }
}

export interface AdminSession {
  token: string;
  user: AuthUser;
  permissions: string[];
}

const wait = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms));

// TODO(F5): ربط الدوال الأربع بالـ API الفعلي. بدونه (VITE_USE_MOCKS=false) تفشل كلها بخطأ unknown.
// عند 401 من أي طلب محمي: logout() ثم التحويل لشاشة الدخول مع state { notice: 'session-expired' }.

/**
 * وضع المعاينة (VITE_USE_MOCKS=true) لتجربة كل حالات الشاشة:
 * - كلمة المرور wrong-password  ← بيانات غير صحيحة
 * - بريد يبدأ بـ locked        ← محاولات كثيرة
 * - بريد يبدأ بـ suspended     ← حساب موقوف
 * - بريد يبدأ بـ limited       ← أدمن بصلاحية عرض فقط (limited@reemlink.test)
 * - أي شيء آخر                 ← دخول ناجح كسوبر أدمن
 */
export async function loginAdmin(email: string, password: string): Promise<AdminSession> {
  if (!env.useMocks) throw new AuthApiError('unknown');
  await wait();
  if (email.startsWith('locked')) throw new AuthApiError('rate-limited');
  if (email.startsWith('suspended')) throw new AuthApiError('suspended');
  if (password === 'wrong-password') throw new AuthApiError('invalid-credentials');
  return mockAdminSession(email);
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
