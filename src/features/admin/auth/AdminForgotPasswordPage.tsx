import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import type { z } from 'zod';
import { Button, TextField } from '@/design-system';
import { PATHS } from '@/configs/paths';
import { AdminAuthSplit } from './AdminAuthShell.tsx';
import { AuthNotice } from './AuthNotice.tsx';
import { requestPasswordReset } from './adminAuthApi.ts';
import { noticeForError, type AuthNoticeKey } from './authNotices.ts';
import { forgotPasswordSchema } from './schemas.ts';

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
      <Link to={PATHS.admin.login} className="auth-back">
        <span aria-hidden="true">→</span>
        الرجوع لتسجيل الدخول
      </Link>
      <div className="auth-head">
        <h1 className="auth-title">نسيت كلمة المرور</h1>
        <p className="auth-subtitle">اكتب بريدك الإلكتروني، ونرسل لك رابطًا تختار منه كلمة مرور جديدة.</p>
      </div>
      {notice && <AuthNotice notice={notice} />}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="auth-fields">
        <Controller name="email" control={control} render={({ field, fieldState }) => (
          <TextField id="email" name="email" label="البريد الإلكتروني" type="email" dir="ltr" autoComplete="username" value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
        )} />
        <Button type="submit" className="auth-submit" loading={isSubmitting} loadingText="جارٍ الإرسال…">إرسال رابط إعادة التعيين</Button>
      </form>
    </AdminAuthSplit>
  );
}
