import { env } from '@/configs/env';
import { AuthApiError, moveTwoFactorAccount } from '@/features/auth';
import { MOCK_PROFILE_EXTRAS, type ProfileExtras } from '../mocks/profile.mock.ts';

const wait = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms));

export function getProfileExtras(): ProfileExtras {
    return MOCK_PROFILE_EXTRAS;
}

export async function updateProfileName(name: string): Promise<void> {
    void name;
    if (!env.useMocks) throw new AuthApiError('unknown');
    await wait();
}

export async function endSession(sessionId: string): Promise<void> {
    void sessionId;
    if (!env.useMocks) throw new AuthApiError('unknown');
    await wait();
}

export async function changePassword(current: string, next: string): Promise<void> {
    void next;
    if (!env.useMocks) throw new AuthApiError('unknown');
    await wait();
    if (current === 'wrong-password') throw new AuthApiError('invalid-credentials');
}

/** يرسل رمز تحقق إلى البريد الجديد بعد التأكد من كلمة المرور. البريد الحالي يبقى فعالًا */
export async function requestEmailChange(newEmail: string, password: string): Promise<void> {
    void newEmail;
    if (!env.useMocks) throw new AuthApiError('unknown');
    await wait();
    if (password === 'wrong-password') throw new AuthApiError('invalid-credentials');
}

export async function confirmEmailChange(currentEmail: string, newEmail: string, code: string): Promise<void> {
    if (!env.useMocks) throw new AuthApiError('unknown');
    await wait();
    if (code === '000000') throw new AuthApiError('invalid-code');
    moveTwoFactorAccount(currentEmail, newEmail);
}
