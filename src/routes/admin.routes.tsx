import { Navigate } from 'react-router-dom';
import { AdminLayout } from '@/layouts/AdminLayout';
import { ComingSoon } from '@/components';
import { PATHS } from '@/configs/paths';
import { RoleRoute } from './RoleRoute.tsx';

const { base, login, home } = PATHS.admin;

// الشاشات تُحمَّل عند الحاجة، فتصير ملف JS منفصل لكل شاشة
export const adminRoutes = [
  { path: login, lazy: async () => ({ Component: (await import('@/features/admin/auth/AdminLoginPage.tsx')).AdminLoginPage }) },
  {
    path: base,
    element: <RoleRoute role="admin" loginPath={login} />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { index: true, element: <Navigate to={home} replace /> },
          { path: 'shareholders', lazy: async () => ({ Component: (await import('@/features/admin/shareholders/ShareholdersPage.tsx')).ShareholdersPage }) },
          { path: 'requests', element: <ComingSoon title="الطلبات" task="مرحلة الطلبات" /> },
          { path: 'audit-logs', element: <ComingSoon title="سجل التدقيق" task="F14" /> },
        ],
      },
    ],
  },
];
