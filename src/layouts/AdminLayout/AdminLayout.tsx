import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { ADMIN_NAV } from '@/configs/navigation';
import { can } from '@/configs/permissions';
import { PATHS } from '@/configs/paths';
import { useAuthStore } from '@/store/authStore';
import { formatLongDate } from '@/utils';

export function AdminLayout() {
  const navigate = useNavigate();
  const { user, permissions, logout } = useAuthStore();
  const firstName = user?.name?.trim().split(/\s+/)[0] ?? '';
  const homeCrumb = { label: 'الرئيسية', href: `#${PATHS.admin.home}` };

  // القائمة تعرض فقط ما يملك الأدمن صلاحيته. الرئيسية: ترحيب وتاريخ اليوم، وغيرها: مسار «الرئيسية ‹ الصفحة»
  const nav = ADMIN_NAV.filter((i) => can(permissions, i.permission)).map((i) =>
    i.greeting
      ? { ...i, title: `أهلًا ${firstName}`, breadcrumb: [homeCrumb, { label: formatLongDate(new Date()) }], crumbSeparator: '·' }
      : { ...i, breadcrumb: [homeCrumb, { label: i.title }] },
  );

  return (
    <DashboardLayout
      nav={nav}
      subtitle="لوحة الإدارة"
      user={user}
      accountMenu={{
        onProfile: () => navigate(PATHS.admin.profile),
        // شاشة تغيير كلمة المرور (نافذة فوق الملف الشخصي) في مرحلة الملف الشخصي
        onChangePassword: () => navigate(PATHS.admin.profile),
        onLogout: () => {
          logout();
          navigate(PATHS.admin.login, { state: { notice: 'logged-out' } });
        },
      }}
    />
  );
}
