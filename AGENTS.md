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
| Paths | `src/configs/paths.ts` | All `/admin/*` and `/app/*` route constants (`PATHS`) + `adminDetailsPath(id)` |
| Navigation | `src/configs/navigation.ts` | `ADMIN_NAV` and `SHAREHOLDER_NAV` sidebar items + permission gates |
| Permissions | `src/configs/permissions.ts` | `PERM` keys (`shareholders.view`, `shareholders.create`, `shareholders.edit`, `shareholders.suspend`, `capital.deposit`, `requests.process`, `statements.view`, `profits.distribute`, `invites.manage`, `security.view`, `audit.view`) + `can()` |
| Auth Store | `src/store/authStore.ts` | Zustand `useAuthStore` (`token`, `role`, `user`, `permissions`, `login`, `logout`) persisted in `sessionStorage` in mock mode |
| Hooks | `src/hooks/useCan.ts`, `useDebouncedValue.ts`, `useOnline.ts`, `usePagination.ts`, `useCountdown.ts` | Permission helper, debounce, online status, shared table pagination, clock-based countdown (`useCountdown`, `formatClock`) |
| Shared Components | `src/components/AsyncState.tsx`, `ComingSoon.tsx`, `OfflineBanner.tsx` | Async wrapper, placeholder screen, offline banner |
| Utils | `src/utils/amount.ts`, `currency.ts`, `date.ts` | Money formatting, currency labels, Arabic date & `hoursLabel` helpers |
| Layouts | `src/layouts/DashboardLayout/` (`DashboardLayout.tsx`, `HeaderActionsContext.tsx`, `UserMenu.tsx`) | Shared sidebar (mobile drawer below `lg`) + sticky header; `useHeaderActions(node)` for header buttons (memoize the node) and `useHeaderMeta({title, breadcrumb})` to override title/breadcrumb |
| Role Layouts | `src/layouts/AdminLayout/`, `ShareholderLayout/`, `AuthLayout/` | Role-specific wrappers around `DashboardLayout` and auth shell. `ShareholderLayout` استثناء: شريط علوي داكن بزخرفة `layouts/brandPattern.ts` (بدون sidebar) + جلسة خمول 15 دقيقة (`features/shareholder/session/`: تنبيه 45 ث ثم خروج تلقائي إلى `/app/login` بـ `state.notice='session-expired'`) |
| i18n & Locales | `src/i18n/index.ts`, `src/locales/ar/translation.json`, `src/locales/en/translation.json` | Arabic/English i18next setup |
| Routes | `src/routes/index.tsx`, `admin.routes.tsx`, `shareholder.routes.tsx`, `RoleRoute.tsx`, `RootRedirect.tsx` | Lazy-loaded route trees and role guards |

---

## 4. UI Kit / Design System (`src/ui/`)

Import all UI primitives from `@/ui`:
- **Structure:** `components/` (primitives + `_styles.ts`), `theme/` (`ThemeProvider.tsx`), `tokens/` (`tokens.css`, `tokens.json`), `lib/` (`cx.ts`), and `index.ts` barrel. Global view-transition/sidebar rules live in `src/styles/base.css` and `src/styles/theme.css`.
- **Components:** `Alert`, `Amount`, `Button` (`primary` | `secondary` | `accent` | `ghost` | `danger`), `Checkbox`, `ConfirmDialog`, `CountrySelect` (+ `Flag`, `COUNTRIES`; inline SVG flags), `DataTable`, `ResponsiveDataTable` (table ≥ md, cards on mobile), `DatePicker`, `DropdownMenu`, `EmptyState`, `FilterBar`, `FormDialog`, `Header`, `LanguageToggle`, `Pagination`, `PhoneInput` (country picker, auto-detects `+`/`00` prefixes), `SearchInput`, `Select`, `Sidebar`, `Skeleton`, `StatCard`, `StatusBadge`, `Stepper`, `Switch`, `Tabs`, `Textarea`, `TextField`, `ThemeToggle`, `Toast`, `WalletCard`.
- **Preview route:** `src/features/design-system-preview/DesignSystemPage.tsx`.

---

## 5. Features & Route Status (Feature-Based Architecture)

Every feature under `src/features/` follows a self-contained folder structure (`index.ts`, `pages/`, `components/`, `hooks/`, `services/`, `schemas/`, `types/`, `utils/`, `mocks/` as needed). External code imports from the feature's public `index.ts`.

