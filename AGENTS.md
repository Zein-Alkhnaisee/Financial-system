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

- **Staging deploy:** `.github/workflows/deploy-staging.yml` — push to `staging` → lint/typecheck/test → FTP upload `dist/admin` → `staging-dashboard-finance.reemlink.com`, `dist/web` → `staging-finance.reemlink.com`. Secrets: `{ADMIN,WEB}_FTP_{SERVER,USERNAME,PASSWORD,DIR}`. Admin build runs with `VITE_USE_MOCKS=false` + `VITE_API_URL=https://staging-financial-api.reemlink.com/api/v1` (backend CORS verified 2026-12-23 for both staging domains); shareholder build stays mock. Real mode: routes without an API (`mockOnly()` in `admin.routes.tsx`) render `NotConnectedPage`; dashboard shows its own not-connected state.

---

## 2. Non-Negotiable Project Rules

1. **Money is always `string`** (never `number`), rendered exclusively via `<Amount />`. Never sum across currencies (`USD`, `EUR`, `GOLD`).
2. **Async screens use `<AsyncState />`** (`isLoading`, `isError`, `isEmpty`, `onRetry`).
3. **Financial & destructive actions require `<ConfirmDialog />`** (financial ones display the amount).
4. **Semantic color separation:** Capital uses `capital` token; profit uses `success` token — never swap.
5. **Centralized permissions & paths:** Always reference `PERM` (`src/configs/permissions.ts`) and `PATHS` (`src/configs/paths.ts`); never hardcode permission strings or route paths.
6. **React Hook lint rule:** Avoid synchronous `setState` inside `useEffect` (`react-hooks/set-state-in-effect`). Reset dialog state by conditional mounting or `key` prop.
7. **Mock mode (`VITE_USE_MOCKS=true`):** API modules check `env.useMocks`; when `false` they call the real API (`*Http.ts`) for the wired areas (auth, invitations, admins, audit logs) and still throw for the rest. Support `?preview=loading` and `?preview=empty` where applicable.

---

## 3. Core Architecture Map

