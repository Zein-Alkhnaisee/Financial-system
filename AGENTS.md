# AGENTS.md — Reemlink Frontend Context Map

> **Agent Operating Rules (Token-Saving Protocol)**
> 1. **Read this file first** before running directory scans or broad searches. Use the file map below to jump directly to target files.
> 2. **Keep this file updated after every edit** that adds, renames, or removes a route, screen, feature module, design-system component, permission, mock, type, hook, or convention.
> 3. **Keep entries concise** — paths, responsibilities, and contracts only (no long prose).

---

## 1. Tech Stack & Commands

- **Stack:** React 18, TypeScript 5.8, Vite 8, Tailwind CSS 4, React Router 7, TanStack Query 5, Zustand 5, Zod 4, Lucide icons, Vitest + Testing Library, Electron 45 (`electron-vite`).
- **UI Direction & Theme:** Arabic RTL (`dir="rtl"`), light/dark/system via `ThemeProvider` and CSS tokens (`--bg`, `--surface`, `--primary`, `--accent`, etc.). Numbers, amounts, dates, emails, and phones render LTR (`dir="ltr"` / `<bdi dir="ltr">`).
- **Path alias:** `@/*` → `src/*`.

```bash
npm run dev:admin     # Admin web dev server (mode=admin)
npm run dev:web       # Shareholder web dev server (mode=shareholder)
npm run dev:desktop   # Admin Electron app
npm run typecheck     # tsc --noEmit
npm run lint          # eslint .
npm test              # vitest run
npm run build:admin   # Production admin build -> dist/admin
npm run build:web     # Production shareholder build -> dist/web
```

---

## 2. Non-Negotiable Project Rules

1. **Money is always `string`** (never `number`), rendered exclusively via `<Amount />`. Never sum across currencies (`USD`, `EUR`, `GOLD`).
2. **Async screens use `<AsyncState />`** (`isLoading`, `isError`, `isEmpty`, `onRetry`).
3. **Financial & destructive actions require `<ConfirmDialog />`** (financial ones display the amount).
4. **Semantic color separation:** Capital uses `capital` token; profit uses `success` token — never swap.
5. **Centralized permissions & paths:** Always reference `PERM` (`src/configs/permissions.ts`) and `PATHS` (`src/configs/paths.ts`); never hardcode permission strings or route paths.
6. **React Hook lint rule:** Avoid synchronous `setState` inside `useEffect` (`react-hooks/set-state-in-effect`). Reset dialog state by conditional mounting or `key` prop.
7. **Mock mode (`VITE_USE_MOCKS=true`):** API modules check `env.useMocks` and throw when `false` until real endpoints are wired. Support `?preview=loading` and `?preview=empty` where applicable.

---

## 3. Core Architecture Map

| Area | Path | Responsibility |
|---|---|---|
| Entry & App | `src/main.tsx`, `src/App.tsx` | App bootstrap, providers (`ThemeProvider`, `QueryClientProvider`, router) |
| Env & Query | `src/configs/env.ts`, `src/configs/queryClient.ts` | `env.apiUrl`, `env.useMocks`, React Query defaults |
| Paths | `src/configs/paths.ts` | All `/admin/*` and `/app/*` route constants (`PATHS`) |
| Navigation | `src/configs/navigation.ts` | `ADMIN_NAV` and `SHAREHOLDER_NAV` sidebar items + permission gates |
| Permissions | `src/configs/permissions.ts` | `PERM` keys (`shareholders.view`, `shareholders.create`, `capital.deposit`, `statements.view`, `profits.distribute`, `invites.manage`, `security.view`, `audit.view`) + `can()` |
| Auth Store | `src/store/authStore.ts` | Zustand `useAuthStore` (`token`, `role`, `user`, `permissions`, `login`, `logout`) persisted in `sessionStorage` in mock mode |
| Hooks | `src/hooks/useCan.ts`, `useDebouncedValue.ts`, `useOnline.ts`, `usePagination.ts` | Permission helper, debounce, online status, shared table pagination |
| Shared Components | `src/components/AsyncState.tsx`, `ComingSoon.tsx`, `OfflineBanner.tsx` | Async wrapper, placeholder screen, offline banner |
| Utils | `src/utils/amount.ts`, `currency.ts`, `date.ts` | Money formatting, currency labels, Arabic date & `hoursLabel` helpers |
| Layouts | `src/layouts/DashboardLayout/` (`DashboardLayout.tsx`, `HeaderActionsContext.tsx`, `UserMenu.tsx`) | Shared sidebar + sticky header + `useHeaderActions()` slot for page-level header buttons |
| Role Layouts | `src/layouts/AdminLayout/`, `ShareholderLayout/`, `AuthLayout/` | Role-specific wrappers around `DashboardLayout` and auth shell |
| i18n & Locales | `src/i18n/index.ts`, `src/locales/ar/translation.json`, `src/locales/en/translation.json` | Arabic/English i18next setup |
| Routes | `src/routes/index.tsx`, `admin.routes.tsx`, `shareholder.routes.tsx`, `RoleRoute.tsx`, `RootRedirect.tsx` | Lazy-loaded route trees and role guards |

---