### Shared Auth (`src/features/auth/`)
| Route | Label | Status | Feature Folder |
|---|---|---|---|
| `/admin/login`, `/admin/forgot-password`, `/admin/reset-password`, `/app/login` | Admin & Shareholder Auth | Implemented (mock) | `src/features/auth/` (`index.ts`, `pages/`, `components/`, `services/` (`adminAuthService`, `shareholderAuthService`), `schemas/`, `types/`, `utils/`). Shareholder login = `ShareholderLoginPage` (phone step `ShareholderPhoneStep` → 6-box OTP step `ShareholderOtpStep` + `OtpBoxes`, auto-verifies on the 6th digit) inside `ShareholderAuthShell` (`AuthSplitLayout` with `balanced`, `tagline`, `visual`); i18n under `shareholderAuth.*`; policy constants in `utils/shareholderSession.ts` |

### Admin (`/admin/*` — `src/routes/admin.routes.tsx`)
| Route | Label | Status | Feature Folder |
|---|---|---|---|
| `/admin/home` | الرئيسية | Implemented (mock) | `src/features/admin/dashboard/` (`index.ts`, `pages/`, `components/`, `services/`, `types/`, `mocks/`) |
| `/admin/shareholders` | المساهمون | Implemented (mock) | `src/features/admin/shareholders/` (`index.ts`, `pages/`, `components/`, `services/`, `types/`, `mocks/`) |
| `/admin/shareholders/new` | إضافة مساهم | `ComingSoon` | `src/routes/admin.routes.tsx` |
| `/admin/capital-analysis` | تحليل رؤوس الأموال | Implemented (mock) | `src/features/admin/capital-analysis/` (`index.ts`, `pages/`, `components/`, `hooks/`, `services/`, `types/`, `utils/`, `mocks/`) |
| `/admin/statements` | كشف حساب | Implemented (mock) | `src/features/admin/statements/` (`index.ts`, `pages/`, `components/`, `hooks/`, `services/`, `types/`, `utils/`, `mocks/`) |
| `/admin/profits`, `/admin/profits/new` | توزيع الأرباح | Implemented (4-step wizard, mock) | `src/features/admin/profits/` (`index.ts`, `pages/`, `components/`, `utils/`, `types/`, `mocks/`) |
| `/admin/security` | الأدمن والدعوات | Implemented (mock) | `src/features/admin/admins/` (`index.ts`, `pages/`, `components/`, `hooks/`, `services/`, `schemas/`, `types/`, `mocks/`) |
| `/admin/security/admins/:adminId` | تفاصيل الأدمن | Implemented (mock) | `src/features/admin/admins/pages/AdminDetailsPage.tsx` (`useAdminDetails`, `AdminDetailsSections.tsx`, `mocks/adminDetails.mock.ts`) |
| `/admin/audit-logs` | سجل التدقيق | `ComingSoon` | `src/routes/admin.routes.tsx` |
| `/admin/settings` | الإعدادات | Implemented (4 tabs, mock) | `src/features/admin/settings/` (`index.ts`, `pages/`, `components/`, `hooks/`, `services/`, `schemas/`, `types/`, `mocks/`) |
| `/admin/profile` | الملف الشخصي | Implemented (mock) | `src/features/admin/profile/` (`index.ts`, `pages/`, `components/`, `services/`, `schemas/`, `mocks/`) |