| Area | Path | Responsibility |
|---|---|---|
| Entry & App | `src/main.tsx`, `src/App.tsx` | App bootstrap, providers (`ThemeProvider`, `QueryClientProvider`, router) |
| API Client | `src/api/` (`client.ts` `apiRequest`, `ApiError.ts`, `format.ts`) | Unified HTTP: Bearer from `useAuthStore` (memory only), unwraps `{data,message,meta}`, maps errors to `ApiError{status,code,errors,retryAfter,requestId}`, 401 on protected call → `logout()` + `#/admin/session-expired`. Base `env.apiUrl` (default `/api/v1`; Vite dev proxy `/api` → staging, override `VITE_PROXY_TARGET`) |
| Env & Query | `src/configs/env.ts`, `src/configs/queryClient.ts` | `env.apiUrl`, `env.useMocks`, React Query defaults |
| Paths | `src/configs/paths.ts` | All `/admin/*` and `/app/*` route constants (`PATHS`) + `adminDetailsPath(id)` |
| Navigation | `src/configs/navigation.ts` | `ADMIN_NAV`, `PLATFORM_NAV`, and `SHAREHOLDER_NAV` sidebar items + permission gates |
| Permissions | `src/configs/permissions.ts` | `PERM` keys (`shareholders.*`, `capital.deposit`, `requests.process`, `statements.view`, `profits.distribute`, `invites.manage`, `security.view`, `audit.view`, `platform.companies.view`) + `COMPANY_ADMIN_PERMISSIONS` + `can()` |
| Auth & Seen Stores | `src/store/authStore.ts`, `src/store/seenStore.ts` | Zustand `useAuthStore` (`token`, `role`, `user`, `permissions`, `login`, `logout`) + `useSeenStore` (unread nav badges for admin/shareholder requests, persisted in `sessionStorage`, cleared on logout) |
| Hooks | `src/hooks/useCan.ts`, `useDebouncedValue.ts`, `useOnline.ts`, `usePagination.ts`, `useCountdown.ts`, `useTilt3D.ts`, `useCountUp.ts`, `useInactivitySession.ts` | Permission helper, debounce, online status, shared table pagination, clock-based countdown (`useCountdown`, `formatClock`), reduced-motion-safe 3D tilt/glare (`useTilt3D`), `BigInt` count-up (`useAnimatedAmount`, `useAnimatedInteger`) |
| Shared Components | `src/components/AsyncState.tsx`, `ComingSoon.tsx`, `ErrorBoundary.tsx`, `ErrorStates.tsx`, `OfflineBanner.tsx`, `SessionWarningDialog.tsx` | Async wrapper, placeholder screen, React/Router Arabic error boundaries (`ErrorBoundary`, `RouteErrorPage`), 403/404 status screens (`StatusScreen`, `ForbiddenState`, `NotFoundState`, `NotFoundPage`), offline banner with last-updated time & 30s auto-retry |
| Utils | `src/utils/amount.ts`, `currency.ts`, `date.ts`, `moneyMath.ts` | Money formatting, currency labels, Arabic date & `hoursLabel` helpers, shared `BigInt` money arithmetic (`moneyMath`) |
| Layouts | `src/layouts/DashboardLayout/` (`DashboardLayout.tsx`, `HeaderActionsContext.tsx`, `UserMenu.tsx`) | Shared sidebar (mobile drawer below `lg`) + sticky header; `useHeaderActions(node)` for page action buttons — now rendered in a `.rl-page-actions` toolbar at the top of `<main>` (animated), NOT in the Header; memoize the node and `useHeaderMeta({title, breadcrumb})` to override title/breadcrumb |
| Role Layouts | `src/layouts/AdminLayout/`, `ShareholderLayout/`, `AuthLayout/` | Role-specific wrappers around `DashboardLayout` and auth shell. `ShareholderLayout` استثناء: شريط علوي داكن بزخرفة `layouts/brandPattern.ts` (بدون sidebar) + جلسة خمول 15 دقيقة (`features/shareholder/session/`: تنبيه 45 ث ثم خروج تلقائي إلى `/app/login` بـ `state.notice='session-expired'`) |
| i18n & Locales | `src/i18n/index.ts`, `src/locales/ar/translation.json`, `src/locales/en/translation.json` | Arabic/English i18next setup |
| Routes | `src/routes/index.tsx`, `admin.routes.tsx`, `shareholder.routes.tsx`, `RoleRoute.tsx`, `RootRedirect.tsx` | Lazy-loaded route trees and role guards |

---

## 4. UI Kit / Design System (`src/ui/`)

Import all UI primitives from `@/ui`:
- **Structure:** `components/` (primitives + `_styles.ts`), `theme/` (`ThemeProvider.tsx`), `tokens/` (`tokens.css`, `tokens.json`), `lib/` (`cx.ts`), and `index.ts` barrel. Global view-transition/sidebar rules live in `src/styles/base.css` and `src/styles/theme.css`.
- **Components:** `Alert`, `Amount`, `AmountInput`, `AnimatedNumber`, `BrandMark`, `Button` (`primary` | `secondary` | `accent` | `ghost` | `danger`), `Checkbox`, `ConfirmDialog`, `CountrySelect` (+ `Flag`, `COUNTRIES`; inline SVG flags), `DataTable`, `ResponsiveDataTable` (table ≥ md, cards on mobile), `DatePicker`, `DropdownMenu` (`createPortal` + `fixed`, viewport-clamped RTL/LTR), `EmptyState`, `FilterBar`, `FormDialog`, `Header`, `LanguageToggle`, `Pagination`, `PhoneInput` (country picker, auto-detects `+`/`00` prefixes), `SearchInput`, `Select`, `Sidebar`, `Skeleton`, `StatCard`, `StatusBadge`, `Stepper`, `Switch`, `Tabs`, `Textarea`, `TextField`, `ThemeToggle`, `Toast`, `WalletCard`.
- **Preview route:** `src/features/design-system-preview/DesignSystemPage.tsx`.

---

## 5. Features & Route Status (Feature-Based Architecture)

Every feature under `src/features/` follows a self-contained folder structure (`index.ts`, `pages/`, `components/`, `hooks/`, `services/`, `schemas/`, `types/`, `utils/`, `mocks/` as needed). External code imports from the feature's public `index.ts`.

