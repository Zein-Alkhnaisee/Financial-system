import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { TwoFactorRecommendation } from '@/features/auth/components/TwoFactorRecommendation.tsx';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { ADMIN_NAV } from '@/configs/navigation';
import { can } from '@/configs/permissions';
import { PATHS } from '@/configs/paths';
import { useAuthStore } from '@/store/authStore';
import { formatLongDate } from '@/utils';

export function AdminLayout() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, permissions, logout } = useAuthStore();
  const firstName = user?.name?.trim().split(/\s+/)[0] ?? '';
  const homeCrumb = { label: t('nav.home'), href: `#${PATHS.admin.home}` };

  const nav = ADMIN_NAV.filter((i) => can(permissions, i.permission)).map((i) => {
    const label = t(`nav.${i.key}`, { defaultValue: i.label });
    return i.greeting
      ? { ...i, label, title: t('common.hello', { name: firstName }), breadcrumb: [homeCrumb, { label: formatLongDate(new Date()) }], crumbSeparator: '·' }
      : { ...i, label, title: label, breadcrumb: [homeCrumb, { label }] };
  });

  // توصية أول دخول: تأتي من حالة التنقل بعد تسجيل الدخول، اختيارية وغير حاجبة، وتختفي نهائيًا بعد «لاحقًا» أو «فعّل الآن»
  const wantsRecommendation = (location.state as { twoFactorRecommendation?: boolean } | null)?.twoFactorRecommendation === true;
  const banner = wantsRecommendation && user?.email ? (
    <TwoFactorRecommendation
      email={user.email}
      onEnable={() => navigate(PATHS.admin.twoFactor, { state: { startTwoFactorSetup: true } })}
      onDismissed={() => navigate(`${location.pathname}${location.search}`, { replace: true, state: null })}
    />
  ) : null;

  return (
    <DashboardLayout
      banner={banner}
      nav={nav}
      brand={t('common.appName')}
      subtitle={t('common.adminPanel')}
      user={user}
      accountMenu={{
        onProfile: () => navigate(PATHS.admin.profile),
        onChangePassword: () => navigate(`${PATHS.admin.profile}?action=change-password`),
        onLogout: () => {
          logout();
          navigate(PATHS.admin.login, { state: { notice: 'logged-out' } });
        },
      }}
    />
  );
}
