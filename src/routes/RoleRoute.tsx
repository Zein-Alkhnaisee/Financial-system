import { Navigate, Outlet } from 'react-router-dom';
import { PATHS } from '@/configs/paths';
import { useAuthStore } from '@/store/authStore';

/** يحمي مسارات نظام واحد: بدون توكن → دخول ذلك النظام، ودور مختلف → الصفحة الرئيسية لدوره */
export function RoleRoute({ role, loginPath }) {
  const token = useAuthStore((s) => s.token);
  const current = useAuthStore((s) => s.role);
  if (!token) return <Navigate to={loginPath} replace />;
  if (current !== role) return <Navigate to={PATHS[current]?.home ?? loginPath} replace />;
  return <Outlet />;
}
