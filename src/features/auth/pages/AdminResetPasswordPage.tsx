import { Fragment, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CircleCheck, Clock, Eye, EyeOff, LogIn, RotateCw, ShieldCheck, Unlink } from 'lucide-react';
import type { z } from 'zod';
import { Button, TextField } from '@/ui';
import { PATHS } from '@/configs/paths';
import { useAuthStore } from '@/store/authStore';
import { AdminAuthSplit } from '../components/AdminAuthShell.tsx';
import { AuthNotice } from '../components/AuthNotice.tsx';
import { PasswordStrength } from '../components/PasswordStrength.tsx';
import { resetPassword, validateResetToken } from '../services/adminAuthService.ts';
import { noticeForError, type AuthNoticeKey } from '../utils/authNotices.ts';
import { resetPasswordSchema } from '../schemas/authSchemas.ts';
import { AUTH_BUTTON, AUTH_CENTER_HEAD, AUTH_FIELDS, AUTH_FLOW_TITLE, AUTH_INPUT, AUTH_PANEL, AUTH_SUBTITLE } from '@/layouts/AuthLayout';

const PASSWORD_FIELDS = [
  { name: 'password', label: 'كلمة المرور الجديدة' },
  { name: 'confirm', label: 'تأكيد كلمة المرور الجديدة' },
] as const;

