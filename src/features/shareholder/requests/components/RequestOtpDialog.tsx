import { useState } from 'react';
import { Clock, ShieldCheck, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Alert, Amount } from '@/ui';
import { OtpBoxes } from '@/features/auth';
import { SHAREHOLDER_OTP_VALID_MINUTES } from '@/features/auth/utils/shareholderSession';
import { formatClock, useCountdown } from '@/hooks/useCountdown';
import { RequestApiError } from '../services/requestsService.ts';

interface RequestOtpDialogProps {
  open: boolean;
  actionLabel: string;
  amount: string;
  currency: string;
  maskedPhone: string;
  initialResendSeconds: number;
  onResend: () => Promise<number>;
  onVerify: (code: string) => Promise<void>;
  onClose: () => void;
}

/** نافذة تأكيد الطلب المالي برمز واتساب جديد (6 خانات — مشتركة لكل الطلبات المالية) */
export function RequestOtpDialog(props: RequestOtpDialogProps) {
  if (!props.open) return null;
  return <RequestOtpDialogContent {...props} />;
}

function RequestOtpDialogContent({
  actionLabel,
  amount,
  currency,
  maskedPhone,
  initialResendSeconds,
  onResend,
  onVerify,
  onClose,
}: Omit<RequestOtpDialogProps, 'open'>) {
  const { t } = useTranslation();
  const [code, setCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<{ kind: 'invalid' | 'rate-limited' | 'unknown'; attemptsLeft?: number } | null>(null);
  const resend = useCountdown(initialResendSeconds);

  async function handleComplete(entered: string) {
    if (verifying) return;
    setError(null);
    setVerifying(true);
    try {
      await onVerify(entered);
    } catch (err) {
      setVerifying(false);
      if (err instanceof RequestApiError && err.code === 'invalid-code') {
        setError({ kind: 'invalid', attemptsLeft: err.attemptsLeft });
      } else if (err instanceof RequestApiError && err.code === 'rate-limited') {
        setError({ kind: 'rate-limited' });
      } else {
        setError({ kind: 'unknown' });
      }
    }
  }

  async function handleResend() {
    if (resending || verifying) return;
    setResending(true);
    setError(null);
    setCode('');
    try {
      const nextSeconds = await onResend();
      resend.restart(nextSeconds);
    } catch {
      setError({ kind: 'unknown' });
    } finally {
      setResending(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-(--z-overlay) flex items-center justify-center bg-scrim p-3 backdrop-blur-sm sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !verifying) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="request-otp-title"
        className="relative box-border flex max-h-[calc(100dvh-1.5rem)] w-full max-w-md flex-col items-center gap-4 overflow-y-auto rounded-md border border-border bg-surface p-4 text-center text-text shadow-overlay sm:max-h-[calc(100dvh-2rem)] sm:p-6"
      >
        <button
          type="button"
          disabled={verifying}
          aria-label={t('common.close')}
          onClick={onClose}
          className="absolute end-3 top-3 inline-flex size-8 cursor-pointer items-center justify-center rounded-sm border-0 bg-transparent text-text-muted transition-colors hover:bg-surface-2 hover:text-text disabled:cursor-not-allowed disabled:opacity-50"
        >
          <X size={16} strokeWidth={1.5} aria-hidden="true" />
        </button>

        <span
          aria-hidden="true"
          className="inline-flex size-12 items-center justify-center rounded-md bg-primary-soft text-primary-text"
        >
          <ShieldCheck size={22} strokeWidth={1.5} />
        </span>

        <div className="flex flex-col gap-1">
          <h2 id="request-otp-title" className="m-0 text-lg/7 font-semibold text-heading">
            {t('shareholderRequests.otpDialog.title')}
          </h2>
          <p className="m-0 text-sm/5.5 text-text-muted">
            {actionLabel}{' '}
            <Amount value={amount} currency={currency} size="sm" tone="heading" className="font-semibold" />
          </p>
          <p className="m-0 text-xs/4.5 text-text-muted">
            {t('shareholderRequests.otpDialog.sentTo')}{' '}
            <bdi dir="ltr" className="font-medium text-text tabular-nums">{maskedPhone}</bdi>
          </p>
        </div>

        <div className="w-full pt-1">
          <OtpBoxes
            id="request-confirm-otp"
            label={t('shareholderRequests.otpDialog.groupLabel')}
            value={code}
            onChange={(next) => {
              setCode(next);
              if (error) setError(null);
            }}
            onComplete={(entered) => void handleComplete(entered)}
            invalid={error?.kind === 'invalid'}
            readOnly={verifying || error?.kind === 'rate-limited'}
            autoFocus
            describedBy={error ? 'request-otp-error' : undefined}
          />
        </div>

        {error && (
          <div id="request-otp-error" className="w-full text-start">
            <Alert
              tone="danger"
              title={
                error.kind === 'invalid'
                  ? t('shareholderRequests.otpDialog.invalidCode')
                  : error.kind === 'rate-limited'
                    ? t('shareholderRequests.otpDialog.rateLimited')
                    : t('shareholderRequests.otpDialog.unknownError')
              }
            >
              {error.kind === 'invalid' && error.attemptsLeft !== undefined
                ? t('shareholderRequests.otpDialog.attemptsLeft', { count: error.attemptsLeft })
                : null}
            </Alert>
          </div>
        )}

        {verifying && (
          <p role="status" className="m-0 text-xs/4.5 text-text-muted">
            {t('shareholderRequests.otpDialog.verifying')}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2 text-xs/4.5 text-text-muted">
          {resend.remaining > 0 ? (
            <span className="inline-flex items-center gap-1">
              <Clock size={14} strokeWidth={1.5} aria-hidden="true" />
              {t('shareholderAuth.otp.resendIn', { time: formatClock(resend.remaining) })}
            </span>
          ) : (
            <button
              type="button"
              disabled={resending || verifying}
              onClick={() => void handleResend()}
              className="cursor-pointer border-0 bg-transparent p-0 text-xs/4.5 font-medium text-primary-text hover:underline disabled:cursor-not-allowed disabled:opacity-55"
            >
              {t('shareholderAuth.otp.resend')}
            </button>
          )}
          <span aria-hidden="true">·</span>
          <span>{t('shareholderAuth.otp.validity', { count: SHAREHOLDER_OTP_VALID_MINUTES })}</span>
        </div>
      </div>
    </div>
  );
}
