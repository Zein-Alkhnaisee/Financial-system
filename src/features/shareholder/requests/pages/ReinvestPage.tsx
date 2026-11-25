import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ChevronRight, Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { AsyncState } from '@/components';
import { Alert, Amount, Skeleton } from '@/ui';
import { PATHS } from '@/configs/paths';
import { usePortfolio } from '@/features/shareholder/wallet';
import { useOnline } from '@/hooks/useOnline';
import { useAuthStore } from '@/store/authStore';
import { normalizeAmountInput } from '@/utils';
import { AmountInputCard } from '../components/AmountInputCard.tsx';
import { RequestOtpDialog } from '../components/RequestOtpDialog.tsx';
import { RequestSubmittedCard } from '../components/RequestSubmittedCard.tsx';
import { RequestSummaryCard } from '../components/RequestSummaryCard.tsx';
import { requestFinancialOtp, submitReinvest } from '../services/requestsService.ts';
import type { SubmittedRequestReceipt } from '../types/requests.types.ts';
import { addAmounts, compareAmounts, maskPhoneDisplay, subtractAmounts } from '../utils/moneyMath.ts';

function createIdempotencyKey(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function ReinvestSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-5">
      <Skeleton height={32} width={220} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="flex flex-col gap-5 rounded-md border border-border bg-surface p-6 shadow-card">
          <Skeleton height={160} />
          <Skeleton height={72} />
          <Skeleton height={64} />
        </div>
        <Skeleton height={320} className="rounded-md" />
      </div>
    </div>
  );
}

