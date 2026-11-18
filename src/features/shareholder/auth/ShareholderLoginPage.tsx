import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Button, PhoneInput, TextField } from '@/design-system';
import { env } from '@/configs/env';
import { PATHS } from '@/configs/paths';
import { toWesternDigits } from '@/utils';
import { useAuthStore } from '@/store/authStore';

/** دخول المساهم: رقم الهاتف ثم رمز OTP من 6 أرقام (القسم 5.1 بالتحليل) */
export function ShareholderLoginPage() {
  const navigate = useNavigate();
  const { token, role, login } = useAuthStore();
  const [step, setStep] = useState('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  if (token && role === 'shareholder') return <Navigate to={PATHS.shareholder.home} replace />;

  function sendCode(e) {
    e.preventDefault();
    if (toWesternDigits(phone).replace(/\D/g, '').length < 6) return setError('أدخل رقم هاتف صالحًا');
    setError('');
    setStep('code'); // TODO: POST /app/auth/request-otp (رسالة عامة سواء كان الرقم مسجلًا أم لا)
  }

  function verify(e) {
    e.preventDefault();
    if (!/^\d{6}$/.test(toWesternDigits(code))) return setError('الرمز مكوّن من 6 أرقام');
    setError('');
    if (!env.useMocks) return; // TODO: POST /app/auth/verify-otp
    login({ token: 'mock-shareholder-token', role: 'shareholder', user: { name: 'أحمد', roleLabel: 'مساهم' } });
    navigate(PATHS.shareholder.home, { replace: true });
  }

  return (
    <main className="grid min-h-full place-items-center bg-bg p-6">
      <form onSubmit={step === 'phone' ? sendCode : verify} noValidate className="flex w-full max-w-[400px] flex-col gap-4 rounded-[12px] border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
        <h1 className="m-0 text-[24px] leading-8 font-semibold text-heading">ريملينك</h1>
        {step === 'phone' ? (
          <>
            <PhoneInput id="phone" label="رقم الهاتف" value={phone} onChange={(e) => setPhone(e.target.value)} error={error} />
            <Button type="submit">إرسال الرمز</Button>
          </>
        ) : (
          <>
            <TextField id="otp" label="رمز التحقق" hint="أرسلنا رمزًا من 6 أرقام عبر واتساب" dir="ltr" inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value)} error={error} />
            <Button type="submit">دخول</Button>
            <Button variant="ghost" onClick={() => { setStep('phone'); setCode(''); setError(''); }}>تغيير الرقم</Button>
          </>
        )}
      </form>
    </main>
  );
}
