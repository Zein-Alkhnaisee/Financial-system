import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeftRight, Banknote, Building2, Check, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { AsyncState } from '@/components';
import { Alert, Amount, Skeleton, Textarea, cx } from '@/ui';
import { PATHS } from '@/configs/paths';
import { usePortfolio } from '@/features/shareholder/wallet';
import { useOnline } from '@/hooks/useOnline';
import { useAuthStore } from '@/store/authStore';
import { normalizeAmountInput } from '@/utils';
import { AmountInputCard } from '../components/AmountInputCard.tsx';
import { RequestOtpDialog } from '../components/RequestOtpDialog.tsx';
import { RequestSubmittedCard } from '../components/RequestSubmittedCard.tsx';
import { RequestSummaryCard } from '../components/RequestSummaryCard.tsx';
import {
  MIN_WITHDRAWAL_USD,
  requestFinancialOtp,
  submitProfitWithdrawal,
} from '../services/requestsService.ts';
import type { PayoutMethod, SubmittedRequestReceipt } from '../types/requests.types.ts';
import { compareAmounts, maskPhoneDisplay, subtractAmounts } from '../utils/moneyMath.ts';

const PAYOUT_METHODS: readonly { key: PayoutMethod; Icon: typeof Banknote }[] = [
  { key: 'cash_office', Icon: Banknote },
  { key: 'bank_transfer', Icon: Building2 },
  { key: 'company_transfer', Icon: ArrowLeftRight },
];

function createIdempotencyKey(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function WithdrawProfitSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-5">
      <Skeleton height={32} width={180} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="flex flex-col gap-5 rounded-md border border-border bg-surface p-6 shadow-card">
          <Skeleton height={160} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Skeleton height={84} />
            <Skeleton height={84} />
            <Skeleton height={84} />
          </div>
          <Skeleton height={88} />
        </div>
        <Skeleton height={340} className="rounded-md" />
      </div>
    </div>
  );
}

/** شاشة سحب الربح للمساهم (/app/withdraw-profit) مع التحقق من الحد الأدنى وتأكيد OTP جديد */
export function WithdrawProfitPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isOnline = useOnline();
  const user = useAuthStore((s) => s.user);
  const portfolioQuery = usePortfolio();

  const [amountInput, setAmountInput] = useState('');
  const [payoutMethod, setPayoutMethod] = useState<PayoutMethod>('cash_office');
  const [note, setNote] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [otpModal, setOtpModal] = useState<{ resendAfterSeconds: number; idempotencyKey: string } | null>(null);
  const [receipt, setReceipt] = useState<SubmittedRequestReceipt | null>(null);

  const portfolio = portfolioQuery.data;

  if (receipt) {
    return (
      <RequestSubmittedCard
        receipt={receipt}
        typeLabel={t('shareholderRequests.profitWithdrawal.receiptType')}
        deliveryLabel={
          receipt.payoutMethod
            ? t(`shareholderRequests.profitWithdrawal.methods.${receipt.payoutMethod}.title`)
            : undefined
        }
        onTrackRequest={() => navigate(PATHS.shareholder.requests)}
        onBackToWallet={() => navigate(PATHS.shareholder.home)}
      />
    );
  }

  const available = portfolio?.availableToWithdraw ?? '0.00';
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
  const remainingAvailable = normalized ? subtractAmounts(available, normalized) : available;
  const selectedMethodLabel = t(`shareholderRequests.profitWithdrawal.methods.${payoutMethod}.title`);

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
    const created = await submitProfitWithdrawal({
      amount: normalized,
      currency,
      payoutMethod,
      note: note.trim() || undefined,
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
      loadingFallback={<WithdrawProfitSkeleton />}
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
              {t('shareholderRequests.profitWithdrawal.title')}
            </h1>
          </div>

          {sendError && <Alert tone="danger">{sendError}</Alert>}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-start">
            <section className="flex flex-col gap-6 rounded-md border border-border bg-surface p-4 shadow-card sm:p-6">
              <AmountInputCard
                id="profit-withdrawal-amount"
                question={t('shareholderRequests.profitWithdrawal.amountQuestion')}
                ariaLabel={t('shareholderRequests.profitWithdrawal.amountAria')}
                value={amountInput}
                onChange={setAmountInput}
                available={available}
                currency={currency}
                error={amountError}
                disabled={sendingOtp}
              />

              <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
                <legend className="text-sm/5 font-medium text-text">
                  {t('shareholderRequests.profitWithdrawal.methodLabel')}
                </legend>
                <div
                  role="radiogroup"
                  aria-label={t('shareholderRequests.profitWithdrawal.methodLabel')}
                  className="grid grid-cols-1 gap-3 sm:grid-cols-3"
                >
                  {PAYOUT_METHODS.map(({ key, Icon }) => {
                    const selected = payoutMethod === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={sendingOtp}
                        onClick={() => setPayoutMethod(key)}
                        className={cx(
                          'flex cursor-pointer flex-col items-start gap-2 rounded-md border p-4 text-start transition-colors disabled:cursor-not-allowed disabled:opacity-55',
                          selected
                            ? 'border-primary bg-primary-soft/60 text-heading'
                            : 'border-border bg-surface text-text hover:bg-surface-2',
                        )}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span
                            aria-hidden="true"
                            className={cx(
                              'inline-flex size-5 items-center justify-center rounded-full border transition-colors',
                              selected
                                ? 'border-primary bg-primary text-on-primary'
                                : 'border-border-control bg-surface',
                            )}
                          >
                            {selected && <Check size={12} strokeWidth={2.5} />}
                          </span>
                          <Icon size={18} strokeWidth={1.5} className="text-text-muted" aria-hidden="true" />
                        </div>
                        <span className="text-sm/5 font-semibold text-heading">
                          {t(`shareholderRequests.profitWithdrawal.methods.${key}.title`)}
                        </span>
                        <span className="text-xs/4.5 text-text-muted">
                          {t(`shareholderRequests.profitWithdrawal.methods.${key}.description`)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <Textarea
                id="profit-withdrawal-note"
                label={t('shareholderRequests.profitWithdrawal.noteLabel')}
                placeholder={t('shareholderRequests.profitWithdrawal.notePlaceholder')}
                rows={3}
                maxLength={300}
                disabled={sendingOtp}
                value={note}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setNote(e.target.value)}
              />
            </section>

            <RequestSummaryCard
              amount={summaryAmount}
              currency={currency}
              rows={[
                {
                  label: t('shareholderRequests.profitWithdrawal.summaryDelivery'),
                  value: selectedMethodLabel,
                },
                {
                  label: t('shareholderRequests.profitWithdrawal.summaryRemaining'),
                  value: <Amount value={remainingAvailable} currency={currency} tone="on-sidebar" size="sm" />,
                },
                {
                  label: t('shareholderRequests.summary.afterSubmit'),
                  value: t('shareholderRequests.summary.pendingApproval'),
                },
              ]}
              footerNote={t('shareholderRequests.profitWithdrawal.footerLock')}
              disabled={!isAmountValid}
              loading={sendingOtp}
              offline={!isOnline}
              onContinue={() => void handleContinue()}
            />
          </div>

          <RequestOtpDialog
            open={otpModal != null}
            actionLabel={t('shareholderRequests.profitWithdrawal.otpActionLabel')}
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