### Shared Auth (`src/features/auth/`)
| Route | Label | Status | Feature Folder |
|---|---|---|---|
| `/admin/login`, `/admin/forgot-password`, `/admin/reset-password`, `/admin/accept-invite` (05.04، `AdminAcceptInvitePage`, `validateInviteToken`/`acceptAdminInvite`, mock token `expired` = invalid), `/app/login` | Admin & Shareholder Auth | Implemented (mock) | `src/features/auth/` (`index.ts`, `pages/`, `components/`, `services/` (`adminAuthService`, `shareholderAuthService`), `schemas/`, `types/`, `utils/`). Shareholder login = `ShareholderLoginPage` (phone step `ShareholderPhoneStep` → 6-box OTP step `ShareholderOtpStep` + `OtpBoxes`, auto-verifies on the 6th digit) inside `ShareholderAuthShell` (`AuthSplitLayout` with `balanced`, `tagline`, `visual`); i18n under `shareholderAuth.*`; policy constants in `utils/shareholderSession.ts` |

### Platform Admin (`/admin/platform/*` + `/admin/companies`) — Figma page `Platform Admin Dashboard` (node `966-5`, file `5ANppxKx2wSp0RT7DPZQNh`)
Separate identity (light only, `.rl-platform` token scope in `src/styles/platform.css`). Components (section 00) in `src/features/platform/components/` (`PlatformButton`, `PlatformStatus`, `PlatformTenantRow`, `PlatformBrand`, `PlatformBrandPanel`, `PlatformAuthShell`); shell in `src/layouts/PlatformLayout/`. Inputs = `TextField` + `platformInput()`.

| Route | Screens | Status |
|---|---|---|
| `/admin/platform/login` | PA01, A–C, I, J (2FA/recovery, mock only) — non-platform accounts are rejected | Done |
| `/admin/platform/forgot-password`, `/reset-password(/:token)`, `/session-expired` | PA01-D–H, K | Done |
| `/admin/platform/account` | PA01-L, M | Done |
| `/admin/platform/admins` | الأدمن والدعوات | Implemented (mock) | `src/features/admin/admins/` (`index.ts`, `pages/`, `components/`, `hooks/`, `services/`, `schemas/`, `types/`, `mocks/`) |
| `/admin/platform/admins/:adminId` | تفاصيل الأدمن | Implemented (mock) | `src/features/admin/admins/pages/AdminDetailsPage.tsx` (`useAdminDetails`, `AdminDetailsSections.tsx`, `mocks/adminDetails.mock.ts`) — hero + ملاحظة + صلاحيات كشرائح (المصفوفة خلف «عرض كل الصلاحيات») + الجلسات النشطة مع إنهاء جلسة بـ`ConfirmDialog` (`AdminSession`, `endAdminSession`) |
| `/admin/platform/admins/invite` | دعوة أدمن جديد | Implemented (mock) | `src/features/admin/admins/pages/InviteAdminPage.tsx` (`PATHS.platform.inviteAdmin`) — صفحة كاملة بدل النافذة: بريد/اسم/هاتف + `PermissionPicker layout="matrix"`؛ عند النجاح يعود للقائمة بـ`location.state.invited` لعرض `InviteSentDialog` |
| `/admin/companies`, `/:companyId`, `/:companyId/history` | PA02, 02-A, 03, 03-A, 06, 06-A (`features/admin/companies`, mock only — no API) | Done |
| `/admin/companies/new` | PA09–09-G; mock: taken slug/email → field error, email `fail*` → failure screen | Done |

Mock: `platform@reemlink.test`, 2FA `platform-2fa@reemlink.test` (code `123456`, recovery `4FQ7-K2MZ`), `locked*`, `suspended*`, `wrong-password`, `?token=expired`. Sections 04 (suspend/reactivate) and 05 (recovery, `/:companyId/recovery`) done; 06 not built.

