import type { ComponentType } from 'react';
import { Navigate } from 'react-router-dom';
import { NotConnectedPage, NotFoundPage } from '@/components';
import { AdminLayout } from '@/layouts/AdminLayout';
import { PlatformLayout } from '@/layouts/PlatformLayout';
import { AdminSessionGuard } from '@/layouts/AdminLayout/AdminSessionGuard.tsx';
import { env } from '@/configs/env';
import { PATHS } from '@/configs/paths';
import { RoleRoute } from './RoleRoute.tsx';

const { base, login, forgotPassword, resetPassword, acceptInvite, sessionExpired, home } = PATHS.admin;

/** شاشات بلا endpoint بعد: مع الـ API الفعلي تُستبدل بصفحة «غير متاح بعد» (المحاكاة تعرضها كما هي) */
const mockOnly = (load: () => Promise<ComponentType>) => async () => ({
  Component: env.useMocks ? await load() : NotConnectedPage,
});

// الشاشات تُحمَّل عند الحاجة، فتصير ملف JS منفصل لكل شاشة
export const adminRoutes = [
  { path: login, lazy: async () => ({ Component: (await import('@/features/auth')).AdminLoginPage }) },
  { path: forgotPassword, lazy: async () => ({ Component: (await import('@/features/auth')).AdminForgotPasswordPage }) },
  { path: resetPassword, lazy: async () => ({ Component: (await import('@/features/auth')).AdminResetPasswordPage }) },
  // الخادم يصدر الروابط بصيغة /reset-password/{token} و/invite/{token}، وتبقى صيغة ?token= مدعومة
  { path: `${resetPassword}/:token`, lazy: async () => ({ Component: (await import('@/features/auth')).AdminResetPasswordPage }) },
  { path: `${acceptInvite}/:token`, lazy: async () => ({ Component: (await import('@/features/auth')).AdminAcceptInvitePage }) },
  { path: `${base}/invite/:token`, lazy: async () => ({ Component: (await import('@/features/auth')).AdminAcceptInvitePage }) },
  { path: acceptInvite, lazy: async () => ({ Component: (await import('@/features/auth')).AdminAcceptInvitePage }) },
  { path: sessionExpired, lazy: async () => ({ Component: (await import('@/features/auth')).AdminSessionExpiredPage }) },
  // الدخول موحّد لكل أدوار لوحة التحكم، والرابط القديم لمدير المنصة يحوّل إليه
  { path: PATHS.platform.login, element: <Navigate to={login} replace /> },
  {
    element: <RoleRoute role="admin" loginPath={login} />,
    children: [
      {
        element: <AdminSessionGuard />,
        children: [
          {
            element: <PlatformLayout />,
            children: [
              { path: PATHS.admin.companies, lazy: async () => ({ Component: (await import('@/features/admin/companies')).CompaniesPage }) },
              { path: PATHS.platform.newCompany, lazy: async () => ({ Component: (await import('@/features/admin/companies')).CreateCompanyPage }) },
              { path: PATHS.platform.companyRequests, lazy: async () => ({ Component: (await import('@/features/admin/companies')).CompanyRequestsPage }) },
              { path: `${PATHS.platform.companyRequests}/:requestId`, lazy: async () => ({ Component: (await import('@/features/admin/companies')).CompanyRequestPage }) },
              { path: `${PATHS.admin.companies}/:companyId`, lazy: async () => ({ Component: (await import('@/features/admin/companies')).CompanyDetailsPage }) },
              { path: `${PATHS.admin.companies}/:companyId/history`, lazy: async () => ({ Component: (await import('@/features/admin/companies')).CompanyHistoryPage }) },
              { path: `${PATHS.admin.companies}/:companyId/recovery`, lazy: async () => ({ Component: (await import('@/features/admin/companies')).AccessRecoveryPage }) },
              { path: PATHS.platform.account, lazy: async () => ({ Component: (await import('@/features/platform')).PlatformAccountPage }) },
            ],
          },
        ],
      },
    ],
  },
  {
    path: base,
    element: <RoleRoute role="admin" loginPath={login} />,
    children: [
      {
        element: <AdminSessionGuard />,
        children: [
          {
            element: <AdminLayout />,
            children: [
              { index: true, element: <Navigate to={home} replace /> },
              { path: 'home', lazy: async () => ({ Component: (await import('@/features/admin/dashboard')).DashboardPage }) },
              { path: 'shareholders', lazy: mockOnly(async () => (await import('@/features/admin/shareholders')).ShareholdersPage) },
              { path: 'shareholders/new', lazy: async () => ({ Component: (await import('@/features/admin/shareholders')).AddShareholderPage }) },
              // ملف المساهم لا endpoint له بعد: روابطه في الوضع الفعلي تفتح دعواته
              { path: 'shareholders/:shareholderId', lazy: async () => ({ Component: env.useMocks ? (await import('@/features/admin/shareholders')).ShareholderDetailsPage : (await import('@/features/admin/shareholders')).ShareholderInvitationsPage }) },
              { path: 'shareholders/:shareholderId/invitations', lazy: async () => ({ Component: (await import('@/features/admin/shareholders')).ShareholderInvitationsPage }) },
              { path: 'shareholders/:shareholderId/edit', lazy: mockOnly(async () => (await import('@/features/admin/shareholders')).EditShareholderPage) },
              { path: 'shareholders/:shareholderId/deposit', lazy: mockOnly(async () => (await import('@/features/admin/shareholders')).DepositCapitalPage) },
              { path: 'shareholders/:shareholderId/adjustment', lazy: mockOnly(async () => (await import('@/features/admin/shareholders')).AdjustmentPage) },
              { path: 'shareholders/:shareholderId/wallets/:currency', lazy: mockOnly(async () => (await import('@/features/admin/shareholders')).WalletDetailsPage) },
              { path: 'capital-analysis', lazy: mockOnly(async () => (await import('@/features/admin/capital-analysis')).CapitalAnalysisPage) },
              { path: 'statements', lazy: mockOnly(async () => (await import('@/features/admin/statements')).StatementsPage) },
              { path: 'profits', lazy: mockOnly(async () => (await import('@/features/admin/profits')).NewProfitDistributionPage) },
              { path: 'profits/new', lazy: mockOnly(async () => (await import('@/features/admin/profits')).NewProfitDistributionPage) },
              { path: 'profits/history', lazy: mockOnly(async () => (await import('@/features/admin/profits')).DistributionHistoryPage) },
              { path: 'requests/:requestId', lazy: mockOnly(async () => (await import('@/features/admin/requests')).RequestDetailsPage) },
              { path: 'requests', lazy: mockOnly(async () => (await import('@/features/admin/requests')).AdminRequestsPage) },
              { path: 'security', lazy: async () => ({ Component: (await import('@/features/admin/admins')).AdminsInvitationsPage }) },
              ...(env.useMocks
                ? [
                    { path: 'ui-states', lazy: async () => ({ Component: (await import('@/features/design-system-preview')).StatesShowcasePage }) },
                    { path: 'ui-confirmations', lazy: async () => ({ Component: (await import('@/features/design-system-preview')).ConfirmationsShowcasePage }) },
                  ]
                : []),
              { path: 'planned-payments', lazy: mockOnly(async () => (await import('@/features/admin/planned-payments')).PlannedPaymentsPage) },
              { path: 'security/invite', lazy: async () => ({ Component: (await import('@/features/admin/admins')).InviteAdminPage }) },
              { path: 'security/admins/:adminId', lazy: async () => ({ Component: (await import('@/features/admin/admins')).AdminDetailsPage }) },
              { path: 'audit-logs', lazy: async () => ({ Component: (await import('@/features/admin/audit-logs')).AuditLogsPage }) },
              { path: 'audit-logs/:entryId', lazy: async () => ({ Component: (await import('@/features/admin/audit-logs')).AuditLogDetailsPage }) },
              { path: 'settings', lazy: async () => ({ Component: (await import('@/features/admin/settings')).SettingsPage }) },
              { path: 'settings/exchange-rates', lazy: async () => ({ Component: (await import('@/features/admin/settings')).ExchangeRatesPage }) },
              { path: 'two-factor', lazy: mockOnly(async () => (await import('@/features/admin/profile')).TwoFactorPage) },
              { path: 'profile', lazy: mockOnly(async () => (await import('@/features/admin/profile')).ProfilePage) },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
          // خارج AdminLayout: شاشة كاملة بلا شريط جانبي
          { path: 'change-email', lazy: mockOnly(async () => (await import('@/features/admin/profile')).ChangeEmailPage) },
        ],
      },
    ],
  },
];