import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Button, Checkbox, Stepper } from '@/ui';
import { AsyncState } from '@/components';
import { AUTH_FIELDS, AUTH_HEAD, AUTH_LINK, AUTH_SUBMIT, AUTH_SUBTITLE } from '@/layouts/AuthLayout';
import { beginTwoFactorSetup, completeTwoFactorSetup, confirmTwoFactorSetup } from '../services/adminTwoFactorService.ts';
import { AuthApiError } from '../types/auth.types.ts';
import { buildOtpAuthUri, formatSecret, isValidTotpCode } from '../utils/twoFactor.ts';
import { BackupCodesPanel } from './BackupCodesPanel.tsx';
import { OtpField } from './OtpField.tsx';
import { QrCode } from './QrCode.tsx';

interface Props {
  email: string;
  challengeId: string;
  /** اكتمل الربط وحُفظت الأكواد: التحقق الثنائي صار مفعّلًا */
  onComplete: () => void;
  /** إلغاء قبل الإكمال (لا يتغير شيء في الحساب) */
  onCancel: () => void;
}

const LINK_BUTTON = `${AUTH_LINK} cursor-pointer border-0 bg-transparent p-0`;

/** تفعيل اختياري من إعدادات الأمان: ربط تطبيق المصادقة (QR) ← تأكيد الكود ← حفظ الأكواد الاحتياطية */
export function TwoFactorSetup({ email, challengeId, onComplete, onCancel }: Props) {
  const { t } = useTranslation();
  const [step, setStep] = useState(0);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);

  // المفتاح يبقى في ذاكرة الصفحة (كاش الاستعلام) ولا يُخزَّن في أي تخزين دائم
  const setup = useQuery({
    queryKey: ['admin', 'two-factor-setup', challengeId],
    queryFn: () => beginTwoFactorSetup(challengeId),
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
  });

  const handleExpired = (e: unknown) => {
    if (e instanceof AuthApiError && e.code === 'invalid-token') {
      onCancel();
      return true;
    }
    return false;
  };

  async function confirm(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!isValidTotpCode(code)) {
      setError(t('twoFactor.errors.codeFormat'));
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const result = await confirmTwoFactorSetup(challengeId, code);
      setBackupCodes(result.backupCodes);
      setStep(2);
    } catch (e) {
      if (handleExpired(e)) return;
      if (e instanceof AuthApiError && e.code === 'invalid-code') {
        setError(`${t('twoFactor.errors.invalidCode')} ${t('twoFactor.errors.attemptsLeft', { count: e.attemptsLeft ?? 0 })}`);
      } else if (e instanceof AuthApiError && e.code === 'rate-limited') {
        setError(t('twoFactor.errors.locked'));
      } else {
        setError(t('twoFactor.errors.generic'));
      }
    } finally {
      setBusy(false);
    }
  }

  async function finish() {
    if (busy || !saved) return;
    setBusy(true);
    try {
      await completeTwoFactorSetup(challengeId);
      onComplete();
    } catch (e) {
      if (!handleExpired(e)) setError(t('twoFactor.errors.generic'));
      setBusy(false);
    }
  }

  const steps = [t('twoFactor.setup.steps.link'), t('twoFactor.setup.steps.confirm'), t('twoFactor.setup.steps.backup')];
  const head = [
    ['twoFactor.setup.title', 'twoFactor.setup.subtitle'],
    ['twoFactor.setup.confirmTitle', null],
    ['twoFactor.setup.backupTitle', 'twoFactor.setup.backupSubtitle'],
  ][step];

  return (
    <>
      <div className={AUTH_HEAD}>
        <h2 className="m-0 text-lg/7 font-semibold text-heading">{t(head[0] as string)}</h2>
        <p className={AUTH_SUBTITLE}>
          {head[1] ? t(head[1]) : `${t('twoFactor.setup.confirmSubtitle', { app: t('common.appName') })}`}
        </p>
      </div>
      <div className="mb-5">
        <Stepper steps={steps} current={step} />
      </div>

      {step === 0 && (
        <AsyncState
          isLoading={setup.isLoading}
          isError={setup.isError}
          isEmpty={false}
          onRetry={() => void setup.refetch()}
          errorTitle={t('twoFactor.setup.loadError')}
          errorMessage={t('twoFactor.setup.loadErrorBody')}
        >
          {setup.data && (
            <div className="flex flex-col gap-4">
              <ol className="m-0 flex flex-col gap-2 ps-5 text-sm/5.5 text-text">
                <li>{t('twoFactor.setup.instruction1')}</li>
                <li>{t('twoFactor.setup.instruction2')}</li>
              </ol>
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-border bg-surface p-4">
                <div className="flex min-w-0 flex-[1_1_160px] flex-col gap-2">
                  <span className="text-xs/5 text-text-muted">{t('twoFactor.setup.manual')}</span>
                  <bdi dir="ltr" className="w-fit rounded-sm bg-surface-2 px-3 py-1.5 font-mono text-xs/5 tracking-widest text-heading">
                    {formatSecret(setup.data.secret)}
                  </bdi>
                  <span className="text-xs/5 text-text-muted">{t('twoFactor.setup.keyType')}</span>
                </div>
                <QrCode value={buildOtpAuthUri(email, setup.data.secret)} label={t('twoFactor.setup.qrLabel')} />
              </div>
              <Button className="w-full justify-center" onClick={() => setStep(1)}>
                {t('twoFactor.setup.next')}
              </Button>
              <button type="button" className={`${LINK_BUTTON} self-start`} onClick={onCancel}>
                {t('twoFactor.setup.cancel')}
              </button>
            </div>
          )}
        </AsyncState>
      )}

      {step === 1 && (
        <>
          <form onSubmit={confirm} noValidate className={AUTH_FIELDS}>
            <OtpField id="setup-code" value={code} onChange={setCode} hint={t('twoFactor.setup.confirmHint')} error={error ?? undefined} />
            <Button type="submit" className={AUTH_SUBMIT} loading={busy} loadingText={t('twoFactor.setup.confirming')}>
              {t('twoFactor.setup.confirm')}
            </Button>
          </form>
          <button
            type="button"
            className={`${LINK_BUTTON} self-start`}
            onClick={() => {
              setStep(0);
              setCode('');
              setError(null);
            }}
          >
            {t('twoFactor.setup.showQrAgain')}
          </button>
        </>
      )}

      {step === 2 && (
        <div className={AUTH_FIELDS}>
          <BackupCodesPanel codes={backupCodes} />
          <Checkbox id="backup-saved" label={t('twoFactor.setup.saved')} checked={saved} onChange={(e) => setSaved(e.target.checked)} />
          {error && <p className="m-0 text-xs/4.5 text-danger" role="alert">{error}</p>}
          <Button className="w-full justify-center" disabled={!saved} loading={busy} loadingText={t('twoFactor.setup.finishing')} onClick={() => void finish()}>
            {t('twoFactor.setup.finish')}
          </Button>
        </div>
      )}
    </>
  );
}
