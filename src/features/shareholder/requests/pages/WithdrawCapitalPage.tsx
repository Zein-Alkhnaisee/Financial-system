import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AsyncState } from '@/components';
import { Alert, Amount, Skeleton, cx } from '@/ui';
import { env } from '@/configs/env';
import { PATHS } from '@/configs/paths';
import { usePortfolio } from '@/features/shareholder/wallet';
import { getPreviewOpenCapitalRequest } from '@/features/shareholder/wallet/services/walletService';
import { useOnline } from '@/hooks/useOnline';
import { useAuthStore } from '@/store/authStore';
import { normalizeAmountInput } from '@/utils';
import { AmountInputCard } from '../components/AmountInputCard.tsx';
import { OpenCapitalRequestCard } from '../components/OpenCapitalRequestCard.tsx';
import { RequestOtpDialog } from '../components/RequestOtpDialog.tsx';
import { RequestSubmittedCard } from '../components/RequestSubmittedCard.tsx';
import { RequestSummaryCard } from '../components/RequestSummaryCard.tsx';
import {
  CAPITAL_NOTICE_DAYS,
  MIN_WITHDRAWAL_USD,
  requestFinancialOtp,
  submitCapitalWithdrawal,
} from '../services/requestsService.ts';
import type { SubmittedRequestReceipt } from '../types/requests.types.ts';
import { compareAmounts, maskPhoneDisplay, subtractAmounts } from '../utils/moneyMath.ts';

function createIdempotencyKey(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function WithdrawCapitalSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-5">
      <Skeleton height={32} width={180} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="flex flex-col gap-5 rounded-md border border-border bg-surface p-6 shadow-card">
          <Skeleton height={160} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton height={92} />
            <Skeleton height={92} />
            <Skeleton height={92} />
            <Skeleton height={92} />
          </div>
        </div>
        <Skeleton height={320} className="rounded-md" />
      </div>
    </div>
  );
}

/**
 * شاشة سحب رأس المال (/app/withdraw-capital):
 * - إذا كان لدى المساهم طلب سحب رأس مال قائم (أو ‎?preview=open في المحاكاة) تعرض شاشة «لديك طلب سحب رأس مال قائم».
 * - وإلا تعرض النموذج مع خطوات المهلة الـ 4 وتأكيد OTP جديد.
 */
