import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { SHAREHOLDER_NAV } from '@/configs/navigation';
import { PATHS } from '@/configs/paths';
import { useAuthStore } from '@/store/authStore';

export function ShareholderLayout() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  return (
    <DashboardLayout
      nav={SHAREHOLDER_NAV}
      subtitle="حساب المساهم"
      user={user}
      onLogout={() => {
        logout();
        navigate(PATHS.shareholder.login);
      }}
    />
  );
}
