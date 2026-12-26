import { useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { SessionWarningDialog } from '@/components/SessionWarningDialog.tsx';
import { PATHS } from '@/configs/paths';
import { PERM, can } from '@/configs/permissions';
import { PlatformSessionWarning } from '@/features/platform/components/PlatformSessionWarning.tsx';
import { ADMIN_SESSION_SECONDS, ADMIN_SESSION_WARNING_SECONDS, PLATFORM_SESSION_SECONDS, PLATFORM_SESSION_WARNING_SECONDS } from '@/features/auth/utils/adminSession.ts';
import { useInactivitySession } from '@/hooks/useInactivitySession.ts';
import { refreshAdminSession, revokeAdminSession } from '@/features/auth/services/adminAuthService.ts';
import { useAuthStore } from '@/store/authStore';
import { useSeenStore } from '@/store/seenStore';

/** يلف كل شاشات الأدمن المحمية: تنبيه قرب انتهاء الجلسة، ثم شاشة «انتهت صلاحية الجلسة» */
export function AdminSessionGuard({
  loginPath = PATHS.admin.login,
  expiredPath = PATHS.admin.sessionExpired,
}: { loginPath?: string; expiredPath?: string }) {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const platform = useAuthStore((s) => can(s.permissions, PERM.platformCompaniesView));
  const sessionSeconds = platform ? PLATFORM_SESSION_SECONDS : ADMIN_SESSION_SECONDS;
  const warningSeconds = platform ? PLATFORM_SESSION_WARNING_SECONDS : ADMIN_SESSION_WARNING_SECONDS;
  const logout = useAuthStore((s) => s.logout);
  const resetSeen = useSeenStore((s) => s.reset);

  // جلسة مستعادة بعد تحديث الصفحة: الخادم هو مصدر الدور والصلاحيات
  useEffect(() => void refreshAdminSession(), []);

  // الخروج نفسه يتم داخل شاشة الانتهاء، حتى لا يسبقنا حارس المسار إلى شاشة الدخول
  const { remaining, warning, extend } = useInactivitySession({
    sessionSeconds,
    warningSeconds,
    onExpire: () => {
      resetSeen();
      navigate(expiredPath, { replace: true, state: { name: user?.name, email: user?.email } });
    },
  });

  const logoutNow = () => {
    resetSeen();
    void revokeAdminSession();
    logout();
    navigate(loginPath, { replace: true, state: { notice: 'logged-out' } });
  };

  return (
    <>
      <Outlet />
      {warning && (platform
        ? <PlatformSessionWarning remaining={remaining} idleMinutes={(sessionSeconds - warningSeconds) / 60} onContinue={extend} onLogout={logoutNow} />
        : <SessionWarningDialog remaining={remaining} total={warningSeconds} onContinue={extend} onLogout={logoutNow} />)}
    </>
  );
}
