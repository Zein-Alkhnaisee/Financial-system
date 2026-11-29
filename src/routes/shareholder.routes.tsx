import { Navigate } from 'react-router-dom';
import { ShareholderLayout } from '@/layouts/ShareholderLayout';
import { ComingSoon, NotFoundPage } from '@/components';
import { PATHS } from '@/configs/paths';
import { RoleRoute } from './RoleRoute.tsx';

const { base, login, home } = PATHS.shareholder;

export const shareholderRoutes = [
  { path: login, lazy: async () => ({ Component: (await import('@/features/auth')).ShareholderLoginPage }) },
  {
    path: base,
    element: <RoleRoute role="shareholder" loginPath={login} />,
    children: [
      {
        element: <ShareholderLayout />,
        children: [
          { index: true, element: <Navigate to={home} replace /> },
          { path: 'wallet', lazy: async () => ({ Component: (await import('@/features/shareholder/wallet')).WalletPage }) },
          { path: 'withdraw-profit', lazy: async () => ({ Component: (await import('@/features/shareholder/requests')).WithdrawProfitPage }) },
          { path: 'reinvest', lazy: async () => ({ Component: (await import('@/features/shareholder/requests')).ReinvestPage }) },
          { path: 'withdraw-capital', lazy: async () => ({ Component: (await import('@/features/shareholder/requests')).WithdrawCapitalPage }) },
          { path: 'requests', lazy: async () => ({ Component: (await import('@/features/shareholder/requests')).MyRequestsPage }) },
          { path: 'transactions', lazy: async () => ({ Component: (await import('@/features/shareholder/transactions')).TransactionsPage }) },
          { path: 'notifications', element: <ComingSoon title="الإشعارات" task="مرحلة الطلبات" /> },
          { path: 'profile', lazy: async () => ({ Component: (await import('@/features/shareholder/profile')).ShareholderProfilePage }) },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
];