### Admin (`/admin/*` — `src/routes/admin.routes.tsx`)
| Route | Label | Status | Feature Folder |
|---|---|---|---|
| `/admin/home` | الرئيسية | Implemented (mock) | `src/features/admin/dashboard/` (`index.ts`, `pages/`, `components/`, `services/`, `types/`, `mocks/`) |
| `/admin/shareholders` | المساهمون | Implemented (mock) | `src/features/admin/shareholders/` (`index.ts`, `pages/`, `components/`, `services/`, `types/`, `mocks/`) |
| `/admin/shareholders/:shareholderId` (+ `/edit`, `/deposit`, `/adjustment`, `/wallets/:currency`) | ملف المساهم | Implemented (mock) | `src/features/admin/shareholders/pages/` (`ShareholderDetailsPage`, `EditShareholderPage`, `DepositCapitalPage`, `WalletDetailsPage`, `AdjustmentPage`), `hooks/useShareholderPage.tsx`, `components/ShareholderStatementPanel.tsx` (A4 print/PDF) |
| `/admin/shareholders/new` | إضافة مساهم | Implemented (single page, mock) | `src/features/admin/shareholders/pages/AddShareholderPage.tsx` (basic data, duplicate-phone guard, optional multi-currency opening capital with `ConfirmDialog`, success screen with profile link) |
| `/admin/capital-analysis` | التقارير المالية وتحليل رؤوس الأموال (07.01) | Implemented (mock) — فلتر عملة/فترة، بطاقة لكل عملة (`CurrencySummaryCards`: رأس المال + أرباح موزعة `getDistributedProfits`)، تصدير PDF (`window.print`) وExcel (CSV)، ثم الدونات والجدول | `src/features/admin/capital-analysis/` (`index.ts`, `pages/`, `components/`, `hooks/`, `services/`, `types/`, `utils/`, `mocks/`) |
| `/admin/statements` | كشف حساب | Implemented (mock) | `src/features/admin/statements/` (`index.ts`, `pages/`, `components/`, `hooks/`, `services/`, `types/`, `utils/`, `mocks/`) |
| `/admin/profits`, `/admin/profits/new` | توزيع الأرباح | Implemented (4-step wizard, mock) | `src/features/admin/profits/` (`index.ts`, `pages/`, `components/`, `utils/`, `types/`, `mocks/`) |
| `/admin/profits/history` | سجل التوزيعات | Implemented (mock) | `src/features/admin/profits/pages/DistributionHistoryPage.tsx` |
| `/admin/requests` | الطلبات | Implemented (mock) | `src/features/admin/requests/` (`index.ts`, `pages/AdminRequestsPage.tsx`, `components/` (`RequestsSummaryCards`, `RequestActionDialogs`), `hooks/useAdminRequests.ts`, `services/adminRequestsApi.ts`, `mocks/`, `types/`) — gated by `PERM.requestsProcess`, live pending badge in `AdminLayout` sidebar (45s poll) & dashboard summary strip |
| `/admin/requests/:requestId` | تفاصيل الطلب | Implemented (mock) | `src/features/admin/requests/pages/RequestDetailsPage.tsx` (`PERM.requestsProcess`) + `components/RequestTypeCards.tsx`: `ReinvestRequestCard` (04.03) و`CapitalIncreaseRequestCard` + `ReceiptForm` (04.04، تأكيد الاستلام داخل الصفحة بمبلغ مستلم فعلي وتنبيه الفرق، `ConfirmDeliveryPayload.receivedAmount`) |
| `/admin/audit-logs`, `/admin/audit-logs/:entryId` | سجل التدقيق + تفاصيل حدث (06.01، `AuditLogDetailsPage`, `auditLogPath`) | Implemented (mock) | `src/features/admin/audit-logs/` (`pages/AuditLogsPage.tsx`, `components/AuditLogDetailDrawer.tsx`, `services/`, `mocks/`, `types/`) — read-only log with search/action/date filters, before/after diff rendering, and slide-over detail drawer (IP, device, field diff table) |
| `/admin/companies` | الشركات (مدير المنصة) | See Platform Admin section above | `src/features/admin/companies/` |
| `/admin/planned-payments` | المدفوعات المخطط لها (07.02، مؤقت) | Implemented (mock, no nav entry) | `src/features/admin/planned-payments/` — `PERM.requestsProcess`؛ الحد اليومي، دفعات تتطلب موافقة ثانية (ممنوعة على من أنشأها) أو مطابقة يدوية، كلاهما بـ`ConfirmDialog` |
| `/admin/ui-states`, `/admin/ui-confirmations` | معارض حالات الواجهة (08.01، 08.02) | Mock mode only | `src/features/design-system-preview/pages/{StatesShowcasePage,ConfirmationsShowcasePage}.tsx` |
| `/admin/settings` | الإعدادات | Implemented (4 tabs, mock) | `src/features/admin/settings/` (`index.ts`, `pages/`, `components/`, `hooks/`, `services/`, `schemas/`, `types/`, `mocks/`) |
| `/admin/change-email` | تغيير البريد الإلكتروني | Implemented (mock) | `src/features/admin/profile/pages/ChangeEmailPage.tsx` — full screen, outside `AdminLayout` |
| `/admin/session-expired` | انتهاء الجلسة | Implemented (mock) | `src/features/auth/pages/AdminSessionExpiredPage.tsx` |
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
- `platform@reemlink.test` → Platform Admin (`وسيم حداد`, isolated to `/admin/companies` via `PERM.platformCompaniesView` with `إدارة المنصة` sidebar).
- `limited@reemlink.test` → Regular admin (`رامي عيسى`, read-only base permissions: `shareholders.view`, `statements.view`, `audit.view`).
- `super-a@reemlink.test` (any `super*`) → also Platform Admin (backend naming: super admin = platform admin).
- Any other email (e.g. `admin-a@reemlink.test`) → Company admin (`سامر خليل`, all `COMPANY_ADMIN_PERMISSIONS`).
- Auth test cases: password `wrong-password`, email `locked*`, email `suspended*`, reset link `?token=expired`.
- Shareholder login (`/app/login`): any phone works; OTP `000000` is always rejected (5 attempts, then `rate-limited` → back to phone step); any other 6 digits log in as `رنا الحسن`; resend countdown 60s; `?reason=session-expired` (mock mode) or `location.state.notice = 'session-expired'` shows the 15-minute expired banner.

