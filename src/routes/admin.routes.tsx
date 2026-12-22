import { Navigate } from 'react-router-dom';
import { NotFoundPage } from '@/components';
import { AdminLayout } from '@/layouts/AdminLayout';
import { AdminSessionGuard } from '@/layouts/AdminLayout/AdminSessionGuard.tsx';
import { env } from '@/configs/env';
import { PATHS } from '@/configs/paths';
import { RoleRoute } from './RoleRoute.tsx';

const { base, login, forgotPassword, resetPassword, acceptInvite, sessionExpired, home } = PATHS.admin;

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
              { path: 'shareholders', lazy: async () => ({ Component: (await import('@/features/admin/shareholders')).ShareholdersPage }) },
              { path: 'shareholders/new', lazy: async () => ({ Component: (await import('@/features/admin/shareholders')).AddShareholderPage }) },
              { path: 'shareholders/:shareholderId', lazy: async () => ({ Component: (await import('@/features/admin/shareholders')).ShareholderDetailsPage }) },
              { path: 'shareholders/:shareholderId/edit', lazy: async () => ({ Component: (await import('@/features/admin/shareholders')).EditShareholderPage }) },
              { path: 'shareholders/:shareholderId/deposit', lazy: async () => ({ Component: (await import('@/features/admin/shareholders')).DepositCapitalPage }) },
              { path: 'shareholders/:shareholderId/adjustment', lazy: async () => ({ Component: (await import('@/features/admin/shareholders')).AdjustmentPage }) },
              { path: 'shareholders/:shareholderId/wallets/:currency', lazy: async () => ({ Component: (await import('@/features/admin/shareholders')).WalletDetailsPage }) },
              { path: 'capital-analysis', lazy: async () => ({ Component: (await import('@/features/admin/capital-analysis')).CapitalAnalysisPage }) },
              { path: 'statements', lazy: async () => ({ Component: (await import('@/features/admin/statements')).StatementsPage }) },
              { path: 'profits', lazy: async () => ({ Component: (await import('@/features/admin/profits')).NewProfitDistributionPage }) },
              { path: 'profits/new', lazy: async () => ({ Component: (await import('@/features/admin/profits')).NewProfitDistributionPage }) },
              { path: 'profits/history', lazy: async () => ({ Component: (await import('@/features/admin/profits')).DistributionHistoryPage }) },
              { path: 'requests/:requestId', lazy: async () => ({ Component: (await import('@/features/admin/requests')).RequestDetailsPage }) },
              { path: 'requests', lazy: async () => ({ Component: (await import('@/features/admin/requests')).AdminRequestsPage }) },
              { path: 'security', lazy: async () => ({ Component: (await import('@/features/admin/admins')).AdminsInvitationsPage }) },
              ...(env.useMocks
                ? [
                    { path: 'ui-states', lazy: async () => ({ Component: (await import('@/features/design-system-preview')).StatesShowcasePage }) },
                    { path: 'ui-confirmations', lazy: async () => ({ Component: (await import('@/features/design-system-preview')).ConfirmationsShowcasePage }) },
                  ]
                : []),
              { path: 'planned-payments', lazy: async () => ({ Component: (await import('@/features/admin/planned-payments')).PlannedPaymentsPage }) },
              { path: 'security/invite', lazy: async () => ({ Component: (await import('@/features/admin/admins')).InviteAdminPage }) },
              { path: 'security/admins/:adminId', lazy: async () => ({ Component: (await import('@/features/admin/admins')).AdminDetailsPage }) },
              { path: 'audit-logs', lazy: async () => ({ Component: (await import('@/features/admin/audit-logs')).AuditLogsPage }) },
              { path: 'audit-logs/:entryId', lazy: async () => ({ Component: (await import('@/features/admin/audit-logs')).AuditLogDetailsPage }) },
              { path: 'companies', lazy: async () => ({ Component: (await import('@/features/admin/companies')).CompaniesPage }) },
              { path: 'settings', lazy: async () => ({ Component: (await import('@/features/admin/settings')).SettingsPage }) },
              { path: 'two-factor', lazy: async () => ({ Component: (await import('@/features/admin/profile')).TwoFactorPage }) },
              { path: 'profile', lazy: async () => ({ Component: (await import('@/features/admin/profile')).ProfilePage }) },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
          // خارج AdminLayout: شاشة كاملة بلا شريط جانبي
          { path: 'change-email', lazy: async () => ({ Component: (await import('@/features/admin/profile')).ChangeEmailPage }) },
        ],
      },
    ],
  },
];