import { Navigate } from 'react-router-dom';
import { AdminLayout } from '@/layouts/AdminLayout';
import { ComingSoon } from '@/components';
import { PATHS } from '@/configs/paths';
import { RoleRoute } from './RoleRoute.tsx';

const { base, login, forgotPassword, resetPassword, home } = PATHS.admin;

// الشاشات تُحمَّل عند الحاجة، فتصير ملف JS منفصل لكل شاشة
export const adminRoutes = [
  { path: login, lazy: async () => ({ Component: (await import('@/features/admin/auth/AdminLoginPage.tsx')).AdminLoginPage }) },
  { path: forgotPassword, lazy: async () => ({ Component: (await import('@/features/admin/auth/AdminForgotPasswordPage.tsx')).AdminForgotPasswordPage }) },
  { path: resetPassword, lazy: async () => ({ Component: (await import('@/features/admin/auth/AdminResetPasswordPage.tsx')).AdminResetPasswordPage }) },
  {
    path: base,
    element: <RoleRoute role="admin" loginPath={login} />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { index: true, element: <Navigate to={home} replace /> },
          { path: 'home', lazy: async () => ({ Component: (await import('@/features/admin/dashboard/DashboardPage.tsx')).DashboardPage }) },
          { path: 'shareholders', lazy: async () => ({ Component: (await import('@/features/admin/shareholders/ShareholdersPage.tsx')).ShareholdersPage }) },
          // شاشات المراحل القادمة: واجهات مؤقتة حتى لا تنكسر الأزرار والقائمة
          { path: 'shareholders/new', element: <ComingSoon title="إضافة مساهم" task="مرحلة إضافة مساهم" /> },
          { path: 'statements', element: <ComingSoon title="كشف حساب" task="مرحلة كشف الحساب" /> },
          { path: 'profits', element: <ComingSoon title="توزيع الأرباح" task="مرحلة لاحقة" /> },
          { path: 'security', lazy: async () => ({ Component: (await import('@/features/admin/admins/AdminsInvitationsPage.tsx')).AdminsInvitationsPage }) },
          { path: 'audit-logs', element: <ComingSoon title="سجل التدقيق" task="F14" /> },
          { path: 'profile', lazy: async () => ({ Component: (await import('@/features/admin/profile/ProfilePage.tsx')).ProfilePage }) },
        ],
      },
    ],
  },
];