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

export interface ShareholderSession {
  token: string;
  user: AuthUser;
}
