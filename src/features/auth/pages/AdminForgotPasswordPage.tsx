import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Info, Mail, MailCheck, RotateCcwKey, RotateCw } from 'lucide-react';
import type { z } from 'zod';
import { Button, TextField } from '@/ui';
import { env } from '@/configs/env';
import { PATHS } from '@/configs/paths';
import { AdminAuthSplit } from '../components/AdminAuthShell.tsx';
import { AuthNotice } from '../components/AuthNotice.tsx';
import { requestPasswordReset } from '../services/adminAuthService.ts';
import { noticeForError, type AuthNoticeKey } from '../utils/authNotices.ts';
import { forgotPasswordSchema } from '../schemas/authSchemas.ts';
import { AUTH_BACK_CENTER, AUTH_BUTTON, AUTH_CENTER_HEAD, AUTH_FIELDS, AUTH_FLOW_TITLE, AUTH_ICON, AUTH_INPUT, AUTH_PANEL, AUTH_SUBTITLE } from '@/layouts/AuthLayout';

/** سياسة رابط الاستعادة المعروضة (الفيغما 01.03). للعرض فقط، والخادم هو من يفرضها */
const LINK_POLICY = [
  { term: 'صلاحية الرابط', value: '60 دقيقة', highlight: true },
  { term: 'حد الطلبات المسموح', value: '3 طلبات كل 15 دقيقة' },
  { term: 'عدد مرات الاستخدام', value: 'مرة واحدة فقط' },
];

export function AdminForgotPasswordPage() {
  const [notice, setNotice] = useState<AuthNoticeKey | null>(null);
  const navigate = useNavigate();
  // البريد الذي أُرسل له الطلب: وجوده يبدّل النموذج بشاشة التأكيد
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);
  const { control, handleSubmit, formState: { isSubmitting } } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  async function onSubmit(values: z.infer<typeof forgotPasswordSchema>) {
    setNotice(null);
    try {
      const email = values.email.trim();
      await requestPasswordReset(email);
      setSentTo(email);
    } catch (error) {
      setNotice(noticeForError(error));
    }
  }

  async function resend(email: string) {
    setNotice(null);
    setResent(false);
    setResending(true);
    try {
      await requestPasswordReset(email);
      setResent(true);
    } catch (error) {
      setNotice(noticeForError(error));
    } finally {
      setResending(false);
    }
  }

  const back = (
    <Link to={PATHS.admin.login} className={AUTH_BACK_CENTER}>
      <ArrowRight size={16} aria-hidden="true" />
      العودة إلى تسجيل الدخول
    </Link>
  );

  if (sentTo) {
    return (
      <AdminAuthSplit>
        <div className={AUTH_CENTER_HEAD}>
          <span className={`${AUTH_ICON} border-success/25 bg-success-soft text-success`} aria-hidden="true"><MailCheck size={22} /></span>
          <h1 className={AUTH_FLOW_TITLE}>تم إرسال رابط الاستعادة</h1>
          <p className={AUTH_SUBTITLE}>
            إذا كان البريد الإلكتروني <bdi dir="ltr" className="font-medium text-text">{sentTo}</bdi> مرتبطًا بحساب أدمن نشط، فستصلك رسالة تتضمن رابط إعادة تعيين كلمة المرور.
          </p>
        </div>
        {notice && <AuthNotice notice={notice} />}
        <div className={`${AUTH_PANEL} mb-6 text-[13px]/5`}>
          <dl className="m-0 flex flex-col gap-2">
            {LINK_POLICY.map(({ term, value, highlight }) => (
              <div key={term} className="flex items-center justify-between gap-3">
                <dt className="text-text-muted">{term}</dt>
                <dd className={`m-0 font-medium ${highlight ? 'text-primary-text' : 'text-text'}`}>{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 mb-0 flex gap-2 border-t border-border pt-3 text-text-muted">
            <Mail size={15} className="mt-0.5 flex-none" aria-hidden="true" />
            تحقق من مجلد الرسائل غير المرغوب فيها إذا لم تجد الرسالة في صندوق الوارد خلال دقيقتين.
          </p>
        </div>
        <Button className={AUTH_BUTTON} loading={resending} loadingText="جارٍ الإرسال…" onClick={() => resend(sentTo)}>
          <RotateCw size={16} aria-hidden="true" />
          إعادة إرسال الرابط
        </Button>
        {/* لا يوجد بريد حقيقي في وضع الـ mock، فهذا الزر يفتح رابط الاستعادة (01.04). لا يظهر مع الـ API الفعلي */}
        {env.useMocks && (
          <Button variant="secondary" className={`${AUTH_BUTTON} mt-3`} onClick={() => navigate(`${PATHS.admin.resetPassword}?token=preview&email=${encodeURIComponent(sentTo)}`)}>
            معاينة رابط الاستعادة (عرض تفاعلي)
          </Button>
        )}
        <p role="status" className="m-0 min-h-5 pt-1 text-center text-[13px]/5 text-success">{resent ? 'أُعيد إرسال الطلب.' : ''}</p>
        {back}
      </AdminAuthSplit>
    );
  }

  return (
    <AdminAuthSplit variant="forgot">
      <div className={AUTH_CENTER_HEAD}>
        <span className={`${AUTH_ICON} border-primary/20 bg-primary-soft text-primary-text`} aria-hidden="true"><RotateCcwKey size={22} /></span>
        <h1 className={AUTH_FLOW_TITLE}>نسيت كلمة المرور؟</h1>
        <p className={AUTH_SUBTITLE}>أدخل بريدك الإلكتروني المسجّل في لوحة الإدارة وسنرسل لك رابطًا آمنًا لإعادة تعيين كلمة المرور.</p>
      </div>
      {notice && <AuthNotice notice={notice} />}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className={AUTH_FIELDS}>
        <Controller name="email" control={control} render={({ field, fieldState }) => (
          <TextField id="email" name="email" label="البريد الإلكتروني" type="email" dir="ltr" autoComplete="username" inputClassName={AUTH_INPUT} value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
        )} />
        <p className={`${AUTH_PANEL} m-0 flex gap-2.5 text-[13px]/5 text-text-muted`}>
          <Info size={16} className="mt-0.5 flex-none text-primary-text" aria-hidden="true" />
          لأسباب أمنية، لا نكشف ما إذا كان البريد الإلكتروني مسجلًا أم لا؛ إذا كان الحساب موجودًا ونشطًا سيصلك الرابط خلال دقائق.
        </p>
        <Button type="submit" className={AUTH_BUTTON} loading={isSubmitting} loadingText="جارٍ الإرسال…">
          إرسال رابط الاستعادة
          <ArrowLeft size={16} aria-hidden="true" />
        </Button>
      </form>
      {back}
    </AdminAuthSplit>
  );
}
