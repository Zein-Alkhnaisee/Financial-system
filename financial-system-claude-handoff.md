# Financial System — Project Handoff & Frontend Starting Brief

## 1. Purpose
Continue development of the **existing Financial System project**. Do not create a new project or redesign its architecture.

The immediate goal is to build the frontend according to the supplied Design System and prepare it for future Backend integration. The Backend has not started yet, so use isolated mock data for now.

## 2. Source of Truth
Use these materials:
1. **Attached existing project folder** — source of truth for code, folder structure, components, routing, and conventions.
2. **Attached Design System files/project** — source of truth for visual design, tokens, components, RTL, typography, colors, spacing, and UI behavior.
3. **This handoff document** — summary of the previous project analysis and development direction.
4. **Attached screen reference images** — visual source of truth for the screens currently being implemented.

If a screen image conflicts with a Design System rule, follow the Design System and explain the discrepancy.

## 3. Current Architecture

### Technology
- React 18, TypeScript, Vite
- Electron (`electron-vite`)
- Tailwind CSS 4
- Zustand, TanStack Query
- React Hook Form, Zod

### Application separation
- Admin application: `/admin/*` (Web and Electron)
- Shareholder application: `/app/*` (Web)
- `VITE_APP_TARGET` separates the targets so each build excludes the other application's code.

### Existing folder responsibilities
- `design-system/`: reusable design components and design tokens.
- `layouts/`: shared `DashboardLayout`, plus `AdminLayout` and `ShareholderLayout`.
- `features/<role>/<feature>/`: feature screens.
- `routes/`: lazy-loaded routes and `RoleRoute`.
- `store/authStore.ts`: authentication state; token is held in memory.
- `configs/`: paths, navigation, environment configuration, and query client.
- `components/`: shared utilities such as `AsyncState`, `OfflineBanner`, and `ComingSoon`.

Preserve this structure and extend it using existing conventions.

## 4. Existing Foundation and Gaps

### Already present
- Design tokens are reported to match the Design System.
- Most Design System components already exist.
- Admin and Shareholder applications are separated.
- Lazy routes and role-protected routes exist.
- Electron security settings are configured.
- CI, lint, and Vitest are present; the previous report recorded 7 passing tests.

### Gaps identified in the previous review
- No centralized API/services layer yet.
- No dedicated shared `types/` or `mocks/` layer yet.
- Some mock data is embedded in page components.
- TypeScript `strict` is disabled; strengthen it gradually rather than changing everything at once.
- Admin Login is currently a basic email/password screen and needs the designed states and flows.
- Shareholder login and wallet have no corresponding approved screen designs in the supplied first-phase design board.

These findings came from the previous static review. Verify the current files before changing anything.

## 5. Design System Screens

The previous analysis identified approximately **70 screens and UI states** across:
- Admin sign-in, forgot password, and password setup.
- Authentication error, lockout, suspended account, unauthorized/session, password-changed, and logout states.
- Account/profile and password-change screens.
- Admin management and invitations, including invitation acceptance.
- Admin roles and permission actions.
- Shareholder list, details, editing, deposits, and status actions.
- Account statements, PDF export, and A4 print layouts.
- Add-shareholder multi-step flow.
- Audit log and before/after details.
- Platform/company management.
- Loading, error, offline, 403, and 404 states.

The previous analysis estimated that about 66 of the 70 screens/states were not implemented. Treat the attached project and design references as authoritative if the current state differs.

## 6. Development Roadmap

### Phase 0 — Frontend foundation
Prepare the frontend for Backend integration without implementing Backend functionality:
- Add typed API and authentication models under the appropriate `src/types/` structure.
- Add a centralized HTTP client and shared error handling.
- Add an authentication service.
- Add isolated mock services/data with a clear switch such as `VITE_USE_MOCKS`.
- Keep mock data out of presentation components.
- Prepare environment-based API Base URL configuration.
- Handle authentication headers, unauthorized responses, and session expiration centrally.
- Strengthen TypeScript strictness gradually, starting with financial amount utilities and `Amount`.
- Add required global error/offline states where they fit the existing architecture.

Do not invent real API endpoints or claim Backend behavior exists. Keep mocks replaceable by real services later.

### Phase 1 — Admin authentication
Implement the Admin authentication flow based on the supplied screen references:
- Admin login and its seven documented states.
- Forgot-password flow.
- Set/reset-password flow where shown in the approved designs.
- Clear validation and error messages.
- Loading and disabled states.
- Correct routing and session behavior.

Develop one flow at a time and compare it against the supplied references.

### Later phases
After Phase 1 is reviewed and approved:
1. Shared dashboard frame and account/profile.
2. Shareholder list and its filters/actions.
3. Add shareholder and deposit.
4. Shareholder details and account statement.
5. Admin management and invitations.
6. Audit log and platform/company management.
7. Final RTL, themes, accessibility, responsive behavior, and Electron review.

Do not start later phases without approval.

## 7. Decisions and Constraints
- Preserve the existing project architecture and Electron compatibility.
- Follow the supplied Design System strictly: tokens, colors, typography, spacing, buttons, icons, fields, cards, tables, dialogs, and themes.
- Reuse existing components; do not create duplicate UI primitives.
- Keep Arabic UI in RTL and use the specified font and number formatting.
- Financial values must remain strings according to existing rules. Do not use `parseFloat` or `toFixed` for monetary handling.
- Display monetary values through the existing `Amount` component.
- Support USD, EUR, and GOLD. Currency must be part of the data model, not just a display label.
- Keep capital and profit/success color semantics distinct.
- Use the existing confirmation pattern for financial operations.
- Support Platform Manager, Super Admin, and Limited Admin roles. Keep permissions centralized and extensible.
- Follow the Design System navigation. Do not add features that are not in approved designs.
- Temporarily freeze Shareholder UI development until its official screen designs are supplied. Preserve existing code.
- Defer PDF export and printing until the Account Statement phase. Consider Web/Electron compatibility then.
- Do not add dependencies or make unrelated refactors without justification.

## 8. First Task in This New Conversation
Do not repeat the entire project analysis.

1. Confirm access to the attached project folder, Design System materials, this handoff document, and screen reference images.
2. Briefly inspect files relevant to Phase 0 and Admin Authentication.
3. Identify missing references only if they block implementation.
4. Start Phase 0 in the existing project.
5. Report changed/created files and run relevant checks.
6. Then implement Admin Authentication using the supplied images and Design System.
7. Stop after Phase 0 and Phase 1, summarize the result, and wait for approval before moving on.

**Priority: actual implementation, strict visual fidelity, preservation of the current architecture, and easy future API integration.**
