import { Navigate } from 'react-router-dom';
import { PATHS } from '@/configs/paths';
import { useAuthStore } from '@/store/authStore';

/** target: 'admin' | 'shareholder' | 'all' (من VITE_APP_TARGET) */
export function RootRedirect({ target }) {
  const role = useAuthStore((s) => s.role);
  const available = { admin: target !== 'shareholder', shareholder: target !== 'admin' };
  if (role && available[role]) return <Navigate to={PATHS[role].home} replace />;
  return <Navigate to={available.shareholder ? PATHS.shareholder.login : PATHS.admin.login} replace />;
}
