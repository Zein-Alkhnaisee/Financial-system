import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { shareholderDetailsPath } from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import { useCan } from '@/hooks/useCan';
import { useAuthStore } from '@/store/authStore';
import type { Currency } from '@/types/money';
import { Alert, Amount, Button, ConfirmDialog, Select, Textarea, TextField } from '@/ui';
import { currencyLabel, normalizeAmountInput } from '@/utils';
import { compareAmounts, subtractAmounts } from '@/utils/moneyMath';
import { ShareholderActionGuard, ShareholderPageState } from '../components/ShareholderPageState.tsx';
import { useShareholderDetails, useShareholderSubPage } from '../hooks/useShareholderPage.tsx';
import { recordAdjustment, type MockAdjustment } from '../services/shareholdersApi.ts';
import type { ShareholderDetailsData } from '../types/shareholderDetails.types.ts';

type Bucket = MockAdjustment['bucket'];

/** تسوية مالية يدوية (Figma 02.08) — للسوبر أدمن فقط */
export function AdjustmentPage() {
  const { t } = useTranslation();
  const can = useCan();
  const { shareholderId, query, refresh } = useShareholderDetails();
  const details = query.data ?? null;

  const badge = useMemo(
    () => (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-soft px-3 py-1 text-xs/5 font-medium text-warning">
        <ShieldCheck size={14} aria-hidden="true" />
        {t('shareholders.adjust.superOnly')}
      </span>
    ),
    [t],
  );
  useShareholderSubPage(
    t('shareholders.adjust.title'),
    shareholderId,
    details?.shareholder.name,
    badge,
  );

  if (!can(PERM.securityView)) {
    return (
      <ShareholderActionGuard
        title={t('shareholders.profile.guardTitle')}
        body={t('shareholders.profile.guardBody')}
      />
    );
  }

  return (
    <ShareholderPageState
      isLoading={query.isLoading}
      isError={query.isError}
      isMissing={!details}
      onRetry={() => void query.refetch()}
    >
      {details &&
        (details.wallets.length === 0 ? (
          <ShareholderActionGuard
            title={t('shareholders.profile.guardTitle')}
            body={t('shareholders.adjust.noWallet')}
          />
        ) : (
          <AdjustmentForm key={details.shareholder.id} details={details} refresh={refresh} />
        ))}
    </ShareholderPageState>
  );
}