/** شاشة إضافة الربح لرأس المال (/app/reinvest) مع معاينة رأس المال قبل/بعد وتأكيد OTP جديد */
export function ReinvestPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isOnline = useOnline();
  const user = useAuthStore((s) => s.user);
  const portfolioQuery = usePortfolio();

  const [amountInput, setAmountInput] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [otpModal, setOtpModal] = useState<{ resendAfterSeconds: number; idempotencyKey: string } | null>(null);
  const [receipt, setReceipt] = useState<SubmittedRequestReceipt | null>(null);

  const portfolio = portfolioQuery.data;

  if (receipt) {
    return (
      <RequestSubmittedCard
        receipt={receipt}
        typeLabel={t('shareholderRequests.reinvest.receiptType')}
        onTrackRequest={() => navigate(PATHS.shareholder.requests)}
        onBackToWallet={() => navigate(PATHS.shareholder.home)}
      />
    );
  }

  const available = portfolio?.availableToWithdraw ?? '0.00';
  const capital = portfolio?.capital ?? '0.00';
  const currency = portfolio?.currency ?? 'USD';
  const hasInput = amountInput.trim().length > 0;
  const normalized = hasInput ? normalizeAmountInput(amountInput) : null;

  let amountError: React.ReactNode = null;
  if (hasInput) {
    if (!normalized || normalized === '0.00') {
      amountError = t('shareholderRequests.amount.invalid');
    } else if (compareAmounts(normalized, available) > 0) {
      amountError = (
        <>
          {t('shareholderRequests.amount.exceedsAvailable')}{' '}
          <Amount value={available} currency={currency} size="sm" tone="negative" />
        </>
      );
    }
  }

  const isAmountValid = Boolean(normalized && !amountError);
  const summaryAmount = normalized ?? '0.00';
  const capitalAfter = normalized ? addAmounts(capital, normalized) : capital;
  const profitAfter = normalized ? subtractAmounts(available, normalized) : available;

  async function handleContinue() {
    if (!isAmountValid || !normalized || sendingOtp || !isOnline) return;
    setSendError(null);
    setSendingOtp(true);
    try {
      const result = await requestFinancialOtp();
      setOtpModal({
        resendAfterSeconds: result.resendAfterSeconds,
        idempotencyKey: createIdempotencyKey(),
      });
    } catch {
      setSendError(t('shareholderRequests.otpDialog.unknownError'));
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleVerifyOtp(otpCode: string) {
    if (!normalized || !otpModal) return;
    const created = await submitReinvest({
      amount: normalized,
      currency,
      otpCode,
      idempotencyKey: otpModal.idempotencyKey,
    });
    setOtpModal(null);
    setReceipt(created);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['shareholder', 'portfolio'] }),
      queryClient.invalidateQueries({ queryKey: ['shareholder', 'notifications'] }),
    ]);
  }

  const maskedPhone = maskPhoneDisplay(typeof user?.phone === 'string' ? user.phone : undefined);

  return (
    <AsyncState
      isLoading={portfolioQuery.isLoading}
      isError={portfolioQuery.isError}
      onRetry={() => void portfolioQuery.refetch()}
      loadingFallback={<ReinvestSkeleton />}
    >
      {portfolio && (
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <Link
              to={PATHS.shareholder.home}
              className="inline-flex w-fit items-center gap-1 text-xs/4.5 font-medium text-text-muted no-underline transition-colors hover:text-text"
            >
              <ChevronRight size={14} strokeWidth={1.5} className="ltr:rotate-180" aria-hidden="true" />
              <span>{t('shareholderRequests.backToWallet')}</span>
            </Link>
            <h1 className="m-0 text-2xl/8 font-semibold text-heading">
              {t('shareholderRequests.reinvest.title')}
            </h1>
          </div>

          {sendError && <Alert tone="danger">{sendError}</Alert>}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-start">
            <section className="flex flex-col gap-5 rounded-md border border-border bg-surface p-4 shadow-card sm:p-6">
              <AmountInputCard
                id="reinvest-amount"
                question={t('shareholderRequests.reinvest.amountQuestion')}
                ariaLabel={t('shareholderRequests.reinvest.amountAria')}
                value={amountInput}
                onChange={setAmountInput}
                available={available}
                currency={currency}
                error={amountError}
                disabled={sendingOtp}
              />

              <div className="flex flex-col items-center gap-3 rounded-md border border-border bg-surface-2 px-5 py-4 text-center sm:flex-row sm:justify-between sm:text-start">
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs/4.5 text-text-muted">{t('shareholderRequests.reinvest.capitalNow')}</span>
                  <Amount value={capital} tone="heading" size="lg" />
                </div>

                <span
                  aria-hidden="true"
                  className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-capital-soft text-capital"
                >
                  <ArrowLeft size={16} strokeWidth={1.5} className="max-sm:-rotate-90 sm:ltr:rotate-180" />
                </span>

                <div className="flex flex-col gap-0.5 sm:text-end">
                  <span className="text-xs/4.5 text-text-muted">{t('shareholderRequests.reinvest.afterApproval')}</span>
                  <Amount value={capitalAfter} tone="capital" size="lg" />
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-md border border-border bg-primary-soft/50 px-4 py-3 text-xs/5 text-text-muted">
                <Info size={16} strokeWidth={1.5} className="mt-0.5 shrink-0 text-primary-text" aria-hidden="true" />
                <p className="m-0">{t('shareholderRequests.reinvest.infoNotice')}</p>
              </div>
            </section>

            <RequestSummaryCard
              amount={summaryAmount}
              currency={currency}
              rows={[
                {
                  label: t('shareholderRequests.reinvest.summaryCapitalAfter'),
                  value: <Amount value={capitalAfter} currency={currency} tone="on-sidebar" size="sm" />,
                },
                {
                  label: t('shareholderRequests.reinvest.summaryProfitAfter'),
                  value: <Amount value={profitAfter} currency={currency} tone="on-sidebar" size="sm" />,
                },
                {
                  label: t('shareholderRequests.summary.afterSubmit'),
                  value: t('shareholderRequests.summary.pendingApproval'),
                },
              ]}
              disabled={!isAmountValid}
              loading={sendingOtp}
              offline={!isOnline}
              onContinue={() => void handleContinue()}
            />
          </div>

          <RequestOtpDialog
            open={otpModal != null}
            actionLabel={t('shareholderRequests.reinvest.otpActionLabel')}
            amount={summaryAmount}
            currency={currency}
            maskedPhone={maskedPhone}
            initialResendSeconds={otpModal?.resendAfterSeconds ?? 60}
            onResend={async () => (await requestFinancialOtp()).resendAfterSeconds}
            onVerify={handleVerifyOtp}
            onClose={() => setOtpModal(null)}
          />
        </div>
      )}
    </AsyncState>
  );
}