---

## 7. Recent Change Log (Keep Last ~10 Entries)

- **2026-12-23 (companies from real data):** No companies API; with the real API the companies page shows only the signed-in account's company (`tenant` from `/admin/auth/me`, admins count from `/admin/admins`), no add button, details → admins page. Admins are **not** companies. Other company screens stay mock-only. Added `shareholders.invitations.view/manage` to `PERM` and the picker (`requires` assumed: view → shareholders.view, manage → view).
- **2026-12-23 (admins & invitations → platform admin):** By product-owner decision the Admins/Invitations screens live only in the platform shell (`/admin/platform/admins`, `PERM.invitesManage` = platform only, `PLATFORM_ADMIN_PERMISSIONS`); removed from the company sidebar, dashboard, onboarding, settings and audit-log links. The backend's `is_super_admin` **is** the product's platform admin (owner decision): `sessionFromProfile` maps it (and `is_platform_admin`) to `PLATFORM_ADMIN_PERMISSIONS`; only non-super admins get the company shell. So in real mode no account holds `security.view` (settings company tab / currencies card is unreachable).
- **2026-12-23 (API contract audit vs OpenAPI):** `apiRequest` sends `Accept-Language`; `POST /admin/shareholders` reuses `Idempotency-Key` for the same body after network/5xx errors; phones sent as E.164 (`toE164` in `api/format.ts`); field limits match the spec (currency code 3–10 letters, names). `public/.htaccess` redirects emailed `/reset-password/{token}` and `/invite/{token}` to hash routes (unverified until deployed). Open with backend: CORS lacks `Access-Control-Expose-Headers: X-Request-Id, Retry-After`; no company/platform endpoints.
- **2026-12-23 (Platform Admin, section 05 recovery):** `/admin/companies/:companyId/recovery` (`AccessRecoveryPage`: verification form → confirm → done/failed; mock: notes starting `fail`). Platform layout content and header are centred on wide screens.
- **2026-12-23 (Platform Admin section 04, suspend/reactivate):** `companies/components/CompanyStatusDialog.tsx` (reason required) on the details page + success notice; `changeCompanyStatus` (mock only). `ConfirmDialog` gained `showClose`, `confirmDisabled`, `className`, `confirmClassName`; `Textarea` passes `onBlur`; platform dialog overlay is unblurred. Figma's PA04/05 frames show a simplified details page — the full PA03 page was kept.
- **2026-12-23 (Platform Admin section 02 matched to Figma screenshot):** PA02/02-A/03/03-A/06/06-A verified visually; new `companies/components/CompanyPager.tsx` (round page buttons, replaces `Pagination` there). Section 03 (PA09–09-G) also matched from a screenshot the same day (primary actions are gold).
- **2026-12-23 (Platform Admin, sections 02 + 03):** Built from Figma node metadata only (MCP quota exhausted): copy truncated in layer names was completed by hand and button variants are assumed — verify against Figma. Pages set the platform header via `useHeaderMeta`. `platformCompanies.*` i18n keys removed.
- **2026-12-23 (Platform Admin, Figma sections 00 + 01):** New `features/platform`, `layouts/PlatformLayout`, `PATHS.platform`; `PLATFORM_NAV` removed and `AdminLayout` redirects platform admins to the platform shell. `AdminSessionGuard` takes `loginPath`/`expiredPath`; 401 sends platform admins to their session-expired screen. `apiRequest` accepts an explicit `token`; `TextField` passes `disabled`, `StatusBadge` takes `className`, `OtpBoxes` takes `placeholder`/`boxClassName`. Server reset emails still link to `/admin/reset-password` (company design).

