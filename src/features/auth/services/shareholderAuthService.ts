import { env } from '@/configs/env';
import { toWesternDigits } from '@/utils';
import { AuthApiError, type OtpRequestResult, type ShareholderSession } from '../types/auth.types.ts';

const wait = (ms = 300) => new Promise((resolve) => setTimeout(resolve, ms));

/** محاكاة فقط: الرمز الذي يُرفض دائمًا، وعدد المحاولات قبل الإيقاف المؤقت */
export const MOCK_INVALID_OTP = '000000';
const MOCK_MAX_ATTEMPTS = 5;
const MOCK_RESEND_SECONDS = 60;
let mockAttemptsLeft = MOCK_MAX_ATTEMPTS;

export function resetShareholderAuthMockState() {
  mockAttemptsLeft = MOCK_MAX_ATTEMPTS;
}

// TODO: POST /app/auth/request-otp (رسالة عامة سواء كان الرقم مسجلًا أم لا)
export async function requestShareholderOtp(phone: string): Promise<OtpRequestResult> {
  void phone;
  if (!env.useMocks) throw new AuthApiError('unknown');
  await wait();
  mockAttemptsLeft = MOCK_MAX_ATTEMPTS;
  return { resendAfterSeconds: MOCK_RESEND_SECONDS };
}

// TODO: POST /app/auth/verify-otp
export async function verifyShareholderOtp(phone: string, code: string): Promise<ShareholderSession> {
  void phone;
  if (!env.useMocks) throw new AuthApiError('unknown');
  await wait();
  if (mockAttemptsLeft <= 0) throw new AuthApiError('rate-limited');
  if (toWesternDigits(code) === MOCK_INVALID_OTP) {
    mockAttemptsLeft -= 1;
    throw new AuthApiError(mockAttemptsLeft > 0 ? 'invalid-code' : 'rate-limited', mockAttemptsLeft);
  }
  return {
    token: 'mock-shareholder-token',
    user: { name: 'رنا الحسن', roleLabel: 'مساهم', accountNumber: '101000245', phone: phone || '+963933765210' },
  };
}
