import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { PATHS } from '@/configs/paths';
import { useAuthStore } from '@/store/authStore';
import { PlatformAlert, PlatformAuthShell } from '../components/PlatformAuthShell.tsx';
import { PlatformButton } from '../components/PlatformButton.tsx';

/** PA01-K: من الخمول (مع state من حارس الجلسة) أو من 401 (الجلسة مُسحت قبل الوصول) */
export function PlatformSessionExpiredPage() {
  const navigate = useNavigate();
  const expiredByIdle = useLocation().state !== null;
  const logout = useAuthStore((s) => s.logout);

  useEffect(() => {
    if (expiredByIdle) logout();
  }, [expiredByIdle, logout]);

  return (
    <PlatformAuthShell title="انتهت الجلسة" subtitle="يرجى إعادة تسجيل الدخول لمتابعة العمل بأمان.">
      <PlatformAlert tone="warning">انتهت صلاحية جلستك. سجّل الدخول من جديد.</PlatformAlert>
      <PlatformButton onClick={() => navigate(PATHS.platform.login, { replace: true })}>تسجيل الدخول مجددًا</PlatformButton>
    </PlatformAuthShell>
  );
}
