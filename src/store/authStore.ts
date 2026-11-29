import { create, type StateCreator } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { env } from '@/configs/env';
import { queryClient } from '@/configs/queryClient';

export type UserRole = 'admin' | 'shareholder' | null;

export interface AuthUser {
  name: string;
  email?: string;
  roleLabel?: string;
  [key: string]: unknown;
}

interface LoginPayload {
  token: string;
  role: Exclude<UserRole, null>;
  user: AuthUser;
  permissions?: string[];
}

interface AuthState {
  token: string | null;
  role: UserRole;
  user: AuthUser | null;
  permissions: string[];
  login: (payload: LoginPayload) => void;
  logout: () => void;
}

const EMPTY = { token: null, role: null, user: null, permissions: [] };

export const MOCK_AUTH_STORAGE_KEY = 'reemlink-mock-auth';

const createAuthState: StateCreator<AuthState> = (set) => ({
  ...EMPTY,
  login: ({ token, role, user, permissions = [] }) => set({ token, role, user, permissions }),
  logout: () => {
    set(EMPTY);
    queryClient.clear();
    (useAuthStore as unknown as { persist?: { clearStorage: () => void } }).persist?.clearStorage();
  },
});

export const useAuthStore = env.useMocks
  ? create<AuthState>()(
    persist(createAuthState, {
      name: MOCK_AUTH_STORAGE_KEY,
      storage: createJSONStorage(() => sessionStorage),
      partialize: ({ token, role, user, permissions }) => ({ token, role, user, permissions }),
    }),
  )
  : create<AuthState>()(createAuthState);