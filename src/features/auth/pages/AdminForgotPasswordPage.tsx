import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import type { z } from 'zod';
import { Button, TextField } from '@/ui';
import { PATHS } from '@/configs/paths';
import { AdminAuthSplit } from '../components/AdminAuthShell.tsx';
import { AuthNotice } from '../components/AuthNotice.tsx';
import { requestPasswordReset } from '../services/adminAuthService.ts';
import { noticeForError, type AuthNoticeKey } from '../utils/authNotices.ts';
import { forgotPasswordSchema } from '../schemas/authSchemas.ts';
import { AUTH_BACK, AUTH_FIELDS, AUTH_HEAD, AUTH_SUBMIT, AUTH_SUBTITLE, AUTH_TITLE } from '@/layouts/AuthLayout';

export function AdminForgotPasswordPage() {
  const [notice, setNotice] = useState<AuthNoticeKey | null>(null);
  const { control, handleSubmit, formState: { isSubmitting } } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  async function onSubmit(values: z.infer<typeof forgotPasswordSchema>) {
    setNotice(null);
    try {
      await requestPasswordReset(values.email.trim());
      setNotice('reset-link-sent');
    } catch (error) {
      setNotice(noticeForError(error));
    }
  }

  return (
    <AdminAuthSplit>
      <Link to={PATHS.admin.login} className={AUTH_BACK}>
        <span aria-hidden="true">→</span>
        الرجوع لتسجيل الدخول
      </Link>
      <div className={AUTH_HEAD}>
        <h1 className={AUTH_TITLE}>نسيت كلمة المرور</h1>
        <p className={AUTH_SUBTITLE}>اكتب بريدك الإلكتروني، ونرسل لك رابطًا تختار منه كلمة مرور جديدة.</p>
      </div>
      {notice && <AuthNotice notice={notice} />}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className={AUTH_FIELDS}>
        <Controller name="email" control={control} render={({ field, fieldState }) => (
          <TextField id="email" name="email" label="البريد الإلكتروني" type="email" dir="ltr" autoComplete="username" value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
        )} />
        <Button type="submit" className={AUTH_SUBMIT} loading={isSubmitting} loadingText="جارٍ الإرسال…">إرسال رابط إعادة التعيين</Button>
      </form>
    </AdminAuthSplit>
  );
}
