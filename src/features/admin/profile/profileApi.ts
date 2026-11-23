import { env } from '@/configs/env';
import { MOCK_PROFILE_EXTRAS, type ProfileExtras } from '@/mocks/profile.mock';
import { AuthApiError } from '../auth/adminAuthApi.ts';

const wait = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms));

export function getProfileExtras(): ProfileExtras {
    return MOCK_PROFILE_EXTRAS;
}

export async function changePassword(current: string, next: string): Promise<void> {
    void next;
    if (!env.useMocks) throw new AuthApiError('unknown');
    await wait();
    if (current === 'wrong-password') throw new AuthApiError('invalid-credentials');
}