- **2026-12-23 (new API: currencies / exchange rates / add shareholder):** Spec now has `GET/POST /admin/currencies`, `PATCH /admin/currencies/{code}`, `GET /admin/exchange-rates`, `PUT /admin/exchange-rates/{code}` (optimistic `version`, 409 `EXCHANGE_RATE_CHANGED`), `POST /admin/shareholders` (needs `Idempotency-Key`; 422 `PHONE_TAKEN` + `existing_shareholder`). **No platform-admin/company-management endpoints exist in the deployed spec** (only `is_platform_admin` on login). Wired in real mode: settings→currencies card (`settings/services/settingsHttp.ts`; withdrawal policies card hidden, delete hidden, USD locked), Add Shareholder (`shareholders/services/shareholdersHttp.ts`, `useActiveCurrencies` feeds capital rows from API). `Currency` type widened to any code (`SYP`, `TRY`...). New PERM `exchangeRatesView/Manage` (`exchange_rates.view/manage`). **Not built:** exchange-rate pricing UI (no design), shareholders list/profile (no GET endpoints). `ApiError.body` carries extra response fields. `api-smoke` covers currencies/rates; `SMOKE_CREATE_SHAREHOLDER=1` creates a permanent shareholder.

- **2026-12-23 (real API on staging):** CORS enabled by backend. `deploy-staging.yml` builds admin with real API. Unwired admin routes → `NotConnectedPage` (`src/components`) via `mockOnly()`; `AdminLayout` stops polling requests in real mode. Repos: `origin` = personal, `company` = org (push to `company staging` triggers deploy). Merge of colleague's cleanup removed legacy duplicates (old `dashboard/DashboardPage.tsx` etc.) and the 7 old failing tests.

- **2026-12-22 (API wiring, staging):** Spec: `https://staging-financial-api.reemlink.com/openapi/v1.json` (public; `/swagger/v1/swagger.json` is 401). Real mode (`VITE_USE_MOCKS=false`) wired for: admin login/logout (`revokeAdminSession`)/forgot/reset, public invitation view+accept (accept does NOT log in → login with notice `invite-accepted`), admins list/details/suspend/activate/permissions PATCH, invitations create/list/resend/cancel (`admins/services/adminsHttp.ts`), audit logs list/detail/actions with server-side `action/from/to` (`audit-logs/services/auditLogsHttp.ts`; entries carry `actionLabel`, diffs built from `before/after`). Auth session mapping `sessionFromProfile`: platform admin → `[platformCompaniesView]`, super admin → all `COMPANY_ADMIN_PERMISSIONS`, others → API keys as-is (`PERM` values now match the server catalog verified on staging 2026-12-22: `shareholders.update`, `deposits.create`, `reports.view` (= statements/reports), `distributions.view/create`, `requests.view/process`; `invites.manage`/`security.view`/`platform.companies.view` are UI-only. `ASSIGNABLE_PERMISSIONS`/`PERMISSION_DEPENDENCIES` mirror the catalog `requires`; `PermissionPicker` is still static but in sync, `fetchPermissionCatalog` exists). `npm run api:smoke` (scripts/api-smoke.mjs; env `SMOKE_EMAIL`/`SMOKE_PASSWORD`/`SMOKE_MUTATE`) exercises every wired endpoint. Not in API (stay mock / hidden in real mode): 2FA, first-login temp password, admin sessions list/end, admin operations/events, change email/password, shareholders/capital/profits/requests/statements/settings/dashboard/companies. Reset/invite links also accepted as `/admin/reset-password/:token`, `/admin/accept-invite/:token`, `/admin/invite/:token`. Backend CORS sends no `Access-Control-Allow-Origin` (needed for prod/Electron; dev uses proxy). Password rules: UI keeps stricter Figma rules (10+ for reset) which satisfy the API (8+ letter+digit).