### Shareholder (`/app/*` — `src/routes/shareholder.routes.tsx`)
| Route | Status | Feature Folder |
|---|---|---|
| `/app/wallet` | Done (mock) | `src/features/shareholder/wallet/` (`pages/`, `components/`, `hooks/`, `services/`, `mocks/`, `types/`) — لوحة الرصيد الداكنة (`HeroSection`)، المتاح للسحب، الأرباح الشهرية، آخر الحركات، الطلب المعلّق، جرس الإشعارات؛ زر إخفاء الأرصدة في الشريط العلوي ويصل للصفحة عبر `useOutletContext` |
| `/app/withdraw-profit` | Done (mock) | `src/features/shareholder/requests/` (`pages/WithdrawProfitPage`, `components/` (`AmountInputCard`, `RequestSummaryCard`, `RequestOtpDialog`, `RequestSubmittedCard`), `services/`, `utils/moneyMath.ts`, `types/`) — سحب الربح بالحد الأدنى (`100.00 USD`)، النسب السريعة، طرق الاستلام، تأكيد برمز واتساب جديد (6 خانات)، وشاشة `وصل طلبك` مع حجز فوري للمبلغ في المحفظة |
| `/app/reinvest` | Done (mock) | `src/features/shareholder/requests/pages/ReinvestPage.tsx` — إضافة الربح لرأس المال مع معاينة رأس المال قبل/بعد وتأكيد OTP |
| `/app/withdraw-capital` | Done (mock) | `src/features/shareholder/requests/pages/WithdrawCapitalPage.tsx` + `OpenCapitalRequestCard.tsx` — سحب رأس المال بخطوات مهلة الـ 30 يومًا وتأكيد OTP، وشاشة `لديك طلب سحب رأس مال قائم` (أو `?preview=open`) |
| `/app/requests` | Done (mock) | `src/features/shareholder/requests/pages/MyRequestsPage.tsx` + `CapitalRequestDrawer.tsx` + `CancelRequestDialog.tsx` — طلباتي (الحالية والسابقة، تفاصيل طلب رأس المال في لوح جانبي بمؤقت المهلة ومراحلها، وإلغاء الطلب مع فك الحجز الفوري) |
| `/app/transactions` | Done (mock) | `src/features/shareholder/transactions/` (`pages/TransactionsPage.tsx`, `hooks/`, `services/`, `mocks/`, `types/`) — الحركات بفلاتر الفترة (`هذا الشهر`/`آخر 3 أشهر`/`هذه السنة`/`الكل`/`فترة مخصصة`)، ملخص الدخل/الخرج/الرصيد، وجدول الحركات المتجاوب |
| `/app/profile` | Done (mock) | `src/features/shareholder/profile/` (`pages/ShareholderProfilePage.tsx`, `components/ShareholderLogoutDialog.tsx`) — حسابي (بطاقة الهوية الداكنة، نسخ رقم الحساب، تبديل اللغة، تواصل مع الإدارة، أمان الجلسة، ونافذة تأكيد تسجيل الخروج) |

### Dev Preview
- `/design-system` → `src/features/design-system-preview/` (`index.ts`, `pages/`).

---

## 6. Mock Sessions & Test Accounts (`VITE_USE_MOCKS=true`)

Defined in `src/mocks/adminSessions.mock.ts`:
- `limited@reemlink.test` → Regular admin (`رامي عيسى`, read-only base permissions: `shareholders.view`, `statements.view`, `audit.view`).
- Any other email (e.g. `super-a@reemlink.test`) → Super Admin (`سامر خليل`, all permissions).
- Auth test cases: password `wrong-password`, email `locked*`, email `suspended*`, reset link `?token=expired`.
- Shareholder login (`/app/login`): any phone works; OTP `000000` is always rejected (5 attempts, then `rate-limited` → back to phone step); any other 6 digits log in as `رنا الحسن`; resend countdown 60s; `?reason=session-expired` (mock mode) or `location.state.notice = 'session-expired'` shows the 15-minute expired banner.

---

## 7. Recent Change Log (Keep Last ~10 Entries)

