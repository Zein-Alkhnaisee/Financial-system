import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { z } from 'zod';
import { TextField } from '@/ui';
import { PATHS } from '@/configs/paths';
import { useAuthStore } from '@/store/authStore';
import { AuthApiError, resetPassword, resetPasswordSchema, validateResetToken } from '@/features/auth';
import { PlatformAlert, PlatformAuthShell, platformInput } from '../components/PlatformAuthShell.tsx';
import { PlatformButton } from '../components/PlatformButton.tsx';

const FIELDS = [
  { name: 'password', label: 'كلمة المرور الجديدة', placeholder: 'أدخل كلمة مرور جديدة', hint: '10 أحرف على الأقل، فيها أحرف كبيرة وصغيرة ورقم ورمز.' },
  { name: 'confirm', label: 'تأكيد كلمة المرور', placeholder: 'أعد إدخال كلمة المرور', hint: undefined },
] as const;

/** PA01-F التعيين، PA01-G الرابط غير الصالح، PA01-H النجاح */
export function PlatformResetPasswordPage() {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const [params] = useSearchParams();
  const { token: routeToken } = useParams();
  const token = routeToken ?? params.get('token') ?? '';
  const email = params.get('email') ?? '';
  const [done, setDone] = useState(false);
  const [failure, setFailure] = useState<'link' | 'other' | null>(null);
  const toLogin = () => navigate(PATHS.platform.login, { replace: true });

  const link = useQuery({
    queryKey: ['platform', 'reset-token', token],
    queryFn: () => validateResetToken(token, email || undefined),
    enabled: token.length > 0 && !done,
    retry: false,
  });
  const { control, handleSubmit, formState: { isSubmitting } } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirm: '' },
  });

  async function onSubmit(values: z.infer<typeof resetPasswordSchema>) {
    setFailure(null);
    try {
      await resetPassword(token, values.password, email);
      logout(); // الخادم أنهى كل الجلسات
      setDone(true);
    } catch (e) {
      setFailure(e instanceof AuthApiError && e.code === 'invalid-token' ? 'link' : 'other');
    }
  }

  if (done) {
    return (
      <PlatformAuthShell title="تم تحديث كلمة المرور" subtitle="تمت استعادة وصولك إلى الحساب.">
        <PlatformAlert tone="success" title="تم تغيير كلمة المرور">
          تم إنهاء جميع الجلسات الحالية على كل الأجهزة. يمكنك الدخول بكلمة المرور الجديدة.
        </PlatformAlert>
        <PlatformButton onClick={toLogin}>تسجيل الدخول</PlatformButton>
      </PlatformAuthShell>
    );
  }

  if (!token || link.isError || failure === 'link') {
    return (
      <PlatformAuthShell title="رابط استعادة غير صالح" subtitle="اطلب رابطًا جديدًا لمتابعة الاستعادة.">
        <PlatformAlert>رابط الاستعادة غير صالح أو منتهٍ أو سبق استخدامه.</PlatformAlert>
        <PlatformButton onClick={() => navigate(PATHS.platform.forgotPassword)}>طلب رابط استعادة جديد</PlatformButton>
      </PlatformAuthShell>
    );
  }

  return (
    <PlatformAuthShell title="تعيين كلمة مرور جديدة" subtitle="أدخل كلمة المرور الجديدة وأكّدها.">
      {failure === 'other' && <PlatformAlert>تعذّر إكمال الطلب. حاول مرة أخرى بعد قليل.</PlatformAlert>}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4.5">
        {FIELDS.map(({ name, label, placeholder, hint }) => (
          <Controller key={name} name={name} control={control} render={({ field, fieldState }) => (
            <TextField id={name} name={name} label={label} placeholder={placeholder} hint={hint} type="password" autoComplete="new-password" inputClassName={platformInput(!!fieldState.error)} value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
          )} />
        ))}
        <PlatformButton type="submit" loading={isSubmitting} disabled={link.isPending}>تعيين كلمة المرور</PlatformButton>
        <PlatformButton variant="secondary" onClick={toLogin}>العودة إلى تسجيل الدخول</PlatformButton>
      </form>
    </PlatformAuthShell>
  );
}
