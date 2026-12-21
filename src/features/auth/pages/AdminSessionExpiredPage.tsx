import { useEffect } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/ui';
import { PATHS } from '@/configs/paths';
import { AUTH_BUTTON, AUTH_FLOW_TITLE, AUTH_PANEL, AUTH_SUBTITLE } from '@/layouts/AuthLayout';
import { useAuthStore } from '@/store/authStore';
import { AdminAuthSplit } from '../components/AdminAuthShell.tsx';

/** 01.15 — انتهاء الجلسة بالخمول */
export function AdminSessionExpiredPage() {
  const navigate = useNavigate();
  const session = useLocation().state as { name?: string; email?: string } | null;
  const logout = useAuthStore((s) => s.logout);
  const expired = !!session?.email;

  useEffect(() => {
    if (expired) logout();
  }, [expired, logout]);

  if (!expired) return <Navigate to={PATHS.admin.login} replace />;

  return (
    <AdminAuthSplit variant="session-expired">
      <h1 className={AUTH_FLOW_TITLE}>انتهت صلاحية الجلسة</h1>
      <p className={AUTH_SUBTITLE}>تم إنهاء جلستك تلقائيًا بعد فترة من عدم النشاط حفاظًا على أمان البيانات المالية والحسابات.</p>
      <div className={`${AUTH_PANEL} my-6 flex items-center justify-between gap-3`}>
        <div className="flex min-w-0 flex-col">
          <span className="text-sm/5.5 font-semibold text-heading">{session.name}</span>
          <bdi dir="ltr" className="self-start truncate text-xs/5 text-text-muted">{session.email}</bdi>
        </div>
        <span className="flex-none rounded-full bg-warning-soft px-2.5 py-0.5 text-xs/4.5 font-medium text-warning">جلسة منتهية</span>
      </div>
      <Button className={AUTH_BUTTON} onClick={() => navigate(PATHS.admin.login, { replace: true })}>تسجيل الدخول مجددًا</Button>
    </AdminAuthSplit>
  );
}