export function WithdrawCapitalPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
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
        typeLabel={t('shareholderRequests.capitalWithdrawal.receiptType')}
        onTrackRequest={() => navigate(PATHS.shareholder.requests)}
        onBackToWallet={() => navigate(PATHS.shareholder.home)}
      />
    );
  }

  const previewOpen = env.useMocks && params.get('preview') === 'open';
  const existingOpenRequest =
    portfolio?.openCapitalRequest ?? (previewOpen ? getPreviewOpenCapitalRequest() : null);

  if (portfolio && existingOpenRequest) {
    return (
      <OpenCapitalRequestCard
        request={existingOpenRequest}
        onOpenRequest={() => navigate(`${PATHS.shareholder.requests}?open=${encodeURIComponent(existingOpenRequest.reference)}`)}
      />
    );
  }

  const availableCapital = portfolio?.capital ?? '0.00';
  const currency = portfolio?.currency ?? 'USD';
  const hasInput = amountInput.trim().length > 0;
  const normalized = hasInput ? normalizeAmountInput(amountInput) : null;

  let amountError: React.ReactNode = null;
  if (hasInput) {
    if (!normalized || normalized === '0.00') {
      amountError = t('shareholderRequests.amount.invalid');
    } else if (compareAmounts(normalized, MIN_WITHDRAWAL_USD) < 0) {
      amountError = (
        <>
          {t('shareholderRequests.amount.belowMinimum')}{' '}
          <Amount value={MIN_WITHDRAWAL_USD} currency={currency} size="sm" tone="negative" />
        </>
      );
    } else if (compareAmounts(normalized, availableCapital) > 0) {
      amountError = (
        <>
          {t('shareholderRequests.amount.exceedsAvailable')}{' '}
          <Amount value={availableCapital} currency={currency} size="sm" tone="negative" />
        </>
      );
    }
  }

  const isAmountValid = Boolean(normalized && !amountError);
  const summaryAmount = normalized ?? '0.00';
  const remainingCapital = normalized ? subtractAmounts(availableCapital, normalized) : availableCapital;

  const steps = [
    {
      num: 1,
      active: true,
      title: t('shareholderRequests.capitalWithdrawal.steps.sendTitle'),
      desc: t('shareholderRequests.capitalWithdrawal.steps.sendDesc'),
    },
    {
      num: 2,
      active: false,
      title: t('shareholderRequests.capitalWithdrawal.steps.approveTitle'),
      desc: t('shareholderRequests.capitalWithdrawal.steps.approveDesc'),
    },
    {
      num: 3,
      active: false,
      title: t('shareholderRequests.capitalWithdrawal.steps.graceTitle', { days: CAPITAL_NOTICE_DAYS }),
      desc: t('shareholderRequests.capitalWithdrawal.steps.graceDesc'),
    },
    {
      num: 4,
      active: false,
      title: t('shareholderRequests.capitalWithdrawal.steps.receiveTitle'),
      desc: t('shareholderRequests.capitalWithdrawal.steps.receiveDesc'),
    },
  ];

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
    const created = await submitCapitalWithdrawal({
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
      loadingFallback={<WithdrawCapitalSkeleton />}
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
              {t('shareholderRequests.capitalWithdrawal.title')}
            </h1>
          </div>

          {sendError && <Alert tone="danger">{sendError}</Alert>}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-start">
            <section className="flex flex-col gap-5 rounded-md border border-border bg-surface p-5 shadow-card sm:p-6">
              <AmountInputCard
                id="capital-withdrawal-amount"
                question={t('shareholderRequests.capitalWithdrawal.amountQuestion')}
                ariaLabel={t('shareholderRequests.capitalWithdrawal.amountAria')}
                value={amountInput}
                onChange={setAmountInput}
                available={availableCapital}
                currency={currency}
                error={amountError}
                disabled={sendingOtp}
              />

              <div className="flex flex-col gap-3">
                <h2 className="m-0 text-sm/5 font-semibold text-heading">
                  {t('shareholderRequests.capitalWithdrawal.howItWorks')}
                </h2>
                <ol className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
                  {steps.map((step) => (
                    <li
                      key={step.num}
                      className={cx(
                        'flex flex-col gap-1.5 rounded-md border p-3.5 text-start',
                        step.active
                          ? 'border-capital bg-capital-soft'
                          : 'border-border bg-surface-2',
                      )}
                    >
                      <span
                        className={cx(
                          'inline-flex size-6 items-center justify-center rounded-full text-xs/4.5 font-semibold tabular-nums',
                          step.active
                            ? 'bg-capital text-on-primary'
                            : 'border border-border-control bg-surface text-text-muted',
                        )}
                      >
                        <bdi dir="ltr">{step.num}</bdi>
                      </span>
                      <span className="text-sm/5 font-semibold text-heading">{step.title}</span>
                      <span className="text-xs/4.5 text-text-muted">{step.desc}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </section>

            <RequestSummaryCard
              amount={summaryAmount}
              currency={currency}
              rows={[
                {
                  label: t('shareholderRequests.capitalWithdrawal.summaryReceiveWhen'),
                  value: t('shareholderRequests.capitalWithdrawal.summaryReceiveValue', {
                    days: CAPITAL_NOTICE_DAYS,
                  }),
                },
                {
                  label: t('shareholderRequests.capitalWithdrawal.summaryRemainingCapital'),
                  value: <Amount value={remainingCapital} currency={currency} tone="on-sidebar" size="sm" />,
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
            actionLabel={t('shareholderRequests.capitalWithdrawal.otpActionLabel')}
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
