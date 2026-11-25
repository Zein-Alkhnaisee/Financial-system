import { useState } from 'react';
import { AsYouType } from 'libphonenumber-js';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Alert } from '@/ui';
import { env } from '@/configs/env';
import { PATHS } from '@/configs/paths';
import { useCountdown } from '@/hooks/useCountdown';
import { useAuthStore } from '@/store/authStore';
import { AUTH_NOTICE } from '@/layouts/AuthLayout';
import { toWesternDigits } from '@/utils';
import { ShareholderAuthShell } from '../components/ShareholderAuthShell.tsx';
import { ShareholderOtpStep } from '../components/ShareholderOtpStep.tsx';
import { ShareholderPhoneStep } from '../components/ShareholderPhoneStep.tsx';
import { shareholderPhoneSchema } from '../schemas/authSchemas.ts';
import { requestShareholderOtp, verifyShareholderOtp } from '../services/shareholderAuthService.ts';
import { AuthApiError } from '../types/auth.types.ts';
import { LOCKOUT_MINUTES, readNotice } from '../utils/authNotices.ts';
import { SHAREHOLDER_SESSION_MINUTES } from '../utils/shareholderSession.ts';

type NoticeKey = 'sessionExpired' | 'loggedOut' | 'rateLimited' | 'unknown';

const NOTICE_TONE = { sessionExpired: 'warning', loggedOut: 'info', rateLimited: 'danger', unknown: 'danger' } as const;

/** الرسالة الأولية: من تحويل سابق (location.state)، أو ‎?reason=session-expired‎ لمعاينة الحالة في وضع المحاكاة */
function initialNotice(state: unknown, search: string): NoticeKey | null {
  const fromState = readNotice(state);
  if (fromState === 'session-expired') return 'sessionExpired';
  if (fromState === 'logged-out') return 'loggedOut';
  if (env.useMocks && new URLSearchParams(search).get('reason') === 'session-expired') return 'sessionExpired';
  return null;
}

/** دخول المساهم: رقم الهاتف ثم رمز OTP من 6 أرقام عبر واتساب (جلسة 15 دقيقة، القسم 5.3) */
export function ShareholderLoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { token, role, login } = useAuthStore();
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [dial, setDial] = useState('+963');
  const [national, setNational] = useState('');
  const [phoneError, setPhoneError] = useState<string | undefined>();
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<{ attemptsLeft?: number } | null>(null);
  const [notice, setNotice] = useState<NoticeKey | null>(() => initialNotice(location.state, location.search));
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const resend = useCountdown(0);

  if (token && role === 'shareholder') return <Navigate to={PATHS.shareholder.home} replace />;

  // الرقم بصيغة دولية بلا صفر بادئ: +963933765210
  const fullPhone = `${dial}${toWesternDigits(national).replace(/\D/g, '').replace(/^0+/, '')}`;

  async function sendCode() {
    if (!shareholderPhoneSchema.safeParse(national).success) {
      setPhoneError(t('shareholderAuth.errors.phone'));
      return;
    }
    setPhoneError(undefined);
    setNotice(null);
    setSending(true);
    try {
      const result = await requestShareholderOtp(fullPhone);
      resend.restart(result.resendAfterSeconds);
      setCode('');
      setCodeError(null);
      setStep('code');
    } catch (error) {
      setNotice(error instanceof AuthApiError && error.code === 'rate-limited' ? 'rateLimited' : 'unknown');
    } finally {
      setSending(false);
    }
  }

  async function resendCode() {
    setNotice(null);
    setCode('');
    setCodeError(null);
    try {
      const result = await requestShareholderOtp(fullPhone);
      resend.restart(result.resendAfterSeconds);
    } catch {
      setNotice('unknown');
    }
  }

  async function verify(entered: string) {
    if (verifying) return;
    setNotice(null);
    setVerifying(true);
    try {
      const session = await verifyShareholderOtp(fullPhone, entered);
      login({ token: session.token, role: 'shareholder', user: session.user });
      navigate(PATHS.shareholder.home, { replace: true });
    } catch (error) {
      setVerifying(false);
      if (error instanceof AuthApiError && error.code === 'invalid-code') {
        setCodeError({ attemptsLeft: error.attemptsLeft });
      } else if (error instanceof AuthApiError && error.code === 'rate-limited') {
        // الإيقاف المؤقت: لا فائدة من خانات الرمز، فنعود لخطوة الرقم مع الرسالة
        setCode('');
        setCodeError(null);
        setStep('phone');
        setNotice('rateLimited');
      } else {
        setNotice('unknown');
      }
    }
  }

  function changePhone() {
    setStep('phone');
    setCode('');
    setCodeError(null);
    setNotice(null);
  }

  return (
    <ShareholderAuthShell>
      {notice && (
        <div className={AUTH_NOTICE}>
          <Alert tone={NOTICE_TONE[notice]} title={t(`shareholderAuth.notices.${notice}.title`)}>
            {t(`shareholderAuth.notices.${notice}.body`, { minutes: notice === 'rateLimited' ? LOCKOUT_MINUTES : SHAREHOLDER_SESSION_MINUTES })}
          </Alert>
        </div>
      )}
      {step === 'phone' ? (
        <ShareholderPhoneStep
          dial={dial}
          onDialChange={setDial}
          phone={national}
          onPhoneChange={(value) => {
            setNational(value);
            setPhoneError(undefined);
          }}
          error={phoneError}
          loading={sending}
          onSubmit={() => void sendCode()}
        />
      ) : (
        <ShareholderOtpStep
          phoneDisplay={new AsYouType().input(fullPhone)}
          code={code}
          onCodeChange={(value) => {
            setCode(value);
            setCodeError(null);
          }}
          onComplete={(value) => void verify(value)}
          error={codeError}
          verifying={verifying}
          resendRemaining={resend.remaining}
          onResend={() => void resendCode()}
          onChangePhone={changePhone}
        />
      )}
    </ShareholderAuthShell>
  );
}
