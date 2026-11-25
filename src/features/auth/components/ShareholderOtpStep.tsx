import { useTranslation } from 'react-i18next';
import { ChevronRight, Clock } from 'lucide-react';
import { Alert } from '@/ui';
import { formatClock } from '@/hooks/useCountdown';
import { AUTH_BACK, AUTH_HEAD, AUTH_SUBTITLE, AUTH_TITLE } from '@/layouts/AuthLayout';
import { OtpBoxes } from './OtpBoxes.tsx';
import { SHAREHOLDER_OTP_VALID_MINUTES } from '../utils/shareholderSession.ts';

interface Props {
  /** الرقم بصيغة دولية منسّقة، مثل +963 933 765 210 */
  phoneDisplay: string;
  code: string;
  onCodeChange: (code: string) => void;
  onComplete: (code: string) => void;
  /** وُجد خطأ بالرمز: المحاولات المتبقية (إن أعادها الخادم) */
  error: { attemptsLeft?: number } | null;
  verifying: boolean;
  resendRemaining: number;
  onResend: () => void;
  onChangePhone: () => void;
}

/** الخطوة الثانية لدخول المساهم: رمز من 6 خانات يُتحقَّق منه تلقائيًا عند اكتماله */
export function ShareholderOtpStep({
  phoneDisplay,
  code,
  onCodeChange,
  onComplete,
  error,
  verifying,
  resendRemaining,
  onResend,
  onChangePhone,
}: Props) {
  const { t } = useTranslation();
  return (
    <>
      <button
        type="button"
        onClick={onChangePhone}
        className={`${AUTH_BACK} cursor-pointer border-0 bg-transparent p-0`}
      >
        <ChevronRight size={16} strokeWidth={1.5} className="ltr:rotate-180" aria-hidden="true" />
        {t('shareholderAuth.otp.back')}
      </button>
      <div className={AUTH_HEAD}>
        <h1 className={AUTH_TITLE}>{t('shareholderAuth.otp.title')}</h1>
        <p className={AUTH_SUBTITLE}>
          {t('shareholderAuth.otp.subtitle')}{' '}
          <bdi dir="ltr" className="font-semibold text-text">{phoneDisplay}</bdi>
        </p>
      </div>
      <OtpBoxes
        id="shareholder-otp"
        label={t('shareholderAuth.otp.groupLabel')}
        value={code}
        onChange={onCodeChange}
        onComplete={onComplete}
        invalid={Boolean(error)}
        readOnly={verifying}
        autoFocus
        describedBy={error ? 'shareholder-otp-error' : undefined}
      />
      {error && (
        <div id="shareholder-otp-error" className="mt-4">
          <Alert tone="danger" title={t('shareholderAuth.errors.invalidCode')}>
            {error.attemptsLeft !== undefined
              ? t('shareholderAuth.errors.attemptsLeft', { count: error.attemptsLeft })
              : null}
          </Alert>
        </div>
      )}
      {verifying && (
        <p role="status" className="mt-3 mb-0 text-center text-xs/4.5 text-text-muted">
          {t('shareholderAuth.otp.verifying')}
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs/4.5 text-text-muted">
        {resendRemaining > 0 ? (
          <span className="inline-flex items-center gap-1">
            <Clock size={14} strokeWidth={1.5} className="flex-none" aria-hidden="true" />
            {t('shareholderAuth.otp.resendIn', { time: formatClock(resendRemaining) })}
          </span>
        ) : (
          <button
            type="button"
            onClick={onResend}
            disabled={verifying}
            className="cursor-pointer border-0 bg-transparent p-0 text-xs/4.5 font-medium text-primary-text hover:underline disabled:cursor-not-allowed disabled:opacity-55"
          >
            {t('shareholderAuth.otp.resend')}
          </button>
        )}
        <span>{t('shareholderAuth.otp.validity', { count: SHAREHOLDER_OTP_VALID_MINUTES })}</span>
      </div>
    </>
  );
}