- **2026-12-22 (layout/tables):** Page action buttons moved from Header to a top-of-page toolbar (`DashboardLayout`, `.rl-page-actions` in `base.css`); Header keeps only user menu. Tables are zebra-striped (first row white, even rows `--row-stripe` blue tint, hover `--row-hover` grey; tokens in `tokens.css`/`theme.css`) in `DataTable` and the 4 raw `<table>`s. 7 tests (DashboardPage/ProfilePage, `No QueryClient`) fail pre-existing.

- **2026-12-20 (Figma frames 07.02, 08.01, 08.02):** Added planned-payments page, and two mock-only showcase pages for loading/empty/error/validation banners and confirmation/live-alert patterns. Texts hardcoded in Arabic (not i18n) like the auth pages; read from small screenshots, so approximate. No nav link to planned payments yet (Figma shows none).

- **2026-12-20 (Figma frames 05.04, 06.01, 07.01):** New public `/admin/accept-invite` (AuthArt `invite`, AdminAuthSplit variant `accept-invite`). New `/admin/audit-logs/:entryId` page (before/after cards; drawer links to it). Capital analysis became the reports page: currency tabs replaced by a filter card, per-currency summary cards, working export buttons (`التقارير المالية` no longer disabled). Assumed from screenshots only: copy and Excel = CSV.

- **2026-12-20 (Figma frames 05.01, 05.02, 04.03, 04.04):** Invite admin moved from dialog to page `security/invite` (`InviteAdminPage`; `InviteAdminDialog` deleted; list reads `location.state.invited`). Admin details gained notice banner, permission chips, active-sessions card (end session). Reinvest and capital-increase request details have their own cards; capital-increase receipt is an inline form (received amount may differ → warning; only received amount is added to capital). Assumed: Figma texts were read from screenshots only (Figma MCP not authorized), so copy is approximate.

