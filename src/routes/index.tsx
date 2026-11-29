import { createHashRouter } from 'react-router-dom';
import { RouteErrorPage } from '@/components';
import { adminRoutes } from './admin.routes.tsx';
import { shareholderRoutes } from './shareholder.routes.tsx';
import { RootRedirect } from './RootRedirect.tsx';

// VITE_APP_TARGET: admin (ديسكتوب) | shareholder (موقع المساهمين) | غير محدد = الاثنان (للتطوير)
// بناء كل هدف لا يضم كود الهدف الثاني أبدًا
const target = import.meta.env.VITE_APP_TARGET || 'all';

const routes = [
  {
    errorElement: <RouteErrorPage />,
    children: [
      { path: '/', element: <RootRedirect target={target} /> },
      ...(target !== 'shareholder' ? adminRoutes : []),
      ...(target !== 'admin' ? shareholderRoutes : []),
      ...(import.meta.env.DEV
        ? [{ path: '/design-system', lazy: async () => ({ Component: (await import('@/features/design-system-preview')).DesignSystemPage }) }]
        : []),
      { path: '*', element: <RootRedirect target={target} /> },
    ],
  },
];

// HashRouter لأن برنامج Electron يُحمَّل من ملف (F4)
export const router = createHashRouter(routes);
