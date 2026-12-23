import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import type { z } from 'zod';
import { TextField } from '@/ui';
import { PATHS } from '@/configs/paths';
import { forgotPasswordSchema, requestPasswordReset } from '@/features/auth';
import { PlatformAlert, PlatformAuthShell, platformInput } from '../components/PlatformAuthShell.tsx';
import { PlatformButton } from '../components/PlatformButton.tsx';

/** PA01-D الطلب، و PA01-E التأكيد */
export function PlatformForgotPasswordPage() {
  const navigate = useNavigate();
  const [sent, setSent] = useState(false);
  const [failed, setFailed] = useState(false);
  const { control, handleSubmit, formState: { isSubmitting } } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });
  const toLogin = () => navigate(PATHS.platform.login);

  async function onSubmit(values: z.infer<typeof forgotPasswordSchema>) {
    setFailed(false);
    try {
      await requestPasswordReset(values.email.trim());
      setSent(true);
    } catch {
      setFailed(true);
    }
  }

  if (sent) {
    return (
      <PlatformAuthShell title="طلب استعادة كلمة المرور" subtitle="تم استلام طلب الاستعادة.">
        <PlatformAlert tone="info" title="تحقق من بريدك الإلكتروني">
          إذا كان البريد مسجّلًا، وصلك رابط لإعادة تعيين كلمة المرور. الرابط صالح لمدة 60 دقيقة ولمرة واحدة.
        </PlatformAlert>
        <PlatformButton onClick={toLogin}>العودة إلى تسجيل الدخول</PlatformButton>
      </PlatformAuthShell>
    );
  }

  return (
    <PlatformAuthShell title="نسيت كلمة المرور؟" subtitle="أدخل بريدك الإلكتروني لإرسال رابط استعادة آمن.">
      {failed && <PlatformAlert>تعذّر إكمال الطلب. حاول مرة أخرى بعد قليل.</PlatformAlert>}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4.5">
        <Controller name="email" control={control} render={({ field, fieldState }) => (
          <TextField id="email" name="email" label="البريد الإلكتروني" type="email" dir="ltr" autoComplete="username" inputClassName={platformInput(!!fieldState.error)} value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
        )} />
        <PlatformButton type="submit" loading={isSubmitting}>إرسال رابط الاستعادة</PlatformButton>
        <PlatformButton variant="secondary" onClick={toLogin}>العودة إلى تسجيل الدخول</PlatformButton>
      </form>
    </PlatformAuthShell>
  );
}