## 4. Design System (`src/design-system/`)

Import all UI primitives from `@/design-system`:
- **Tokens & CSS:** `tokens.css`, `tokens.json`, `ThemeProvider.tsx`, `components/_styles.ts` (all components use Tailwind CSS 4 utilities; global view-transition/sidebar rules live in `src/styles/base.css` and `src/styles/theme.css`).
- **Components:** `Alert`, `Amount`, `Button` (`primary` | `secondary` | `accent` | `ghost` | `danger`), `Checkbox`, `ConfirmDialog`, `DataTable`, `DatePicker`, `DropdownMenu`, `EmptyState`, `FilterBar`, `FormDialog`, `Header`, `Pagination`, `PhoneInput`, `SearchInput`, `Select`, `Sidebar`, `Skeleton`, `StatCard`, `StatusBadge`, `Stepper`, `Switch`, `Tabs`, `Textarea`, `TextField`, `ThemeToggle`, `Toast`, `WalletCard`.
- **Preview route:** `src/features/design-system-preview/DesignSystemPage.tsx`.

---

## 5. Features & Route Status

### Admin (`/admin/*` — `src/routes/admin.routes.tsx`)
| Route | Label | Status | Files |
|---|---|---|---|
| `/admin/login`, `/admin/forgot-password`, `/admin/reset-password` | Auth | Implemented (mock) | `src/features/admin/auth/*` |
| `/admin/home` | الرئيسية | Implemented (mock) | `src/features/admin/dashboard/*`, `src/types/dashboard.ts`, `src/mocks/dashboard.mock.ts` |
| `/admin/shareholders` | المساهمون | Starter | `src/features/admin/shareholders/ShareholdersPage.tsx` |
| `/admin/shareholders/new` | إضافة مساهم | `ComingSoon` | `src/routes/admin.routes.tsx` |
| `/admin/statements` | كشف حساب | `ComingSoon` | `src/routes/admin.routes.tsx` |
| `/admin/profits` | توزيع الأرباح | `ComingSoon` | `src/routes/admin.routes.tsx` |
| `/admin/security` | الأدمن والدعوات | Implemented (mock) | `src/features/admin/admins/*` (`AdminsInvitationsPage`, `InviteAdminDialog`, `EditPermissionsDialog`, `PermissionChips`, `adminsApi`, `schemas`), `src/types/admins.ts`, `src/mocks/admins.mock.ts` |
| `/admin/audit-logs` | سجل التدقيق | `ComingSoon` | `src/routes/admin.routes.tsx` |
| `/admin/profile` | الملف الشخصي | Implemented (mock) | `src/features/admin/profile/*` (`ProfilePage`, `ChangePasswordDialog`, `profileApi`, `schemas`), `src/mocks/profile.mock.ts` |

### Shareholder (`/app/*` — `src/routes/shareholder.routes.tsx`)
| Route | Status | Files |
|---|---|---|
| `/app/login` | Starter | `src/features/shareholder/auth/ShareholderLoginPage.tsx` |
| `/app/wallet` | Starter | `src/features/shareholder/wallet/WalletPage.tsx` |

---

## 6. Mock Sessions & Test Accounts (`VITE_USE_MOCKS=true`)

Defined in `src/mocks/adminSessions.mock.ts`:
- `limited@reemlink.test` → Regular admin (`رامي عيسى`, read-only base permissions: `shareholders.view`, `statements.view`, `audit.view`).
- Any other email (e.g. `super-a@reemlink.test`) → Super Admin (`سامر خليل`, all permissions).
- Auth test cases: password `wrong-password`, email `locked*`, email `suspended*`, reset link `?token=expired`.

---

## 7. Recent Change Log (Keep Last ~10 Entries)

- **2026-11-23 (`feat/admins-invitations`):** Merged `origin/main` (`d50a0fe` — i18n foundation, Tailwind-only design system, and `ProfilePage`), migrating custom `ThemeToggle`, `Pagination`, `UserMenu`, `Tabs`, and dark `Sidebar` polish to Tailwind CSS 4.
- **2026-11-23 (`feat/admins-invitations`):** Refined dark-mode sidebar palette (`tokens.css`, `tokens.json`, `components.css`) and embedded shared `Pagination` (`Pagination.tsx`, `usePagination.ts`) as an integrated bottom footer for Admins & Invitations on `/admin/security`.
- **2026-11-23 (`feat/admins-invitations`):** Redesigned header profile pill & dropdown (`UserMenu.tsx`, `components.css`) with branded avatar, online dot, animated chevron, role pill, and Lucide menu icons.
- **2026-11-23 (`feat/admins-invitations`):** Upgraded `ThemeToggle` (`ThemeToggle.tsx`) to an animated Sun/Moon button with an 850ms circular View Transitions API reveal expanding from the button across the viewport.
- **2026-11-23 (`feat/admins-invitations`):** Added full **الأدمن والدعوات** page (`/admin/security`) with Admins & Invitations tabs, Invite Admin & Edit Permissions dialogs, suspend/reactivate & cancel confirmation dialogs, `PERM.capitalDeposit`, `HeaderActionsContext` (`useHeaderActions`), and 5 integration tests.
