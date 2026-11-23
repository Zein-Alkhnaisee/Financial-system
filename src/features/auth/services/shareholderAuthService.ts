import { env } from '@/configs/env';
import { AuthApiError, type ShareholderSession } from '../types/auth.types.ts';

const wait = (ms = 300) => new Promise((resolve) => setTimeout(resolve, ms));

// TODO: POST /app/auth/request-otp (رسالة عامة سواء كان الرقم مسجلًا أم لا)
export async function requestShareholderOtp(phone: string): Promise<void> {
  void phone;
  if (!env.useMocks) throw new AuthApiError('unknown');
  await wait();
}

// TODO: POST /app/auth/verify-otp
export async function verifyShareholderOtp(phone: string, code: string): Promise<ShareholderSession> {
  void phone;
  void code;
  if (!env.useMocks) throw new AuthApiError('unknown');
  await wait();
  return {
    token: 'mock-shareholder-token',
    user: { name: 'أحمد', roleLabel: 'مساهم' },
  };
}
