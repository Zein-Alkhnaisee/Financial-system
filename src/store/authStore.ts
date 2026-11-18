import { create } from 'zustand';

export type UserRole = 'admin' | 'shareholder' | null;

export interface AuthUser {
  name: string;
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

// التوكن بالذاكرة فقط؛ لا localStorage ولا sessionStorage ولا cookie.
const EMPTY = { token: null, role: null, user: null, permissions: [] };

export const useAuthStore = create<AuthState>()((set) => ({
  ...EMPTY,
  login: ({ token, role, user, permissions = [] }) => set({ token, role, user, permissions }),
  logout: () => set(EMPTY),
}));
