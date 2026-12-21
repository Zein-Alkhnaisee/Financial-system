import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck } from 'lucide-react';
import { Alert, Button, TextField } from '@/ui';
import { AUTH_BUTTON, AUTH_CENTER_HEAD, AUTH_FIELDS, AUTH_FLOW_TITLE, AUTH_ICON, AUTH_INPUT, AUTH_LINK, AUTH_NOTICE, AUTH_SUBTITLE } from '@/layouts/AuthLayout';
import { verifyBackupCode, verifyTotpCode } from '../services/adminTwoFactorService.ts';
import { AuthApiError, type AdminSession } from '../types/auth.types.ts';
import type { AuthNoticeKey } from '../utils/authNotices.ts';
import { isValidBackupCode, isValidTotpCode } from '../utils/twoFactor.ts';
import { AuthNotice } from './AuthNotice.tsx';

interface Props {
  challengeId: string;
  onAuthenticated: (session: AdminSession) => void;
  /** رجوع لشاشة كلمة المرور (مع رسالة اختيارية، مثل انتهاء التحدّي) */
  onBack: (notice?: AuthNoticeKey) => void;
}

type Mode = 'totp' | 'backup';

/** دخول الأدمن بعد كلمة المرور: كود تطبيق المصادقة، أو كود احتياطي إن ضاع الهاتف */
export function TwoFactorChallenge({ challengeId, onAuthenticated, onBack }: Props) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<Mode>('totp');
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<AuthNoticeKey | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isBackup = mode === 'backup';

  function switchMode(next: Mode) {
    setMode(next);
    setValue('');
    setError(null);
    setNotice(null);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setNotice(null);
    if (!(isBackup ? isValidBackupCode(value) : isValidTotpCode(value))) {
      setError(t(isBackup ? 'twoFactor.errors.backupFormat' : 'twoFactor.errors.codeFormat'));
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const session = await (isBackup ? verifyBackupCode : verifyTotpCode)(challengeId, value);
      onAuthenticated(session);
    } catch (e) {
      setSubmitting(false);
      if (e instanceof AuthApiError && (e.code === 'invalid-code' || e.code === 'invalid-backup-code')) {
        setError(
          `${t(e.code === 'invalid-code' ? 'twoFactor.errors.invalidCode' : 'twoFactor.errors.invalidBackup')} ${t(
            'twoFactor.errors.attemptsLeft',
            { count: e.attemptsLeft ?? 0 },
          )}`,
        );
      } else if (e instanceof AuthApiError && e.code === 'rate-limited') {
        setError(null);
        setNotice('rate-limited');
      } else if (e instanceof AuthApiError && e.code === 'invalid-token') {
        onBack('session-expired');
      } else {
        setNotice('unknown');
      }
    }
  }

  return (
    <>
      <div className={AUTH_CENTER_HEAD}>
        <span className={`${AUTH_ICON} border-primary/20 bg-primary-soft text-primary-text`} aria-hidden="true"><ShieldCheck size={22} /></span>
        <h1 className={AUTH_FLOW_TITLE}>{t(isBackup ? 'twoFactor.backup.title' : 'twoFactor.challenge.title')}</h1>
        <p className={AUTH_SUBTITLE}>{t(isBackup ? 'twoFactor.backup.subtitle' : 'twoFactor.challenge.subtitle')}</p>
      </div>
      {notice && <AuthNotice notice={notice} />}
      <form onSubmit={onSubmit} noValidate className={AUTH_FIELDS}>
        {isBackup ? (
          <TextField
            id="backup-code"
            name="backup-code"
            label={t('twoFactor.backup.label')}
            dir="ltr"
            autoComplete="off"
            placeholder="XXXX-XXXX"
            inputClassName={`${AUTH_INPUT} uppercase text-center!`}
            hint={t('twoFactor.backup.hint')}
            error={error ?? undefined}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        ) : (
          <TextField
            id="totp-code"
            name="totp-code"
            label={t('twoFactor.challenge.label')}
            dir="ltr"
            inputMode="numeric"
            autoComplete="one-time-code"
            inputClassName={`${AUTH_INPUT} tracking-[0.5em] text-center!`}
            error={error ?? undefined}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        )}
        <Button type="submit" className={AUTH_BUTTON} loading={submitting} loadingText={t('twoFactor.challenge.submitting')}>
          {t('twoFactor.challenge.submit')}
        </Button>
      </form>
      {isBackup ? (
        <>
          <div className={`${AUTH_NOTICE} mt-4 mb-0`}>
            <Alert tone="info">{t('twoFactor.backup.info')}</Alert>
          </div>
          <button type="button" className={`${AUTH_LINK} cursor-pointer border-0 bg-transparent p-0`} onClick={() => switchMode('totp')}>
            {t('twoFactor.backup.useApp')}
          </button>
        </>
      ) : (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-sm/5">
          <button type="button" className="cursor-pointer border-0 bg-transparent p-0 font-medium text-primary-text hover:underline" onClick={() => switchMode('backup')}>
            {t('twoFactor.challenge.useBackup')}
          </button>
          <button type="button" className="cursor-pointer border-0 bg-transparent p-0 text-text-muted hover:underline" onClick={() => onBack()}>
            {t('twoFactor.challenge.back')}
          </button>
        </div>
      )}
    </>
  );
}
