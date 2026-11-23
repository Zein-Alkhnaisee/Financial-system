import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { z } from 'zod';
import { Button, TextField } from '@/ui';
import { PATHS } from '@/configs/paths';
import { useAuthStore } from '@/store/authStore';
import { AdminAuthCard } from '../components/AdminAuthShell.tsx';
import { AuthNotice } from '../components/AuthNotice.tsx';
import { resetPassword, validateResetToken } from '../services/adminAuthService.ts';
import { noticeForError, type AuthNoticeKey } from '../utils/authNotices.ts';
import { PASSWORD_HINT, resetPasswordSchema } from '../schemas/authSchemas.ts';
import { AUTH_ACCOUNT, AUTH_FIELDS, AUTH_FOOTNOTE, AUTH_HEAD, AUTH_LINK, AUTH_SUBMIT, AUTH_SUBTITLE, AUTH_TITLE } from '@/layouts/AuthLayout';

/** الرابط: #/admin/reset-password?token=... (التوكن من رسالة البريد) */
export function AdminResetPasswordPage() {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [notice, setNotice] = useState<AuthNoticeKey | null>(null);

  const account = useQuery({
    queryKey: ['admin', 'reset-token', token],
    queryFn: () => validateResetToken(token, params.get('email') ?? undefined),
    enabled: token.length > 0,
    retry: false,
  });

  const { control, handleSubmit, formState: { isSubmitting } } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirm: '' },
  });

  async function onSubmit(values: z.infer<typeof resetPasswordSchema>) {
    setNotice(null);
    try {
      await resetPassword(token, values.password);
      logout(); // الخادم أغلق كل الجلسات، فنمسح الجلسة المحلية أيضًا
      navigate(PATHS.admin.login, { replace: true, state: { notice: 'password-changed' } });
    } catch (error) {
      setNotice(noticeForError(error));
    }
  }

  const linkInvalid = token.length === 0 || account.isError;

  return (
    <AdminAuthCard>
      <div className={AUTH_HEAD}>
        <h1 className={AUTH_TITLE}>تعيين كلمة مرور جديدة</h1>
        {account.data && (
          <p className={AUTH_SUBTITLE}>للحساب <bdi dir="ltr" className={AUTH_ACCOUNT}>{account.data.email}</bdi></p>
        )}
        {!linkInvalid && account.isPending && <p className={AUTH_SUBTITLE}>جارٍ التحقق من الرابط…</p>}
      </div>

      {linkInvalid && (
        <>
          <AuthNotice notice="reset-link-invalid" />
          <Link to={PATHS.admin.forgotPassword} className={AUTH_LINK}>طلب رابط جديد</Link>
        </>
      )}

      {account.data && (
        <>
          {notice && <AuthNotice notice={notice} />}
          <form onSubmit={handleSubmit(onSubmit)} noValidate className={AUTH_FIELDS}>
            <Controller name="password" control={control} render={({ field, fieldState }) => (
              <TextField id="password" name="password" label="كلمة المرور الجديدة" type="password" dir="ltr" autoComplete="new-password" hint={PASSWORD_HINT} value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
            )} />
            <Controller name="confirm" control={control} render={({ field, fieldState }) => (
              <TextField id="confirm" name="confirm" label="تأكيد كلمة المرور" type="password" dir="ltr" autoComplete="new-password" value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
            )} />
            <Button type="submit" className={AUTH_SUBMIT} loading={isSubmitting} loadingText="جارٍ الحفظ…">حفظ كلمة المرور</Button>
          </form>
          <p className={AUTH_FOOTNOTE}>بعد الحفظ تُغلق كل جلساتك المفتوحة، وتدخل من جديد بكلمة المرور الجديدة.</p>
        </>
      )}
    </AdminAuthCard>
  );
}
