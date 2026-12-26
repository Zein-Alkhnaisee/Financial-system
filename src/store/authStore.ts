import { create } from 'zustand';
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

/** مفتاح لكل وضع، فلا يُرسل توكن تجريبي إلى الخادم */
export const AUTH_STORAGE_KEY = env.useMocks ? 'reemlink-mock-auth' : 'reemlink-auth';
/** وقت آخر نشاط (useInactivitySession)، حتى لا يصفّر تحديث الصفحة مهلة الخمول */
export const ACTIVITY_STORAGE_KEY = 'reemlink-last-activity';

/** الجلسة في sessionStorage: تبقى بعد تحديث الصفحة، وتنتهي بإغلاق التبويب */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      ...EMPTY,
      login: ({ token, role, user, permissions = [] }) => {
        sessionStorage.removeItem(ACTIVITY_STORAGE_KEY);
        set({ token, role, user, permissions });
      },
      logout: () => {
        set(EMPTY);
        queryClient.clear();
        sessionStorage.removeItem(ACTIVITY_STORAGE_KEY);
        useAuthStore.persist.clearStorage();
      },
    }),
    {
      name: AUTH_STORAGE_KEY,
      storage: createJSONStorage(() => sessionStorage),
      partialize: ({ token, role, user, permissions }) => ({ token, role, user, permissions }),
    },
  ),
);
