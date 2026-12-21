import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { z } from 'zod';
import { Alert, Button, TextField } from '@/ui';
import { PATHS } from '@/configs/paths';
import { AdminAuthSplit, AuthApiError, isValidTotpCode } from '@/features/auth';
import { AUTH_BUTTON, AUTH_FIELDS, AUTH_FLOW_TITLE, AUTH_INPUT, AUTH_PANEL, AUTH_SUBTITLE } from '@/layouts/AuthLayout';
import { useAuthStore } from '@/store/authStore';
import { confirmEmailChange, requestEmailChange } from '../services/profileApi.ts';

type Step = 'form' | 'verify' | 'done';

const LINK = 'cursor-pointer border-0 bg-transparent p-0 text-sm/5 hover:underline disabled:cursor-default disabled:opacity-60';
const FAILED = 'تعذّر إتمام العملية. حاول مرة أخرى.';

/** 01.12 – 01.14 — تغيير البريد الإلكتروني: نموذج ثم رمز تحقق ثم نجاح */
export function ChangeEmailPage() {
    const navigate = useNavigate();
    const current = useAuthStore((s) => s.user?.email ?? '');
    const [step, setStep] = useState<Step>('form');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [code, setCode] = useState('');
    const [errors, setErrors] = useState<{ email?: string; password?: string; code?: string; form?: string }>({});
    const [busy, setBusy] = useState(false);
    const [resent, setResent] = useState(false);

    const newEmail = email.trim().toLowerCase();
    const back = () => navigate(PATHS.admin.profile);

    async function run(action: () => Promise<void>) {
        setErrors({});
        setResent(false);
        setBusy(true);
        try {
            await action();
        } catch (error) {
            const reason = error instanceof AuthApiError ? error.code : 'unknown';
            if (reason === 'invalid-credentials') setErrors({ password: 'كلمة المرور الحالية غير صحيحة.' });
            else if (reason === 'invalid-code') setErrors({ code: 'رمز التحقق غير صحيح.' });
            else setErrors({ form: FAILED });
        } finally {
            setBusy(false);
        }
    }

    function send(event: FormEvent) {
        event.preventDefault();
        if (busy) return;
        const emailError = !z.email().safeParse(newEmail).success
            ? 'أدخل بريدًا إلكترونيًا صحيحًا.'
            : newEmail === current.toLowerCase()
                ? 'البريد الجديد مطابق للبريد الحالي.'
                : undefined;
        const passwordError = password ? undefined : 'أدخل كلمة المرور الحالية.';
        if (emailError || passwordError) {
            setErrors({ email: emailError, password: passwordError });
            return;
        }
        void run(async () => {
            await requestEmailChange(newEmail, password);
            setStep('verify');
        });
    }

    function verify(event: FormEvent) {
        event.preventDefault();
        if (busy) return;
        if (!isValidTotpCode(code)) {
            setErrors({ code: 'الرمز مكوّن من 6 أرقام.' });
            return;
        }
        void run(async () => {
            await confirmEmailChange(current, newEmail, code.trim());
            useAuthStore.setState((state) => ({ user: state.user && { ...state.user, email: newEmail } }));
            setStep('done');
        });
    }

    const formError = errors.form && <div className="mb-4"><Alert tone="danger">{errors.form}</Alert></div>;

    if (step === 'done') {
        // بعد النجاح صار بريد الـ store هو الجديد
        return (
            <AdminAuthSplit variant="email-changed">
                <h1 className={AUTH_FLOW_TITLE}>تم تغيير البريد الإلكتروني بنجاح</h1>
                <p className={AUTH_SUBTITLE}>أصبح بريدك الإلكتروني المعتمد لتسجيل الدخول واستلام إشعارات الأمان هو:</p>
                <div className={`${AUTH_PANEL} my-6 flex items-center justify-between gap-3`}>
                    <span className="text-xs/5 text-text-muted">البريد المعتمد</span>
                    <bdi dir="ltr" className="truncate text-sm/5.5 font-semibold text-heading">{current}</bdi>
                </div>
                <Button className={AUTH_BUTTON} onClick={back}>العودة إلى إعدادات الحساب والأمان</Button>
            </AdminAuthSplit>
        );
    }

    if (step === 'verify') {
        return (
            <AdminAuthSplit variant="verify-email">
                <div className="mb-6">
                    <h1 className={AUTH_FLOW_TITLE}>التحقق من البريد الجديد</h1>
                    <p className={AUTH_SUBTITLE}>أدخل رمز التحقق المكون من 6 أرقام المرسل إلى <bdi dir="ltr" className="font-medium text-text">{newEmail}</bdi></p>
                </div>
                {formError}
                <form onSubmit={verify} noValidate className={AUTH_FIELDS}>
                    <TextField id="email-code" name="email-code" label="رمز التحقق" dir="ltr" inputMode="numeric" autoComplete="one-time-code" inputClassName={`${AUTH_INPUT} tracking-[0.5em] text-center!`} value={code} onChange={(e) => setCode(e.target.value)} error={errors.code} />
                    <Button type="submit" className={AUTH_BUTTON} loading={busy} loadingText="جارٍ التأكيد…">تأكيد البريد الإلكتروني الجديد</Button>
                </form>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <button type="button" disabled={busy} className={`${LINK} font-medium text-primary-text`} onClick={() => void run(async () => { await requestEmailChange(newEmail, password); setResent(true); })}>
                        إعادة إرسال الرمز
                    </button>
                    <button type="button" className={`${LINK} text-text-muted`} onClick={back}>إلغاء والعودة</button>
                </div>
                <p role="status" className="m-0 min-h-5 pt-2 text-center text-[13px]/5 text-success">{resent ? 'أُعيد إرسال الرمز.' : ''}</p>
            </AdminAuthSplit>
        );
    }

    return (
        <AdminAuthSplit variant="change-email">
            <div className="mb-6">
                <h1 className={AUTH_FLOW_TITLE}>تغيير البريد الإلكتروني</h1>
                <p className={AUTH_SUBTITLE}>أدخل البريد الإلكتروني الجديد وأكد هويتك بكلمة المرور الحالية ليصلك رمز التحقق.</p>
            </div>
            {formError}
            <form onSubmit={send} noValidate className={AUTH_FIELDS}>
                <div className="flex flex-col gap-1">
                    <span className="text-sm/5 font-medium text-text">البريد الإلكتروني الحالي</span>
                    <bdi dir="ltr" className="flex h-12 items-center rounded-md border border-border bg-surface-2 px-3 text-sm/5 text-text-muted">{current}</bdi>
                </div>
                <TextField id="new-email" name="new-email" label="البريد الإلكتروني الجديد" type="email" dir="ltr" autoComplete="email" inputClassName={AUTH_INPUT} value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
                <TextField
                    id="current-password"
                    name="current-password"
                    label="كلمة المرور الحالية للتأكيد"
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    autoComplete="current-password"
                    inputClassName={`${AUTH_INPUT} pr-11`}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    error={errors.password}
                    adornment={
                        <button type="button" className="absolute inset-y-0 right-2 cursor-pointer border-0 bg-transparent px-1 text-text-muted" aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'} onClick={() => setShowPassword((v) => !v)}>
                            {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                        </button>
                    }
                />
                <p className={`${AUTH_PANEL} m-0 text-[13px]/5 text-text-muted`}>سيبقى بريدك الإلكتروني الحالي فعالًا دون تغيير حتى يتم التحقق من ملكية البريد الجديد.</p>
                <Button type="submit" className={AUTH_BUTTON} loading={busy} loadingText="جارٍ الإرسال…">إرسال رمز التحقق</Button>
                <Button variant="secondary" className={AUTH_BUTTON} onClick={back}>إلغاء والعودة</Button>
            </form>
        </AdminAuthSplit>
    );
}
