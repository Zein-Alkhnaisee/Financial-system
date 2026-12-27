import { useState, type FormEvent } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Check, Copy, ShieldAlert, ShieldCheck, TriangleAlert } from 'lucide-react';
import type { z } from 'zod';
import { Button, Checkbox, TextField } from '@/ui';
import { AsyncState } from '@/components';
import { AUTH_BUTTON, AUTH_CENTER_HEAD, AUTH_FIELDS, AUTH_FLOW_TITLE, AUTH_INPUT, AUTH_SUBTITLE } from '@/layouts/AuthLayout';
import { changeTemporaryPassword } from '../services/adminAuthService.ts';
import { beginTwoFactorSetup, completeTwoFactorSetup, confirmTwoFactorSetup } from '../services/adminTwoFactorService.ts';
import { firstLoginSchema } from '../schemas/authSchemas.ts';
import { AuthApiError, type AdminSession } from '../types/auth.types.ts';
import { noticeForError, type AuthNoticeKey } from '../utils/authNotices.ts';
import { buildOtpAuthUri, formatSecret, isValidTotpCode } from '../utils/twoFactor.ts';
import { AdminAuthSplit } from './AdminAuthShell.tsx';
import { AuthField } from './AuthField.tsx';
import { AuthNotice } from './AuthNotice.tsx';
import { BackupCodesPanel } from './BackupCodesPanel.tsx';
import { QrCode } from './QrCode.tsx';

const PASSWORD_FIELDS = [
  { name: 'current', label: 'كلمة المرور الحالية (المؤقتة)', autoComplete: 'current-password' },
  { name: 'password', label: 'كلمة المرور الجديدة', autoComplete: 'new-password' },
  { name: 'confirm', label: 'تأكيد كلمة المرور الجديدة', autoComplete: 'new-password' },
] as const;

const STEP_BADGE = 'inline-flex size-6 flex-none items-center justify-center rounded-full bg-primary text-xs font-semibold text-on-primary';

interface Props {
  email: string;
  challengeId: string;
  /** تُستدعى بعد تغيير كلمة المرور وربط التطبيق وحفظ رموز الاسترداد */
  onComplete: (session: AdminSession) => void;
}

/** أول دخول بكلمة مرور مؤقتة (الفيغما 01.07 ← 01.08 ← رموز الاسترداد). الجلسة لا تبدأ قبل إكمال الخطوات كلها */
export function FirstLoginFlow({ email, challengeId, onComplete }: Props) {
  const [enrollment, setEnrollment] = useState<{ session: AdminSession; setupId: string } | null>(null);
  const [notice, setNotice] = useState<AuthNoticeKey | null>(null);
  const { control, handleSubmit, formState: { isSubmitting } } = useForm({
    resolver: zodResolver(firstLoginSchema),
    defaultValues: { current: '', password: '', confirm: '' },
  });

  async function changePassword(values: z.infer<typeof firstLoginSchema>) {
    setNotice(null);
    try {
      setEnrollment(await changeTemporaryPassword(challengeId, values.current, values.password));
    } catch (error) {
      setNotice(noticeForError(error));
    }
  }

  if (enrollment) {
    return <Enrollment email={email} setupId={enrollment.setupId} onComplete={() => onComplete(enrollment.session)} />;
  }

  return (
    <AdminAuthSplit variant="first-login">
      <div className={AUTH_CENTER_HEAD}>
        <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-warning-soft px-3 py-1 text-xs/4.5 font-medium text-warning">
          <ShieldAlert size={14} aria-hidden="true" />
          إجراء إلزامي لتأمين الحساب
        </span>
        <h1 className={AUTH_FLOW_TITLE}>تغيير كلمة المرور المؤقتة</h1>
        <p className={AUTH_SUBTITLE}>مرحبًا بك في ريملينك. يرجى استبدال كلمة المرور المؤقتة بكلمة مرور خاصة بك قبل المتابعة إلى لوحة الإدارة.</p>
      </div>
      {notice && <AuthNotice notice={notice} />}
      <form onSubmit={handleSubmit(changePassword)} noValidate className={AUTH_FIELDS}>
        {PASSWORD_FIELDS.map(({ name, label, autoComplete }) => (
          <Controller key={name} name={name} control={control} render={({ field, fieldState }) => (
            <AuthField id={name} name={name} label={label} kind="password" autoComplete={autoComplete} value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
          )} />
        ))}
        <p className="m-0 flex gap-2.5 rounded-md border border-primary/15 bg-primary-soft p-4 text-[13px]/5 text-text-muted">
          <ShieldCheck size={16} className="mt-0.5 flex-none text-primary-text" aria-hidden="true" />
          بعد تحديث كلمة المرور ستنتقل مباشرة إلى إعداد التحقق بخطوتين. تخضع قواعد التحقق التقني النهائية لاعتماد السياسة الأمنية.
        </p>
        <Button type="submit" className={AUTH_BUTTON} loading={isSubmitting} loadingText="جارٍ الحفظ…">
          حفظ والمتابعة إلى الأمان
          <ArrowLeft size={16} aria-hidden="true" />
        </Button>
      </form>
    </AdminAuthSplit>
  );
}