function AdjustmentForm({
  details,
  refresh,
}: {
  details: ShareholderDetailsData;
  refresh: () => Promise<unknown>;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const currentUser = useAuthStore((s) => s.user);
  const shareholder = details.shareholder;

  const [currency, setCurrency] = useState<Currency>(details.wallets[0].currency);
  const [bucket, setBucket] = useState<Bucket>('profit');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [amountError, setAmountError] = useState<string | undefined>();
  const [reasonError, setReasonError] = useState<string | undefined>();
  const [pending, setPending] = useState<MockAdjustment | null>(null);

  const raw = amount.trim();
  const direction = raw.startsWith('-') ? ('debit' as const) : ('credit' as const);
  const magnitude = normalizeAmountInput(raw.replace(/^[-+]/, ''));
  const validAmount = magnitude && magnitude !== '0.00' ? magnitude : null;
  const code = currencyLabel(currency);
  const signed = validAmount ? `${direction === 'debit' ? '-' : ''}${validAmount}` : null;

  const mutation = useMutation({
    mutationFn: (adjustment: MockAdjustment) => recordAdjustment(shareholder.id, adjustment),
    onSuccess: async () => {
      await refresh();
      navigate(shareholderDetailsPath(shareholder.id));
    },
    onError: () => setPending(null),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const wallet = details.wallets.find((w) => w.currency === currency);
    // لا يجوز أن يُنقص القيد من مبلغ محجوز لطلب مفتوح
    const free = !wallet
      ? '0.00'
      : bucket === 'capital'
        ? subtractAmounts(wallet.capital, wallet.reservedCapital)
        : wallet.withdrawable;
    const amountMessage = !validAmount
      ? t('shareholders.adjust.amountError')
      : direction === 'debit' && compareAmounts(validAmount, free) === 1
        ? t('shareholders.adjust.tooMuch')
        : undefined;
    setAmountError(amountMessage);
    setReasonError(reason.trim() ? undefined : t('shareholders.adjust.reasonError'));
    if (amountMessage || !validAmount || !reason.trim()) return;
    setPending({
      currency,
      bucket,
      direction,
      amount: validAmount,
      reason: reason.trim(),
      date: new Date().toISOString().slice(0, 10),
      createdBy: currentUser?.name ?? 'سامر خليل',
    });
  }

  return (
    <div className="mx-auto flex w-full max-w-160 flex-col gap-4">
      <Alert tone="info">{t('shareholders.adjust.notice')}</Alert>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-col gap-4 rounded-md border border-border bg-surface p-4 shadow-card sm:p-6"
      >
        <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
          <Select
            id="adjust-currency"
            label={t('shareholders.addWizard.step2.currencyLabel')}
            value={currency}
            onChange={(e: ChangeEvent<HTMLSelectElement>) =>
              setCurrency(e.target.value as Currency)
            }
            options={details.wallets.map((w) => ({
              value: w.currency,
              label: t(`shareholders.addWizard.step2.currencies.${w.currency}`),
            }))}
          />
          <Select
            id="adjust-bucket"
            label={t('shareholders.adjust.bucket')}
            value={bucket}
            onChange={(e: ChangeEvent<HTMLSelectElement>) => setBucket(e.target.value as Bucket)}
            options={(['profit', 'capital'] as const).map((b) => ({
              value: b,
              label: t(`shareholders.adjust.buckets.${b}`),
            }))}
          />
        </div>
        <TextField
          id="adjust-amount"
          label={t('shareholders.adjust.amount')}
          dir="ltr"
          inputMode="text"
          required
          value={amount}
          error={amountError}
          onChange={(e: ChangeEvent<HTMLInputElement>) => {
            setAmount(e.target.value);
            setAmountError(undefined);
          }}
        />
        <Textarea
          id="adjust-reason"
          label={t('shareholders.adjust.reason')}
          required
          rows={3}
          maxLength={300}
          value={reason}
          error={reasonError}
          onChange={(e: ChangeEvent<HTMLTextAreaElement>) => {
            setReason(e.target.value);
            setReasonError(undefined);
          }}
        />

        <div className="flex flex-col gap-3 rounded-sm bg-warning-soft px-4 py-3">
          <h2 className="m-0 text-sm/5.5 font-semibold text-warning">
            {t('shareholders.adjust.previewTitle')}
          </h2>
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm/5.5 text-heading">
            <span>
              {t('shareholders.adjust.change', {
                bucket: t(`shareholders.adjust.buckets.${bucket}`),
                code: currency,
              })}
            </span>
            {signed ? (
              <Amount
                value={signed}
                currency={code}
                showSign
                tone={direction === 'debit' ? 'negative' : 'profit'}
                className="font-semibold"
              />
            ) : (
              <span className="text-text-muted">—</span>
            )}
          </div>
          {mutation.isError && <Alert tone="danger">{t('shareholders.profile.saveError')}</Alert>}
          <div>
            <Button type="submit" variant="primary">
              {t('shareholders.adjust.submit')}
            </Button>
          </div>
        </div>
      </form>

      <ConfirmDialog
        open={pending != null}
        id="confirm-adjustment"
        title={t('shareholders.adjust.confirmTitle')}
        confirmLabel={t('shareholders.adjust.submit')}
        cancelLabel={t('common.cancel')}
        amount={signed ?? undefined}
        currency={code}
        amountLabel={t(`shareholders.adjust.buckets.${bucket}`)}
        loading={mutation.isPending}
        onCancel={() => setPending(null)}
        onConfirm={() => pending && mutation.mutate(pending)}
      >
        {t('shareholders.adjust.confirmBody', { name: shareholder.name })}
      </ConfirmDialog>
    </div>
  );
}
