import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, Navigate } from 'react-router-dom';
import type { z } from 'zod';
import { TextField } from '@/ui';
import { PATHS } from '@/configs/paths';
import { PERM, can } from '@/configs/permissions';
import { useAuthStore } from '@/store/authStore';
import { AuthApiError, loginAdmin, loginSchema, revokeAdminSession, type AdminSession } from '@/features/auth';
import { PlatformAlert, PlatformAuthShell, PLATFORM_LINK, platformInput } from '../components/PlatformAuthShell.tsx';
import { PlatformButton } from '../components/PlatformButton.tsx';
import { PlatformTwoFactorStep } from './PlatformTwoFactorStep.tsx';

const ERRORS = {
  invalid: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  suspended: 'هذا الحساب موقوف. يرجى التواصل مع الجهة المخولة.',
  'rate-limited': 'تم تجاوز عدد المحاولات. حاول مجددًا بعد انتهاء مدة الانتظار.',
  unknown: 'تعذّر إكمال الطلب. حاول مرة أخرى بعد قليل.',
} as const;

type ErrorKey = keyof typeof ERRORS;

function errorKey(error: unknown): ErrorKey {
  const code = error instanceof AuthApiError ? error.code : 'unknown';
  if (code === 'invalid-credentials') return 'invalid';
  if (code === 'suspended' || code === 'rate-limited') return code;
  return 'unknown';
}

/** PA01 إلى PA01-C: دخول مدير المنصة */
export function PlatformLoginPage() {
  const { token, role, permissions, login } = useAuthStore();
  const [error, setError] = useState<ErrorKey | null>(null);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  /** البريد الذي قُفل دخوله: يبقى الزر معطّلًا إلى أن يتغيّر */
  const [lockedEmail, setLockedEmail] = useState<string | null>(null);
  const { control, handleSubmit, formState: { isSubmitting } } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });
  const email = useWatch({ control, name: 'email' }).trim();

  if (token && role === 'admin') {
    return <Navigate to={can(permissions, PERM.platformCompaniesView) ? PATHS.admin.companies : PATHS.admin.home} replace />;
  }

  function fail(key: ErrorKey) {
    setError(key);
    setLockedEmail(key === 'rate-limited' ? email : null);
  }

  /** هذه الشاشة لإدارة المنصة فقط: أي حساب آخر يُرفض بنفس رسالة البيانات الخاطئة وتُلغى جلسته */
  function complete(session: AdminSession) {
    if (!can(session.permissions, PERM.platformCompaniesView)) {
      void revokeAdminSession(session.token);
      setChallengeId(null);
      fail('invalid');
      return;
    }
    login({ token: session.token, role: 'admin', user: session.user, permissions: session.permissions });
  }

  async function onSubmit(values: z.infer<typeof loginSchema>) {
    setError(null);
    try {
      const result = await loginAdmin(values.email.trim(), values.password);
      if (result.status === 'authenticated') complete(result.session);
      else if (result.status === 'two-factor-required') setChallengeId(result.challengeId);
      // كلمة المرور المؤقتة غير موجودة في تصميم المنصة
      else fail('unknown');
    } catch (e) {
      fail(errorKey(e));
    }
  }

  if (challengeId) {
    return (
      <PlatformTwoFactorStep
        challengeId={challengeId}
        onAuthenticated={complete}
        onBack={(rateLimited) => {
          setChallengeId(null);
          if (rateLimited) fail('rate-limited');
        }}
      />
    );
  }

  const invalid = error === 'invalid';

  return (
    <PlatformAuthShell title="تسجيل الدخول" subtitle="ادخل بحساب مدير المنصة.">
      {error && <PlatformAlert>{ERRORS[error]}</PlatformAlert>}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4.5">
        <Controller name="email" control={control} render={({ field, fieldState }) => (
          <TextField id="email" name="email" label="البريد الإلكتروني" type="email" dir="ltr" autoComplete="username" inputClassName={platformInput(invalid || !!fieldState.error)} value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
        )} />
        <Controller name="password" control={control} render={({ field, fieldState }) => (
          <TextField id="password" name="password" label="كلمة المرور" type="password" autoComplete="current-password" inputClassName={platformInput(invalid || !!fieldState.error)} value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
        )} />
        <PlatformButton type="submit" loading={isSubmitting} disabled={lockedEmail !== null && lockedEmail === email}>تسجيل الدخول</PlatformButton>
      </form>
      <Link to={PATHS.platform.forgotPassword} className={PLATFORM_LINK}>نسيت كلمة المرور؟</Link>
      <p className="m-0 text-center text-xs font-medium text-text-muted">تسجيل الدخول إلى إدارة المنصة فقط</p>
    </PlatformAuthShell>
  );
}