/** ربط تطبيق المصادقة (01.08) ثم رموز الاسترداد */
function Enrollment({ email, setupId, onComplete }: { email: string; setupId: string; onComplete: () => void }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  // المفتاح يبقى في ذاكرة الصفحة فقط
  const setup = useQuery({
    queryKey: ['admin', 'two-factor-setup', setupId],
    queryFn: () => beginTwoFactorSetup(setupId),
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
  });

  async function copy(secret: string) {
    try {
      await navigator.clipboard.writeText(secret);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  async function confirm(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!isValidTotpCode(code)) {
      setError('الرمز مكوّن من 6 أرقام.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      setBackupCodes((await confirmTwoFactorSetup(setupId, code)).backupCodes);
    } catch (e) {
      const wrong = e instanceof AuthApiError && e.code === 'invalid-code';
      setError(wrong ? `الرمز غير صحيح. المحاولات المتبقية: ${e.attemptsLeft ?? 0}` : 'تعذّر التحقق. أعد تسجيل الدخول وحاول من جديد.');
    } finally {
      setBusy(false);
    }
  }

  async function finish() {
    setBusy(true);
    try {
      await completeTwoFactorSetup(setupId);
      onComplete();
    } catch {
      setError('تعذّر إكمال الإعداد. حاول من جديد.');
      setBusy(false);
    }
  }

  if (backupCodes) {
    return (
      <AdminAuthSplit variant="backup-codes">
        <div className={AUTH_CENTER_HEAD}>
          <h1 className={AUTH_FLOW_TITLE}>رموز الاسترداد الاحتياطية</h1>
          <p className={AUTH_SUBTITLE}>احفظ هذه الرموز في مكان آمن. يُستخدم كل رمز مرة واحدة فقط للدخول في حال فقدان هاتفك أو تطبيق المصادقة.</p>
        </div>
        <div className={AUTH_FIELDS}>
          <p className="m-0 flex gap-2.5 rounded-md border border-accent/30 bg-warning-soft p-4 text-[13px]/5 text-warning">
            <TriangleAlert size={16} className="mt-0.5 flex-none" aria-hidden="true" />
            لن تظهر هذه الرموز مرة أخرى بعد مغادرة هذه الصفحة. تأكد من نسخها أو حفظها قبل المتابعة.
          </p>
          <BackupCodesPanel codes={backupCodes} variant="tiles" />
          <div className="rounded-md border border-border bg-surface-2 px-4 py-3">
            <Checkbox id="first-login-saved" label="أؤكد أنني حفظت رموز الاسترداد الاحتياطية في مكان آمن" checked={saved} onChange={(e) => setSaved(e.target.checked)} />
          </div>
          {error && <p className="m-0 text-xs/4.5 text-danger" role="alert">{error}</p>}
          <Button className={AUTH_BUTTON} disabled={!saved} loading={busy} loadingText="جارٍ الإكمال…" onClick={() => void finish()}>
            إتمام التفعيل والدخول إلى لوحة الإدارة
            <Check size={16} aria-hidden="true" />
          </Button>
        </div>
      </AdminAuthSplit>
    );
  }

  return (
    <AdminAuthSplit variant="two-factor-setup">
      <div className={AUTH_CENTER_HEAD}>
        <h1 className={AUTH_FLOW_TITLE}>إعداد التحقق بخطوتين (2FA)</h1>
        <p className={AUTH_SUBTITLE}>امسح رمز الاستجابة السريعة عبر تطبيق المصادقة، ثم أدخل الرمز المكوّن من 6 أرقام لتفعيل الحماية.</p>
      </div>
      <AsyncState
        isLoading={setup.isLoading}
        isError={setup.isError}
        isEmpty={false}
        onRetry={() => void setup.refetch()}
        errorTitle="تعذّر تجهيز مفتاح الربط"
        errorMessage="أعد المحاولة."
      >
        {setup.data && (
          <div className="flex flex-col gap-4">
            <section className="flex flex-col-reverse items-center gap-4 rounded-md border border-border bg-surface-2 p-4 sm:flex-row-reverse sm:items-start">
              <div className="flex w-full min-w-0 flex-1 flex-col gap-2">
                <h2 className="m-0 flex items-center gap-2 text-sm/5 font-semibold text-heading">
                  <span className={STEP_BADGE} aria-hidden="true">1</span>
                  مسح رمز QR أو إدخال المفتاح يدويًا
                </h2>
                <p className="m-0 text-xs/5 text-text-muted">افتح تطبيق المصادقة على هاتفك واختر «إضافة حساب»، ثم امسح الرمز أو انسخ مفتاح الإعداد أدناه.</p>
                <div dir="ltr" className="flex items-center justify-between gap-2 rounded-sm border border-border bg-surface py-1.5 ps-2 pe-3">
                  <Button variant="ghost" size="sm" onClick={() => void copy(setup.data.secret)}>
                    <Copy size={13} aria-hidden="true" />
                    {copied ? 'نُسخ' : 'نسخ'}
                  </Button>
                  <bdi dir="ltr" className="min-w-0 truncate font-mono text-xs/5 text-heading">{formatSecret(setup.data.secret)}</bdi>
                </div>
              </div>
              <figure className="m-0 flex flex-none flex-col items-center gap-1.5">
                <div className="rounded-md border border-border bg-[#FFFFFF] p-2">
                  <QrCode value={buildOtpAuthUri(email, setup.data.secret)} label="رمز QR لربط تطبيق المصادقة" size={104} />
                </div>
                <figcaption dir="ltr" className="text-[10px]/4 text-text-muted">Google Authenticator / Authy</figcaption>
              </figure>
            </section>

            <form onSubmit={confirm} noValidate className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4">
              <h2 className="m-0 flex items-center gap-2 text-sm/5 font-semibold text-heading">
                <span className={STEP_BADGE} aria-hidden="true">2</span>
                التحقق من رمز المصادقة (TOTP)
              </h2>
              <TextField
                id="first-login-code" name="first-login-code" label="أدخل الرمز المكوّن من 6 أرقام الظاهر في التطبيق"
                dir="ltr" inputMode="numeric" autoComplete="one-time-code"
                inputClassName={`${AUTH_INPUT} tracking-[0.5em] [&[dir=ltr]]:text-center`}
                value={code} onChange={(e) => setCode(e.target.value)} error={error ?? undefined}
              />
              <Button type="submit" className={AUTH_BUTTON} loading={busy} loadingText="جارٍ التحقق…">
                تفعيل التحقق وعرض رموز الاسترداد
                <ArrowLeft size={16} aria-hidden="true" />
              </Button>
            </form>
          </div>
        )}
      </AsyncState>
    </AdminAuthSplit>
  );
}
