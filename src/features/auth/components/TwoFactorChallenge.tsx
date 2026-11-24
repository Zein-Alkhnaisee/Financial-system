import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Button, TextField } from '@/ui';
import { AUTH_FIELDS, AUTH_FOOTNOTE, AUTH_HEAD, AUTH_LINK, AUTH_NOTICE, AUTH_SUBMIT, AUTH_SUBTITLE, AUTH_TITLE } from '@/layouts/AuthLayout';
import { verifyBackupCode, verifyTotpCode } from '../services/adminTwoFactorService.ts';
import { AuthApiError, type AdminSession } from '../types/auth.types.ts';
import { LOCKOUT_MINUTES, MAX_FAILED_ATTEMPTS, type AuthNoticeKey } from '../utils/authNotices.ts';
import { isValidBackupCode, isValidTotpCode } from '../utils/twoFactor.ts';
import { AuthNotice } from './AuthNotice.tsx';
import { OtpField } from './OtpField.tsx';

interface Props {
  email: string;
  challengeId: string;
  onAuthenticated: (session: AdminSession) => void;
  /** رجوع لشاشة كلمة المرور (مع رسالة اختيارية، مثل انتهاء التحدّي) */
  onBack: (notice?: AuthNoticeKey) => void;
}

type Mode = 'totp' | 'backup';

/** دخول الأدمن بعد كلمة المرور: كود تطبيق المصادقة، أو كود احتياطي إن ضاع الهاتف */
export function TwoFactorChallenge({ email, challengeId, onAuthenticated, onBack }: Props) {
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
      <div className={AUTH_HEAD}>
        <h1 className={AUTH_TITLE}>{t(isBackup ? 'twoFactor.backup.title' : 'twoFactor.challenge.title')}</h1>
        <p className={AUTH_SUBTITLE}>
          {isBackup ? (
            t('twoFactor.backup.subtitle')
          ) : (
            <>
              {t('twoFactor.challenge.subtitlePrefix')} «{t('common.appName')} · <bdi dir="ltr">{email}</bdi>».
            </>
          )}
        </p>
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
            inputClassName="uppercase"
            hint={t('twoFactor.backup.hint')}
            error={error ?? undefined}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        ) : (
          <OtpField id="totp-code" value={value} onChange={setValue} hint={t('twoFactor.challenge.hint')} error={error ?? undefined} />
        )}
        <Button type="submit" className={AUTH_SUBMIT} loading={submitting} loadingText={t('twoFactor.challenge.submitting')}>
          {t('twoFactor.challenge.submit')}
        </Button>
      </form>
      {isBackup ? (
        <>
          <div className={`${AUTH_NOTICE} mt-4 mb-0`}>
            <Alert tone="info">{t('twoFactor.backup.info')}</Alert>
          </div>
          <button
            type="button"
            className={`${AUTH_LINK} cursor-pointer border-0 bg-transparent p-0`}
            onClick={() => switchMode('totp')}
          >
            {t('twoFactor.backup.useApp')}
          </button>
        </>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <Button variant="ghost" size="sm" onClick={() => switchMode('backup')}>
              {t('twoFactor.challenge.useBackup')}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => onBack()}>
              {t('twoFactor.challenge.back')}
            </Button>
          </div>
          <p className={AUTH_FOOTNOTE}>
            {t('twoFactor.challenge.footnote', { max: MAX_FAILED_ATTEMPTS, minutes: LOCKOUT_MINUTES })}
          </p>
        </>
      )}
    </>
  );
}
