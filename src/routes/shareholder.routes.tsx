import { Navigate } from 'react-router-dom';
import { ShareholderLayout } from '@/layouts/ShareholderLayout';
import { ComingSoon } from '@/components';
import { PATHS } from '@/configs/paths';
import { RoleRoute } from './RoleRoute.tsx';

const { base, login, home } = PATHS.shareholder;

export const shareholderRoutes = [
  { path: login, lazy: async () => ({ Component: (await import('@/features/shareholder/auth/ShareholderLoginPage.tsx')).ShareholderLoginPage }) },
  {
    path: base,
    element: <RoleRoute role="shareholder" loginPath={login} />,
    children: [
      {
        element: <ShareholderLayout />,
        children: [
          { index: true, element: <Navigate to={home} replace /> },
          { path: 'wallet', lazy: async () => ({ Component: (await import('@/features/shareholder/wallet/WalletPage.tsx')).WalletPage }) },
          { path: 'requests', element: <ComingSoon title="طلباتي" task="مرحلة الطلبات" /> },
          { path: 'transactions', element: <ComingSoon title="سجل الحركات" task="مرحلة العرض" /> },
          { path: 'notifications', element: <ComingSoon title="الإشعارات" task="مرحلة الطلبات" /> },
          { path: 'profile', element: <ComingSoon title="الملف الشخصي" task="مرحلة العرض" /> },
        ],
      },
    ],
  },
];
