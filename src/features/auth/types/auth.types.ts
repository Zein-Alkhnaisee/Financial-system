import type { AuthUser } from '@/store/authStore';

export type AuthErrorCode =
  | 'invalid-credentials'
  | 'rate-limited'
  | 'suspended'
  | 'company-suspended'
  | 'invalid-token'
  | 'invite-expired'
  | 'invite-used'
  | 'invalid-code'
  | 'invalid-backup-code'
  | 'unknown';

export class AuthApiError extends Error {
  readonly code: AuthErrorCode;
  /** المحاولات المتبقية قبل القفل (أكواد التحقق الثنائي) */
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

/** نتيجة كلمة المرور الصحيحة: جلسة مباشرة (التحقق الثنائي معطّل) أو تحدّي كود (مفعّل) */
export type AdminLoginResult =
  | { status: 'authenticated'; session: AdminSession; showTwoFactorRecommendation: boolean }
  | { status: 'two-factor-required'; challengeId: string; email: string }
  /** كلمة مرور مؤقتة: لا جلسة قبل تغييرها وربط التطبيق */
  | { status: 'password-change-required'; challengeId: string; email: string };

export interface TwoFactorSetupData {
  secret: string;
}

export interface ShareholderSession {
  token: string;
  user: AuthUser;
}

/** نتيجة طلب رمز الدخول: متى يُسمح بإعادة الإرسال (الرسالة نفسها سواء كان الرقم مسجّلًا أم لا) */
export interface OtpRequestResult {
  resendAfterSeconds: number;
}
