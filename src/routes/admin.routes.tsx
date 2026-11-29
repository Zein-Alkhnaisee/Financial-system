import { Navigate } from 'react-router-dom';
import { NotFoundPage } from '@/components';
import { AdminLayout } from '@/layouts/AdminLayout';
import { PATHS } from '@/configs/paths';
import { RoleRoute } from './RoleRoute.tsx';

const { base, login, forgotPassword, resetPassword, home } = PATHS.admin;

// الشاشات تُحمَّل عند الحاجة، فتصير ملف JS منفصل لكل شاشة
export const adminRoutes = [
  { path: login, lazy: async () => ({ Component: (await import('@/features/auth')).AdminLoginPage }) },
  { path: forgotPassword, lazy: async () => ({ Component: (await import('@/features/auth')).AdminForgotPasswordPage }) },
  { path: resetPassword, lazy: async () => ({ Component: (await import('@/features/auth')).AdminResetPasswordPage }) },
  {
    path: base,
    element: <RoleRoute role="admin" loginPath={login} />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { index: true, element: <Navigate to={home} replace /> },
          { path: 'home', lazy: async () => ({ Component: (await import('@/features/admin/dashboard')).DashboardPage }) },
          { path: 'shareholders', lazy: async () => ({ Component: (await import('@/features/admin/shareholders')).ShareholdersPage }) },
          { path: 'shareholders/new', lazy: async () => ({ Component: (await import('@/features/admin/shareholders')).AddShareholderPage }) },
          { path: 'shareholders/:shareholderId', lazy: async () => ({ Component: (await import('@/features/admin/shareholders')).ShareholderDetailsPage }) },
          { path: 'capital-analysis', lazy: async () => ({ Component: (await import('@/features/admin/capital-analysis')).CapitalAnalysisPage }) },
          { path: 'statements', lazy: async () => ({ Component: (await import('@/features/admin/statements')).StatementsPage }) },
          { path: 'profits', lazy: async () => ({ Component: (await import('@/features/admin/profits')).NewProfitDistributionPage }) },
          { path: 'profits/new', lazy: async () => ({ Component: (await import('@/features/admin/profits')).NewProfitDistributionPage }) },
          { path: 'requests', lazy: async () => ({ Component: (await import('@/features/admin/requests')).AdminRequestsPage }) },
          { path: 'security', lazy: async () => ({ Component: (await import('@/features/admin/admins')).AdminsInvitationsPage }) },
          { path: 'security/admins/:adminId', lazy: async () => ({ Component: (await import('@/features/admin/admins')).AdminDetailsPage }) },
          { path: 'audit-logs', lazy: async () => ({ Component: (await import('@/features/admin/audit-logs')).AuditLogsPage }) },
          { path: 'companies', lazy: async () => ({ Component: (await import('@/features/admin/companies')).CompaniesPage }) },
          { path: 'settings', lazy: async () => ({ Component: (await import('@/features/admin/settings')).SettingsPage }) },
          { path: 'two-factor', lazy: async () => ({ Component: (await import('@/features/admin/profile')).TwoFactorPage }) },
          { path: 'profile', lazy: async () => ({ Component: (await import('@/features/admin/profile')).ProfilePage }) },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
];