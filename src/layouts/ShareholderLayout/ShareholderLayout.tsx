import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { SHAREHOLDER_NAV } from '@/configs/navigation';
import { PATHS } from '@/configs/paths';
import { useAuthStore } from '@/store/authStore';

export function ShareholderLayout() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const nav = SHAREHOLDER_NAV.map((i) => {
    const label = t(`nav.${i.key}`, { defaultValue: i.label });
    return { ...i, label, title: label };
  });

  return (
    <DashboardLayout
      nav={nav}
      brand={t('common.appName')}
      subtitle={t('common.shareholderPortal')}
      user={user}
      onLogout={() => {
        logout();
        navigate(PATHS.shareholder.login);
      }}
    />
  );
}
