import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import type { z } from 'zod';
import { Button, TextField } from '@/ui';
import { PATHS } from '@/configs/paths';
import { env } from '@/configs/env';
import { PERM, can } from '@/configs/permissions';
import { useAuthStore } from '@/store/authStore';
import { AdminAuthSplit } from '../components/AdminAuthShell.tsx';
import { AuthNotice } from '../components/AuthNotice.tsx';
import { FirstLoginFlow } from '../components/FirstLoginFlow.tsx';
import { TwoFactorChallenge } from '../components/TwoFactorChallenge.tsx';
import { loginAdmin } from '../services/adminAuthService.ts';
import type { AdminSession } from '../types/auth.types.ts';
import { noticeForError, readNotice, type AuthNoticeKey } from '../utils/authNotices.ts';
import { loginSchema } from '../schemas/authSchemas.ts';
import { AUTH_BUTTON, AUTH_CENTER_HEAD, AUTH_FIELDS, AUTH_FLOW_TITLE, AUTH_INPUT, AUTH_SUBTITLE } from '@/layouts/AuthLayout';

/** أزرار معاينة حالات الدخول (01). تظهر في وضع المحاكاة فقط */
const PREVIEW_STATES: { label: string; notice: AuthNoticeKey }[] = [
  { label: 'بيانات خاطئة', notice: 'invalid' },
  { label: 'تجاوز المحاولات (5/15)', notice: 'rate-limited' },
  { label: 'حساب موقوف', notice: 'suspended' },
  { label: 'شركة موقوفة', notice: 'company-suspended' },
];

export function AdminLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { token, role, permissions, login } = useAuthStore();
  // الرسالة تأتي إمّا من تحويل سابق (خروج، انتهاء جلسة، تغيير كلمة المرور) أو من نتيجة محاولة الدخول
  const [notice, setNotice] = useState<AuthNoticeKey | null>(() => readNotice(location.state));
  // تحدّي الكود يظهر فقط للحساب المفعّل فيه التحقق الثنائي. غير ذلك: دخول مباشر
  const [challenge, setChallenge] = useState<{ id: string; email: string } | null>(null);
  // حارس «مسجّل دخوله أصلًا» أدناه يعيد التوجيه فور تحديث الـ store، فيحمل هو أيضًا علم توصية أول دخول
  const [firstLogin, setFirstLogin] = useState<{ id: string; email: string } | null>(null);
  const [showRecommendation, setShowRecommendation] = useState(false);
  const { control, handleSubmit, setValue, formState: { isSubmitting } } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  if (token && role === 'admin') {
    const landing = can(permissions, PERM.platformCompaniesView)
      ? PATHS.admin.companies
      : PATHS.admin.home;
    return <Navigate to={landing} replace state={showRecommendation ? { twoFactorRecommendation: true } : null} />;
  }

  function completeLogin(session: AdminSession, showTwoFactorRecommendation: boolean) {
    setShowRecommendation(showTwoFactorRecommendation);
    login({ token: session.token, role: 'admin', user: session.user, permissions: session.permissions });
    const landing = can(session.permissions, PERM.platformCompaniesView)
      ? PATHS.admin.companies
      : PATHS.admin.home;
    navigate(landing, { replace: true, state: showTwoFactorRecommendation ? { twoFactorRecommendation: true } : null });
  }

  async function onSubmit(values: z.infer<typeof loginSchema>) {
    setNotice(null);
    try {
      const result = await loginAdmin(values.email.trim(), values.password);
      if (result.status === 'two-factor-required') {
        setChallenge({ id: result.challengeId, email: result.email });
        return;
      }
      if (result.status === 'password-change-required') {
        setFirstLogin({ id: result.challengeId, email: result.email });
        return;
      }
      completeLogin(result.session, result.showTwoFactorRecommendation);
    } catch (error) {
      setNotice(noticeForError(error));
    }
  }

  if (firstLogin) {
    return <FirstLoginFlow email={firstLogin.email} challengeId={firstLogin.id} onComplete={(session) => completeLogin(session, false)} />;
  }

  if (challenge) {
    return (
      <AdminAuthSplit variant="two-factor-login" account={challenge.email}>
        <TwoFactorChallenge
          challengeId={challenge.id}
          onAuthenticated={(session) => completeLogin(session, false)}
          onBack={(backNotice) => {
            setChallenge(null);
            setNotice(backNotice ?? null);
          }}
        />
      </AdminAuthSplit>
    );
  }

  return (
    <AdminAuthSplit variant="login">
      <div className={AUTH_CENTER_HEAD}>
        <h1 className={AUTH_FLOW_TITLE}>تسجيل الدخول</h1>
        <p className={AUTH_SUBTITLE}>ادخل بحساب الأدمن الذي وصلك في الدعوة.</p>
      </div>
      {notice && <AuthNotice notice={notice} />}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className={AUTH_FIELDS}>
        <Controller name="email" control={control} render={({ field, fieldState }) => (
          <TextField id="email" name="email" label="البريد الإلكتروني" type="email" dir="ltr" autoComplete="username" inputClassName={AUTH_INPUT} value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
        )} />
        <Controller name="password" control={control} render={({ field, fieldState }) => (
          <TextField id="password" name="password" label="كلمة المرور" type="password" dir="ltr" autoComplete="current-password" inputClassName={AUTH_INPUT} hint="الحد الأدنى 8 أحرف، تتضمن حرفًا ورقمًا على الأقل." value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
        )} />
        <Button type="submit" className={AUTH_BUTTON} loading={isSubmitting} loadingText="جارٍ الدخول…">دخول</Button>
      </form>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm/5">
        <Link to={PATHS.admin.forgotPassword} className="font-medium text-primary-text no-underline hover:underline">نسيت كلمة المرور؟</Link>
        {env.useMocks && (
          <button
            type="button"
            className="cursor-pointer border-0 bg-transparent p-0 text-text-muted hover:underline"
            onClick={() => {
              // حساب المعاينة المفعّل فيه التحقق الثنائي
              setValue('email', 'bound-admin@reemlink.test');
              setValue('password', 'Reemlink2026');
              void handleSubmit(onSubmit)();
            }}
          >
            دخول مع تحقق بخطوتين
          </button>
        )}
      </div>
      {env.useMocks && (
        <div className="mt-5 flex flex-col items-center gap-3 border-t border-border pt-4">
          <span className="text-xs/5 text-text-muted">معاينة حالات الدخول في النموذج التفاعلي:</span>
          <div className="flex flex-wrap justify-center gap-2">
            {PREVIEW_STATES.map((state) => (
              <button
                key={state.notice}
                type="button"
                className="cursor-pointer rounded-full border border-border bg-surface-2 px-3 py-1 text-xs/5 text-text-muted hover:border-primary/40 hover:text-text"
                onClick={() => setNotice(state.notice)}
              >
                {state.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </AdminAuthSplit>
  );
}
