import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAdminRequestsSummary } from '@/features/admin/requests';
import { TwoFactorRecommendation } from '@/features/auth/components/TwoFactorRecommendation.tsx';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { ADMIN_NAV, PLATFORM_NAV } from '@/configs/navigation';
import { env } from '@/configs/env';
import { PERM, can } from '@/configs/permissions';
import { PATHS } from '@/configs/paths';
import { useAuthStore } from '@/store/authStore';
import { useSeenStore } from '@/store/seenStore';
import { revokeAdminSession } from '@/features/auth/services/adminAuthService.ts';
import { formatLongDate } from '@/utils';

export function AdminLayout() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, permissions, logout } = useAuthStore();
  const seenAdminRequests = useSeenStore((s) => s.seen['admin-requests']);
  const markSeen = useSeenStore((s) => s.markSeen);
  const resetSeen = useSeenStore((s) => s.reset);
  const firstName = user?.name?.trim().split(/\s+/)[0] ?? '';
  const isPlatformAdmin = can(permissions, PERM.platformCompaniesView);

  // لا endpoint للطلبات بعد: لا نستطلعه مع الـ API الفعلي
  const canProcessRequests = env.useMocks && !isPlatformAdmin && can(permissions, PERM.requestsProcess);
  const requestsSummary = useAdminRequestsSummary(canProcessRequests);
  const pendingIds = useMemo(
    () => requestsSummary.data?.pendingIds ?? [],
    [requestsSummary.data?.pendingIds],
  );
  const isOnRequestsPage = location.pathname === PATHS.admin.requests;

  // عند فتح صفحة الطلبات نعتبر الطلبات الحالية مقروءة فتختفي الشارة حتى يصل طلب جديد
  useEffect(() => {
    if (isOnRequestsPage && pendingIds.length > 0) {
      markSeen('admin-requests', pendingIds);
    }
  }, [isOnRequestsPage, pendingIds, markSeen]);

  const unreadRequests = isOnRequestsPage
    ? 0
    : pendingIds.filter((id) => !seenAdminRequests.includes(id)).length;

  // مدير المنصة محصور بصفحة الشركات فقط (ولا يصل لبيانات الشركات المالية أو مساهميها)
  if (
    isPlatformAdmin &&
    location.pathname !== PATHS.admin.companies &&
    location.pathname !== PATHS.admin.profile
  ) {
    return <Navigate to={PATHS.admin.companies} replace />;
  }

  const homeCrumb = isPlatformAdmin
    ? { label: t('nav.platform'), href: `#${PATHS.admin.companies}` }
    : { label: t('nav.home'), href: `#${PATHS.admin.home}` };

  const sourceNav = isPlatformAdmin ? PLATFORM_NAV : ADMIN_NAV;
  const nav = sourceNav.filter((i) => can(permissions, i.permission)).map((i) => {
    const label = t(`nav.${i.key}`, { defaultValue: i.label });
    const count = i.key === 'admin-requests' && unreadRequests > 0 ? unreadRequests : undefined;
    return 'greeting' in i && i.greeting
      ? { ...i, label, count, title: t('common.hello', { name: firstName }), breadcrumb: [homeCrumb, { label: formatLongDate(new Date()) }], crumbSeparator: '·' }
      // صفحة الحساب عنوانها أطول من اسمها في المسار (01.11)
      : { ...i, label, count, title: i.key === 'profile' ? t('nav.profileTitle', { defaultValue: i.title }) : label, breadcrumb: [homeCrumb, { label }] };
  });

  // توصية أول دخول: تأتي من حالة التنقل بعد تسجيل الدخول، اختيارية وغير حاجبة، وتختفي نهائيًا بعد «لاحقًا» أو «فعّل الآن»
  const wantsRecommendation = !isPlatformAdmin && (location.state as { twoFactorRecommendation?: boolean } | null)?.twoFactorRecommendation === true;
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
      subtitle={isPlatformAdmin ? t('common.platformPanel') : t('common.adminPanel')}
      user={user}
      accountMenu={{
        onProfile: () => navigate(PATHS.admin.profile),
        onChangePassword: () => navigate(`${PATHS.admin.profile}?action=change-password`),
        onLogout: () => {
          resetSeen();
          void revokeAdminSession(); // يقرأ التوكن فورًا قبل مسحه محليًا
          logout();
          navigate(PATHS.admin.login, { state: { notice: 'logged-out' } });
        },
      }}
    />
  );
}
