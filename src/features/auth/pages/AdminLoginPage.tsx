import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import type { z } from 'zod';
import { Button, TextField } from '@/ui';
import { PATHS } from '@/configs/paths';
import { useAuthStore } from '@/store/authStore';
import { AdminAuthSplit } from '../components/AdminAuthShell.tsx';
import { AuthNotice } from '../components/AuthNotice.tsx';
import { loginAdmin } from '../services/adminAuthService.ts';
import { noticeForError, readNotice, type AuthNoticeKey } from '../utils/authNotices.ts';
import { loginSchema } from '../schemas/authSchemas.ts';
import { TwoFactorChallenge } from '../components/TwoFactorChallenge.tsx';
import type { AdminSession } from '../types/auth.types.ts';
import { AUTH_FIELDS, AUTH_HEAD, AUTH_LINK, AUTH_SUBMIT, AUTH_SUBTITLE, AUTH_TITLE } from '@/layouts/AuthLayout';

/** مراحل الدخول: كلمة المرور ← (كود التحقق فقط إذا كان التحقق الثنائي مفعّلًا) ← الجلسة. التحدّي يبقى في الذاكرة فقط */
type Stage = { kind: 'credentials' } | { kind: 'challenge'; challengeId: string; email: string };

export function AdminLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { token, role, login } = useAuthStore();
  const [stage, setStage] = useState<Stage>({ kind: 'credentials' });
  // الرسالة تأتي إمّا من تحويل سابق (خروج، انتهاء جلسة، تغيير كلمة المرور) أو من نتيجة محاولة الدخول
  const [notice, setNotice] = useState<AuthNoticeKey | null>(() => readNotice(location.state));
  // يبقى علم التوصية مع أي تحويل تلقائي بعد حفظ الجلسة (الحارس أسفل) فلا يضيع عند التحويل
  const [recommend, setRecommend] = useState(false);
  const { control, handleSubmit, formState: { isSubmitting } } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  if (token && role === 'admin') return <Navigate to={PATHS.admin.home} replace state={recommend ? { twoFactorRecommendation: true } : null} />;

  function finishLogin(session: AdminSession, showTwoFactorRecommendation = false) {
    setRecommend(showTwoFactorRecommendation);
    login({ token: session.token, role: 'admin', user: session.user, permissions: session.permissions });
    // التوصية اختيارية وغير حاجبة: علم يُقرأ في الإطار بعد الدخول مباشرة
    navigate(PATHS.admin.home, { replace: true, state: showTwoFactorRecommendation ? { twoFactorRecommendation: true } : null });
  }

  function backToCredentials(next?: AuthNoticeKey) {
    setNotice(next ?? null);
    setStage({ kind: 'credentials' });
  }

  async function onSubmit(values: z.infer<typeof loginSchema>) {
    setNotice(null);
    try {
      const email = values.email.trim();
      const result = await loginAdmin(email, values.password);
      if (result.status === 'authenticated') {
        finishLogin(result.session, result.showTwoFactorRecommendation);
        return;
      }
      setStage({ kind: 'challenge', challengeId: result.challengeId, email });
    } catch (error) {
      setNotice(noticeForError(error));
    }
  }

  if (stage.kind !== 'credentials') {
    return (
      <AdminAuthSplit variant="two-factor">
        <TwoFactorChallenge key={stage.challengeId} email={stage.email} challengeId={stage.challengeId} onAuthenticated={finishLogin} onBack={backToCredentials} />
      </AdminAuthSplit>
    );
  }

  return (
    <AdminAuthSplit>
      <div className={AUTH_HEAD}>
        <h1 className={AUTH_TITLE}>تسجيل الدخول</h1>
        <p className={AUTH_SUBTITLE}>ادخل بحساب الأدمن الذي وصلك في الدعوة.</p>
      </div>
      {notice && <AuthNotice notice={notice} />}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className={AUTH_FIELDS}>
        <Controller name="email" control={control} render={({ field, fieldState }) => (
          <TextField id="email" name="email" label="البريد الإلكتروني" type="email" dir="ltr" autoComplete="username" value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
        )} />
        <Controller name="password" control={control} render={({ field, fieldState }) => (
          <TextField id="password" name="password" label="كلمة المرور" type="password" dir="ltr" autoComplete="current-password" value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
        )} />
        <Button type="submit" className={AUTH_SUBMIT} loading={isSubmitting} loadingText="جارٍ الدخول…">دخول</Button>
      </form>
      <Link to={PATHS.admin.forgotPassword} className={AUTH_LINK}>نسيت كلمة المرور؟</Link>
    </AdminAuthSplit>
  );
}