- **2026-11-25 (`staging` — full responsive pass, 3 batches):** Audited and refined responsiveness across mobile (`320px–640px`), tablet (`640px–1024px`), and desktop (`1024px+`): UI primitives (`DataTable` `overflow-x-auto` at all widths, `Header` wrapping, `FilterBar`, `StatCard`, dialog padding), Auth/Dashboard/Shareholders/Capital Analysis (also fixed `ShareholdersPage` `Pagination` `lastPage` & `CapitalAnalysis` `<Amount>` tones), Statements/Profits/Admins/Settings/Profile (`PeriodField` & summary tiles `grid-cols-1 sm:grid-cols-2`, mobile-safe `Toast`, accessible mobile 2FA reset button, `ProfilePage` `<dl>` stacking), and Shareholder Portal (`WalletPage` `md:grid-cols-2`, `ProfitChart` compact bars, `WithdrawCapitalPage` step grid, mobile dialog/card paddings).
- **2026-11-25 (`staging` — shareholder requests, transactions & profile):** Added **طلباتي** (`/app/requests`: `MyRequestsPage`, `CapitalRequestDrawer` with 30-day countdown ring & 5-step timeline, `CancelRequestDialog` with instant reservation release), **الحركات** (`/app/transactions`: `TransactionsPage` with period pills + custom date range, `BigInt` summary cards, responsive ledger table), and **حسابي** (`/app/profile`: `ShareholderProfilePage` with brand identity card, account copy, AR/EN language toggle, contact drawer, session security info, and shared `ShareholderLogoutDialog`), plus live requests badge in `ShareholderLayout` and 8 integration tests.
- **2026-11-25 (`staging` — shareholder requests part 2):** Added **إضافة الربح لرأس المال** (`/app/reinvest`: `ReinvestPage` with live before/after capital preview & OTP) and **سحب رأس المال** (`/app/withdraw-capital`: `WithdrawCapitalPage` with 4-step 30-day notice timeline, OTP, and `OpenCapitalRequestCard` guard screen when an open capital request exists or via `?preview=open`), wired from `WalletPage` CTAs, with 4 tests (`ReinvestAndCapitalPages.test.tsx`).
- **2026-11-25 (`staging` — shareholder requests part 1):** Added **سحب الربح** (`/app/withdraw-profit`) under `src/features/shareholder/requests/`: reusable `AmountInputCard` (with `25%`/`50%`/`الكل` `BigInt` presets & min/max validation), `RequestSummaryCard`, `RequestOtpDialog` (reusing `OtpBoxes`), `RequestSubmittedCard` (`وصل طلبك` with copyable reference), and `requestsService` syncing mock wallet reservations. Also audited & aligned all shareholder auth/session/layout/wallet screens strictly with Design System tokens (`Amount` tones `on-sidebar`/`heading`/`warning`, RTL `HeroSection` order, `WalletSkeleton`, `ConfirmDialog` logout, `BigInt` chart scaling).
- **2026-11-25 (`feat/shareholder-auth`):** Shareholder **تسجيل الدخول** redesigned to the approved board (section 5.3): split screen with orbit visual (`ShareholderAuthShell`; `AuthSplitLayout` gained optional `tagline`, `visual`, `balanced`, optional `footer`, admin screens unchanged), phone step, session-expired banner, 6-box `OtpBoxes` OTP step (auto-verify, paste, resend countdown via `useCountdown`, wrong-code state with attempts left, lockout back to phone step). `OtpRequestResult` type, mock service reset helper, `shareholderAuth` AR/EN locales, 13 tests (`ShareholderLoginPage.test.tsx`, `OtpBoxes.test.tsx`).
- **2026-11-25 (`feat/shareholders`):** Implemented **المساهمين** page (`/admin/shareholders`) under `src/features/admin/shareholders/`: role-aware Super Admin (`إضافة مساهم` header CTA + full row actions) vs read-only Admin (permissions info banner), 3 multi-currency `StatCard`s, search/status/currency filter bar with counter, multi-wallet table rows (`USD`, `EUR`, `GOLD غرام`), and `DialogShell`-based `DepositCapitalDialog` (two-column form + financial confirmation step), `ShareholderStatusDialog` (suspend/reactivate), and `EditShareholderDialog` (two-column form with `PhoneInput` & notes).
- **2026-11-24 (`feat/settings`):** Added unified **الإعدادات** (`/admin/settings`) under `src/features/admin/settings/` and moved **التحقق الثنائي** out of the sidebar (`hidden: true` in `ADMIN_NAV`) into Settings. 4 tabs: `إعدادات الشركة` (Super Admin / `PERM.securityView`: audit notice, withdrawal grace days & min USD amount with `ConfirmDialog` + `Toast`, currencies table with `USD` distribution protection, `+ إضافة عملة` with duplicate check, suspend with 3-point `ConfirmDialog`, activate, delete zero-balance currencies, and admins summary link), `التحقق الثنائي` (reuses `TwoFactorPage`), `الحساب وكلمة المرور` (reuses `ProfilePage`), and `المظهر واللغة` (`light`/`dark`/`system` + AR/EN). Added 6 integration tests.
- **2026-11-24 (`feat/capital-analysis`):** Added **تحليل رؤوس الأموال** (`/admin/capital-analysis`, gated by `PERM.shareholdersView`, sidebar entry between المساهمون and كشف حساب) under `src/features/admin/capital-analysis/`: per-currency tabs (`USD`, `EUR`, `GOLD`) with no cross-currency conversion, `BigInt` string math (`capitalAnalysisMath.ts`), 4 KPI `StatCard`s, SVG `CapitalDonutChart` (top 5 + `الباقون` or all when ≤ 5), `CapitalShareholdersTable` (ranked descending with relative share bars & withdrawal grace maturity), `CapitalAnalysisSkeleton`, `?preview=loading|empty|error`, AR/EN locales, and 6 tests.
- **2026-11-24 (`feat/profit-distribution`):** Added 4-step **توزيع أرباح جديد** wizard (`/admin/profits`, `/admin/profits/new`) under `src/features/admin/profits/`: Step 1 (`Step1DistributionDetails.tsx`: external profit, %, date, snapshot vs daily-average capital method, EUR/GOLD rates, note), Step 2 (`Step2IncludedShareholders.tsx`: all active vs specific shareholders picker with search & multi-currency capital breakdown), Step 3 (`Step3PreviewShares.tsx`: `BigInt` largest-remainder cents share calculation, 4 KPI cards, `CustomNoteDialog.tsx` on `DialogShell`), Step 4 (`Step4ReviewApprove.tsx`: executive summary cards, final approval warning, `ApproveDistributionDialog.tsx` on `DialogShell`), and `DistributionApprovedCard.tsx` (`DIST-2026-0011`). Refined dark-mode semantic card tokens (`tokens.css`).
- **2026-11-24 (`feat/admins-invitations`):** Invitations tab: statuses `pending | expired | canceled` with `expiresAt`, sent/expires columns, phone, pending-only tab count. `resendInvitation` returns a new one-time link (`InviteSentDialog variant="resent"`); `cancelInvitation` marks `canceled` instead of deleting. Dialogs in `components/InvitationDialogs.tsx`. Rows clickable via `ResponsiveDataTable onRowClick`; admin details show a suspended banner and richer account log.
- **2026-11-24 (`feat/admins-invitations`):** Added admin details page (`/admin/security/admins/:adminId`): profile, permissions ✓/✕, stats, operations & account-log tabs, header actions (2FA reset, edit permissions, suspend/reactivate). `useHeaderMeta` for page titles. "عرض التفاصيل" and admin names now link here.
- **2026-11-23 (`feat/admins-invitations`):** Admin row actions (details, edit permissions, reset 2FA, suspend/reactivate) on shared `DialogShell` (`headerTone` brand/danger); `PERMISSION_DEPENDENCIES` locks `shareholders.view`; responsive sidebar drawer, `ResponsiveDataTable`, compact mobile `Pagination`, upward-flipping `DropdownMenu`.
- **2026-11-23 (`feat/admins-invitations`):** Two-section invite dialog + `InviteSentDialog` (one-time link, 48h), `PermissionPicker`, `CountrySelect`/`PhoneInput` auto-detect, sidebar theme/language toggles, purple scrollbar following page direction.
- **2026-11-23 (`feat/admins-invitations`):** Fixed `src/i18n/index.ts`, added `LanguageToggle` in `Header` (`src/ui/components/LanguageToggle/`), expanded `ar/en` JSON locales (`src/locales/{ar,en}/translation.json`), and wired live AR/EN + RTL/LTR switching across layouts, `UserMenu`, `Pagination`, `ThemeToggle`, and `AdminsInvitationsPage`.
- **2026-11-23 (`feat/admins-invitations`):** Renamed `src/design-system/` to `src/ui/` (`@/ui`) and unified Admin & Shareholder auth into `src/features/auth/`.
- **2026-11-23 (`feat/admins-invitations`):** Applied Feature-Based Architecture (`index.ts`, `pages/`, `components/`, `hooks/`, `services/`, `schemas/`, `types/`, `utils/`, `mocks/`) across all features under `src/features/` and updated all routes to import from feature barrels.
- **2026-11-23 (`feat/admins-invitations`):** Merged `origin/main` (`d50a0fe` — i18n foundation, Tailwind-only design system, and `ProfilePage`), migrating custom `ThemeToggle`, `Pagination`, `UserMenu`, `Tabs`, and dark `Sidebar` polish to Tailwind CSS 4.
- **2026-11-23 (`feat/admins-invitations`):** Refined dark-mode sidebar palette (`tokens.css`, `tokens.json`, `components.css`) and embedded shared `Pagination` (`Pagination.tsx`, `usePagination.ts`) as an integrated bottom footer for Admins & Invitations on `/admin/security`.
- **2026-11-23 (`feat/admins-invitations`):** Redesigned header profile pill & dropdown (`UserMenu.tsx`, `components.css`) with branded avatar, online dot, animated chevron, role pill, and Lucide menu icons.
- **2026-11-23 (`feat/admins-invitations`):** Upgraded `ThemeToggle` (`ThemeToggle.tsx`) to an animated Sun/Moon button with an 850ms circular View Transitions API reveal expanding from the button across the viewport.
- **2026-11-23 (`feat/admins-invitations`):** Added full **الأدمن والدعوات** page (`/admin/security`) with Admins & Invitations tabs, Invite Admin & Edit Permissions dialogs, suspend/reactivate & cancel confirmation dialogs, `PERM.capitalDeposit`, `HeaderActionsContext` (`useHeaderActions`), and 5 integration tests.
