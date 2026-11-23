import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Button, PhoneInput, TextField } from '@/ui';
import { PATHS } from '@/configs/paths';
import { useAuthStore } from '@/store/authStore';
import { AuthNotice } from '../components/AuthNotice.tsx';
import { shareholderOtpSchema, shareholderPhoneSchema } from '../schemas/authSchemas.ts';
import { requestShareholderOtp, verifyShareholderOtp } from '../services/shareholderAuthService.ts';
import { noticeForError, type AuthNoticeKey } from '../utils/authNotices.ts';

/** دخول المساهم: رقم الهاتف ثم رمز OTP من 6 أرقام (القسم 5.1 بالتحليل) */
export function ShareholderLoginPage() {
  const navigate = useNavigate();
  const { token, role, login } = useAuthStore();
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState<AuthNoticeKey | null>(null);
  const [loading, setLoading] = useState(false);

  if (token && role === 'shareholder') return <Navigate to={PATHS.shareholder.home} replace />;

  async function sendCode(e: FormEvent) {
    e.preventDefault();
    const parsed = shareholderPhoneSchema.safeParse(phone);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'أدخل رقم هاتف صالحًا');
      return;
    }
    setError('');
    setNotice(null);
    setLoading(true);
    try {
      await requestShareholderOtp(phone);
      setStep('code');
    } catch (err) {
      setNotice(noticeForError(err));
    } finally {
      setLoading(false);
    }
  }

  async function verify(e: FormEvent) {
    e.preventDefault();
    const parsed = shareholderOtpSchema.safeParse(code);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'الرمز مكوّن من 6 أرقام');
      return;
    }
    setError('');
    setNotice(null);
    setLoading(true);
    try {
      const session = await verifyShareholderOtp(phone, code);
      login({ token: session.token, role: 'shareholder', user: session.user });
      navigate(PATHS.shareholder.home, { replace: true });
    } catch (err) {
      setNotice(noticeForError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-full place-items-center bg-bg p-6">
      <form
        onSubmit={step === 'phone' ? sendCode : verify}
        noValidate
        className="flex w-full max-w-[400px] flex-col gap-4 rounded-md border border-border bg-surface p-6 shadow-card"
      >
        <h1 className="m-0 text-2xl/8 font-semibold text-heading">ريملينك</h1>
        {notice && <AuthNotice notice={notice} />}
        {step === 'phone' ? (
          <>
            <PhoneInput
              id="phone"
              label="رقم الهاتف"
              value={phone}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPhone(e.target.value)}
              error={error}
            />
            <Button type="submit" loading={loading}>إرسال الرمز</Button>
          </>
        ) : (
          <>
            <TextField
              id="otp"
              label="رمز التحقق"
              hint="أرسلنا رمزًا من 6 أرقام عبر واتساب"
              dir="ltr"
              inputMode="numeric"
              value={code}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCode(e.target.value)}
              error={error}
            />
            <Button type="submit" loading={loading}>دخول</Button>
            <Button
              variant="ghost"
              disabled={loading}
              onClick={() => {
                setStep('phone');
                setCode('');
                setError('');
                setNotice(null);
              }}
            >
              تغيير الرقم
            </Button>
          </>
        )}
      </form>
    </main>
  );
}
