import type { AuthUser } from '@/store/authStore';

export type AuthErrorCode =
  | 'invalid-credentials'
  | 'rate-limited'
  | 'suspended'
  | 'invalid-token'
  | 'invalid-code'
  | 'invalid-backup-code'
  | 'unknown';

export class AuthApiError extends Error {
  readonly code: AuthErrorCode;
  /** المحاولات المتبقية قبل القفل (للرموز الخاطئة فقط) */
  readonly attemptsLeft?: number;

  constructor(code: AuthErrorCode, attemptsLeft?: number) {
    super(code);
    this.name = 'AuthApiError';
    this.code = code;
    this.attemptsLeft = attemptsLeft;
  }
}

export interface AdminSession {
  token: string;
  user: AuthUser;
  permissions: string[];
}

export interface ShareholderSession {
  token: string;
  user: AuthUser;
}

/**
 * نتيجة كلمة المرور الصحيحة:
 * - التحقق الثنائي غير مفعّل ← تصدر الجلسة مباشرة، مع علم لعرض توصية أول دخول (اختيارية وغير حاجبة)
 * - التحقق الثنائي مفعّل ← لا جلسة بعدها مباشرة. تُصدَر فقط بعد التحقق من كود التطبيق
 * challengeId معرّف تحدٍّ قصير العمر يبقى في ذاكرة الصفحة فقط.
 */
export type AdminLoginResult =
  | { status: 'authenticated'; session: AdminSession; showTwoFactorRecommendation: boolean }
  | { status: 'two-factor-required'; challengeId: string };

export interface TwoFactorSetupData {
  /** مفتاح Base32 لتطبيق المصادقة. يبقى في الذاكرة ولا يُخزَّن */
  secret: string;
}
