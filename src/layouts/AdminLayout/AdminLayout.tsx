import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { ADMIN_NAV } from '@/configs/navigation';
import { PATHS } from '@/configs/paths';
import { useAuthStore } from '@/store/authStore';

export function AdminLayout() {
  const navigate = useNavigate();
  const { user, permissions, logout } = useAuthStore();
  // القائمة تعرض فقط ما يملك الأدمن صلاحيته (F6)
  const nav = ADMIN_NAV.filter((i) => !i.permission || permissions.includes(i.permission));
  return (
    <DashboardLayout
      nav={nav}
      subtitle="لوحة التحكم"
      user={user}
      onLogout={() => {
        logout();
        navigate(PATHS.admin.login);
      }}
    />
  );
}