/** الرابط: #/admin/reset-password?token=... (التوكن من رسالة البريد) */
export function AdminResetPasswordPage() {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const [params] = useSearchParams();
  const { token: routeToken } = useParams();
  const token = routeToken ?? params.get('token') ?? '';
  const email = params.get('email') ?? '';
  const [notice, setNotice] = useState<AuthNoticeKey | null>(null);

  // وقت نجاح التغيير: وجوده يبدّل النموذج بشاشة النجاح (01.05)
  const [doneAt, setDoneAt] = useState<string | null>(null);
  const [visible, setVisible] = useState({ password: false, confirm: false });

  const account = useQuery({
    queryKey: ['admin', 'reset-token', token],
    queryFn: () => validateResetToken(token, email || undefined),
    enabled: token.length > 0 && !doneAt,
    retry: false,
  });

  const { control, handleSubmit, formState: { isSubmitting } } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirm: '' },
  });
  const password = useWatch({ control, name: 'password' });

  async function onSubmit(values: z.infer<typeof resetPasswordSchema>) {
    setNotice(null);
    try {
      await resetPassword(token, values.password, email);
      logout(); // الخادم أغلق كل الجلسات، فنمسح الجلسة المحلية أيضًا
      setDoneAt(`${new Date().toISOString().slice(0, 16).replace('T', ' · ')} UTC`);
    } catch (error) {
      setNotice(noticeForError(error));
    }
  }

  if (doneAt) {
    return (
      <AdminAuthSplit variant="reset-done">
        <div className={AUTH_CENTER_HEAD}>
          <span className="mb-6 inline-flex size-16 items-center justify-center rounded-full border border-success/25 bg-success-soft text-success" aria-hidden="true"><CircleCheck size={30} /></span>
          <h1 className={AUTH_FLOW_TITLE}>تم تحديث كلمة المرور بنجاح</h1>
          <p className={AUTH_SUBTITLE}>تم حفظ كلمة المرور الجديدة وتأمين حسابك الإداري. تم إنهاء أي جلسات نشطة سابقة على الأجهزة الأخرى.</p>
        </div>
        <div className={`${AUTH_PANEL} mb-6 flex items-center gap-3`}>
          <ShieldCheck size={20} className="flex-none text-primary-text" aria-hidden="true" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-sm/5 font-medium text-text">تحديث مسجّل في التدقيق</span>
            <bdi dir="ltr" className="self-start text-xs/4.5 text-text-muted">{doneAt}</bdi>
          </span>
          <span className="rounded-full bg-success-soft px-3 py-1 text-xs/4.5 font-medium text-success">مكتمل</span>
        </div>
        <Button className={AUTH_BUTTON} onClick={() => navigate(PATHS.admin.login, { replace: true })}>
          الانتقال إلى تسجيل الدخول
          <LogIn size={16} aria-hidden="true" />
        </Button>
      </AdminAuthSplit>
    );
  }

  const linkInvalid = token.length === 0 || account.isError;

  if (linkInvalid) {
    return (
      <AdminAuthSplit>
        <div className={AUTH_CENTER_HEAD}>
          <span className="mb-6 inline-flex size-14 items-center justify-center rounded-full border border-danger/20 bg-danger-soft text-danger" aria-hidden="true"><Unlink size={24} /></span>
          <h1 className={AUTH_FLOW_TITLE}>رابط الاستعادة غير صالح</h1>
          <p className={AUTH_SUBTITLE}>هذا الرابط منتهي الصلاحية أو تم استخدامه مسبقًا أو تم إلغاؤه عند إصدار رابط أحدث.</p>
        </div>
        <div className="mb-6 flex gap-2.5 rounded-md border border-accent/30 bg-warning-soft p-4 text-[13px]/5">
          <Clock size={16} className="mt-0.5 flex-none text-warning" aria-hidden="true" />
          <p className="m-0 flex flex-col gap-1">
            <span className="font-medium text-warning">روابط الاستعادة صالحة لمدة 30 دقيقة فقط</span>
            <span className="text-text-muted">لحماية حسابك، ينتهي مفعول الرابط فور استخدامه أو عند طلب رابط جديد.</span>
          </p>
        </div>
        <Button className={AUTH_BUTTON} onClick={() => navigate(PATHS.admin.forgotPassword)}>
          <RotateCw size={16} aria-hidden="true" />
          طلب رابط استعادة جديد
        </Button>
        <Button variant="secondary" className={`${AUTH_BUTTON} mt-3`} onClick={() => navigate(PATHS.admin.login)}>
          العودة إلى تسجيل الدخول
        </Button>
      </AdminAuthSplit>
    );
  }

  return (
    <AdminAuthSplit variant="new-password">
      <div className={AUTH_CENTER_HEAD}>
        <h1 className={AUTH_FLOW_TITLE}>تعيين كلمة مرور جديدة</h1>
        {account.data && <p className={AUTH_SUBTITLE}>اختر كلمة مرور قوية لحماية حسابك الإداري في ريملينك.</p>}
        {account.isPending && <p className={AUTH_SUBTITLE}>جارٍ التحقق من الرابط…</p>}
      </div>

      {account.data && (
        <>
          {notice && <AuthNotice notice={notice} />}
          <form onSubmit={handleSubmit(onSubmit)} noValidate className={AUTH_FIELDS}>
            {PASSWORD_FIELDS.map(({ name, label }) => {
              const shown = visible[name];
              const Icon = shown ? EyeOff : Eye;
              return (
                <Fragment key={name}>
                  <Controller name={name} control={control} render={({ field, fieldState }) => (
                    <TextField
                      id={name} name={name} label={label} type={shown ? 'text' : 'password'} dir="ltr" autoComplete="new-password"
                      inputClassName={`${AUTH_INPUT} pl-12`} value={field.value} onChange={field.onChange} error={fieldState.error?.message}
                      adornment={(
                        <button
                          type="button"
                          aria-label={shown ? 'إخفاء المحتوى' : 'إظهار المحتوى'}
                          aria-controls={name}
                          aria-pressed={shown}
                          onClick={() => setVisible((v) => ({ ...v, [name]: !v[name] }))}
                          className="absolute top-2 left-2 inline-flex size-8 cursor-pointer items-center justify-center rounded-sm border-0 bg-transparent text-text-muted hover:text-text"
                        >
                          <Icon size={18} aria-hidden="true" />
                        </button>
                      )}
                    />
                  )} />
                  {name === 'password' && <PasswordStrength value={password} />}
                </Fragment>
              );
            })}
            <Button type="submit" className={AUTH_BUTTON} loading={isSubmitting} loadingText="جارٍ الحفظ…">حفظ كلمة المرور الجديدة</Button>
          </form>
        </>
      )}
    </AdminAuthSplit>
  );
}