- **2026-12-20 (Figma frames 03.04, 03.05, 04.01, 04.02):** Profit step 4 simplified (notice, 4 figures, required acknowledgement, then existing approve dialog). New `/admin/profits/history` (`DistributionHistoryPage`, `mocks/distributions.mock.ts`, `recordDistribution` on approval) and `/admin/requests/:requestId` (`RequestDetailsPage` + `ShortenGracePanel`, linked from the request reference; `adminRequestPath`). Dialogs on the list page unchanged.
- **2026-12-20 (Figma frames 02.07, 02.08, 03.02, 03.03):** Statements = header print/PDF actions, 4-field filter card, 4 balance tiles + ledger with running balance (`AccountStatementSummary.rows`). New super-admin route `shareholders/:id/adjustment` (`AdjustmentPage`, `recordAdjustment`). Profit steps 2–3 rebuilt; **rule change:** `selected` scope distributes the whole distributable amount over selected shareholders only, and requires `selectionReason`. Open: 02.07 shows reservations as debits, 02.06 does not record them; statements mock is separate from shareholders mock.
- **2026-12-20 (Figma frames 02.02, 02.03, 02.05, 02.06):** Shareholder profile rebuilt (identity, wallet cards, open requests, latest movements; statement + A4 moved behind `?tab=statement` in `ShareholderStatementPanel`). New routes `shareholders/:id/{edit,deposit,wallets/:currency}` (`EditShareholderPage`, `DepositCapitalPage`, `WalletDetailsPage`; path helpers in `paths.ts`). Mock service gained `updateShareholder`/`depositCapital` (persisted). `تسوية مالية` disabled (no design yet). Note: on Windows build from a consistently cased path (`D:\...`), a mixed `d:`/`D:` bundles React twice (blank page).
- **2026-12-20 (Figma frames 08, 09, 10, 02.01):** Add shareholder is now one page (no wizard) with optional opening capital per currency (`createShareholder.initialDeposits[]`, confirm dialog only when an amount exists; phone preview chips mock-only). Company settings card is now request/capital policies (adds `capitalIncreasePaymentDays` 1–90 default 7 and optional per-currency increase minimums; stored only, not yet used by requests mock). Admins: centered tabs, separate pagination, details link beside row menu. Kept though not in design: settings tabs, min withdrawal USD, delete zero-balance currency.
- **2026-12-20 (Figma frames 04–07):** New admin request type `capital_increase` (approve → awaiting receipt → confirm receipt adds capital; `RequestDetailsDialog`; `receiptDeadline`; 7-day mock deadline assumed). `ConfirmDialog` gained `hideCancel`. Profit step 1 split into 4 cards. Capital analysis: KPI cards + note removed (not in design), currency tabs kept. `التقارير المالية` and `سجل التوزيعات السابقة` are disabled (no pages yet).
- **2026-12-20 (Figma frames 01, 01.16, 02, 03):** Login gained mock-only preview chips + 2FA shortcut, `company-suspended` notice (preview only) and `login` variant of `AdminAuthSplit`. `ConfirmDialog` gained `icon` (centered layout; used by dashboard logout). `StatCard` gained `outlined` (home KPIs). Shareholders rows add a `ملف المساهم` link next to the actions menu. Open: Figma shows capital in gold while `--capital` token is blue.
- **2026-12-19 (Figma frames 01.12–01.15):** Change-email flow (`features/admin/profile/pages/ChangeEmailPage.tsx`, form → 6-digit code → success; mock: password `wrong-password`, code `000000` fail). Admin idle session: `AdminSessionGuard` (15 min, 45s warning — assumed from shareholder policy) → `AdminSessionExpiredPage`. `useInactivitySession` moved to `src/hooks/`, `SessionWarningDialog` to `src/components/`. New paths `changeEmail`, `sessionExpired`; panel drawings in `auth/components/AuthArt.tsx`.
- **2026-12-19 (Figma frames 01.09–01.11):** Backup-code count is now 8 (`BACKUP_CODES_TOTAL`); `BackupCodesPanel` gained `tiles` variant. Login 2FA challenge restyled (copy in `twoFactor.challenge.*`). `ProfilePage` rebuilt as identity / security / active-sessions cards (name edit, end session with confirm; change-email button disabled until 01.12–01.14). `AdminAuthSplit` variants: default, forgot, new-password, reset-done, first-login, two-factor-setup, backup-codes, two-factor-login.
- **2026-12-19 (Figma frames 01.06–01.08):** Invalid reset link is now a full screen. New first-login flow (`components/FirstLoginFlow.tsx`, inside `AdminLoginPage`): temporary password change → mandatory 2FA enrollment → backup codes (01.09 not yet matched) → session. Mock trigger: email starting with `temp` (`changeTemporaryPassword`). 2FA stays optional for all other logins. `AuthSplitLayout` gained `badge`.
- **2026-12-19 (Figma matching, frames 01.02–01.05):** Rebuilt admin password recovery to the Figma design: `AdminForgotPasswordPage` (form → sent confirmation with link policy + resend), `AdminResetPasswordPage` (split layout, show/hide, `PasswordStrength`, success state instead of redirect). Reset rules are now `RESET_PASSWORD_RULES` (10+, upper+lower, digit, symbol); change-password dialog still uses `isValidNewPassword` (8+). `AdminAuthSplit` `variant` picks panel text/rows; non-balanced `AuthSplitLayout` uses `bg-surface` and a flat gradient; `TextField` gained `adornment`. Design source: Figma `REEMLINK — The Art of Finance` (node `306-4`), fonts stay IBM Plex Sans Arabic. Follow-up: `AdminControlVisual` is now a flat card (no tilt/float) on all admin auth screens; 01.03 shows 60 min (01.02 panel says 30, per Figma, to confirm) and a mock-only "preview reset link" button.
