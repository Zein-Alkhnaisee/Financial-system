import { useState, type FormEvent } from 'react';
import { TextField } from '@/ui';
import {
  AuthApiError,
  OtpBoxes,
  verifyBackupCode,
  verifyTotpCode,
  isValidTotpCode,
  type AdminSession,
} from '@/features/auth';
import { PlatformAuthShell, PLATFORM_LINK, platformInput } from '../components/PlatformAuthShell.tsx';
import { PlatformButton } from '../components/PlatformButton.tsx';

interface Props {
  challengeId: string;
  onAuthenticated: (session: AdminSession) => void;
  /** رجوع لشاشة كلمة المرور؛ rateLimited عند استنفاد المحاولات */
  onBack: (rateLimited?: boolean) => void;
}

/** PA01-I رمز تطبيق المصادقة، و PA01-J رمز الاسترداد */
export function PlatformTwoFactorStep({ challengeId, onAuthenticated, onBack }: Props) {
  const [backup, setBackup] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function switchMode(next: boolean) {
    setBackup(next);
    setCode('');
    setError(null);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    if (backup ? !code.trim() : !isValidTotpCode(code)) {
      setError(backup ? 'أدخل رمز الاسترداد.' : 'أدخل الرمز المكوّن من 6 أرقام.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      onAuthenticated(await (backup ? verifyBackupCode : verifyTotpCode)(challengeId, code));
    } catch (e) {
      setSubmitting(false);
      const reason = e instanceof AuthApiError ? e.code : 'unknown';
      if (reason === 'rate-limited') onBack(true);
      else if (reason === 'invalid-token') onBack();
      else if (reason === 'invalid-code' || reason === 'invalid-backup-code') setError(backup ? 'رمز الاسترداد غير صحيح.' : 'الرمز غير صحيح.');
      else setError('تعذّر إكمال الطلب. حاول مرة أخرى بعد قليل.');
    }
  }

  return (
    <PlatformAuthShell
      title={backup ? 'استخدام رمز الاسترداد' : 'التحقق بخطوتين'}
      subtitle={backup ? 'استخدم أحد رموز الاسترداد المحفوظة لحسابك.' : 'أدخل الرمز المكوّن من 6 أرقام من تطبيق المصادقة.'}
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4.5">
        {backup ? (
          <TextField
            id="platform-backup-code"
            label="رمز الاسترداد"
            placeholder="أدخل رمز الاسترداد"
            autoComplete="off"
            inputClassName={platformInput(!!error)}
            error={error ?? undefined}
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
        ) : (
          <>
            <OtpBoxes
              id="platform-totp"
              label="رمز تطبيق المصادقة"
              value={code}
              onChange={setCode}
              invalid={!!error}
              autoFocus
              placeholder="–"
              boxClassName="h-15.5! max-w-16.5! rounded-xl! text-[22px]!"
              describedBy={error ? 'platform-totp-error' : undefined}
            />
            {error && <p id="platform-totp-error" role="alert" className="m-0 text-center text-[13px] text-danger">{error}</p>}
          </>
        )}
        <PlatformButton type="submit" loading={submitting}>تحقق وتسجيل الدخول</PlatformButton>
      </form>
      {backup ? (
        <PlatformButton variant="secondary" onClick={() => switchMode(false)}>العودة إلى رمز المصادقة</PlatformButton>
      ) : (
        <>
          <button type="button" className={PLATFORM_LINK} onClick={() => switchMode(true)}>استخدام رمز استرداد بديل</button>
          <PlatformButton variant="secondary" onClick={() => onBack()}>العودة إلى تسجيل الدخول</PlatformButton>
        </>
      )}
    </PlatformAuthShell>
  );
}
