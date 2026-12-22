import { Outlet, useNavigate } from 'react-router-dom';
import { SessionWarningDialog } from '@/components/SessionWarningDialog.tsx';
import { PATHS } from '@/configs/paths';
import { ADMIN_SESSION_SECONDS, ADMIN_SESSION_WARNING_SECONDS } from '@/features/auth/utils/adminSession.ts';
import { useInactivitySession } from '@/hooks/useInactivitySession.ts';
import { revokeAdminSession } from '@/features/auth/services/adminAuthService.ts';
import { useAuthStore } from '@/store/authStore';
import { useSeenStore } from '@/store/seenStore';

/** يلف كل شاشات الأدمن المحمية: تنبيه قرب انتهاء الجلسة، ثم شاشة «انتهت صلاحية الجلسة» */
export function AdminSessionGuard() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const resetSeen = useSeenStore((s) => s.reset);

  // الخروج نفسه يتم داخل شاشة الانتهاء، حتى لا يسبقنا حارس المسار إلى شاشة الدخول
  const { remaining, warning, extend } = useInactivitySession({
    sessionSeconds: ADMIN_SESSION_SECONDS,
    warningSeconds: ADMIN_SESSION_WARNING_SECONDS,
    onExpire: () => {
      resetSeen();
      navigate(PATHS.admin.sessionExpired, { replace: true, state: { name: user?.name, email: user?.email } });
    },
  });

  return (
    <>
      <Outlet />
      {warning && (
        <SessionWarningDialog
          remaining={remaining}
          total={ADMIN_SESSION_WARNING_SECONDS}
          onContinue={extend}
          onLogout={() => {
            resetSeen();
            void revokeAdminSession();
            logout();
            navigate(PATHS.admin.login, { replace: true, state: { notice: 'logged-out' } });
          }}
        />
      )}
    </>
  );
}
