import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { shareholderDetailsPath } from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import { getAdminRequests } from '@/features/admin/requests';
import { useCan } from '@/hooks/useCan';
import { useAuthStore } from '@/store/authStore';
import type { Currency } from '@/types/money';
import { Alert, Amount, Button, ConfirmDialog, DatePicker, Select, TextField } from '@/ui';
import { currencyLabel, normalizeAmountInput } from '@/utils';
import { ShareholderActionGuard, ShareholderPageState } from '../components/ShareholderPageState.tsx';
import { useShareholderDetails, useShareholderSubPage } from '../hooks/useShareholderPage.tsx';
import { depositCapital, type MockCapitalDeposit } from '../services/shareholdersApi.ts';
import type { ShareholderRecord } from '../types/shareholders.types.ts';

const CURRENCIES: Currency[] = ['USD', 'EUR', 'GOLD'];

/** إضافة إيداع رأس مال (Figma 02.05): نموذج ثم تأكيد مالي */
export function DepositCapitalPage() {
  const { t } = useTranslation();
  const can = useCan();
  const { shareholderId, query, refresh } = useShareholderDetails();
  const shareholder = query.data?.shareholder ?? null;

  useShareholderSubPage(t('shareholders.profile.depositTitle'), shareholderId, shareholder?.name);

  const allowed = can(PERM.capitalDeposit) || can(PERM.securityView);
  if (!allowed || shareholder?.status === 'suspended') {
    return (
      <ShareholderActionGuard
        title={t('shareholders.profile.guardTitle')}
        body={t(
          allowed ? 'shareholders.details.suspendedBannerBody' : 'shareholders.profile.guardBody',
        )}
      />
    );
  }

  return (
    <ShareholderPageState
      isLoading={query.isLoading}
      isError={query.isError}
      isMissing={!shareholder}
      onRetry={() => void query.refetch()}
    >
      {shareholder && (
        <DepositForm key={shareholder.id} shareholder={shareholder} refresh={refresh} />
      )}
    </ShareholderPageState>
  );
}

function DepositForm({
  shareholder,
  refresh,
}: {
  shareholder: ShareholderRecord;
  refresh: () => Promise<unknown>;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const currentUser = useAuthStore((s) => s.user);
  const today = new Date().toISOString().slice(0, 10);

  const [currency, setCurrency] = useState<Currency>(shareholder.wallets[0]?.currency ?? 'USD');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(today);
  const [note, setNote] = useState('');
  const [amountError, setAmountError] = useState<string | undefined>();
  const [dateError, setDateError] = useState<string | undefined>();
  const [pending, setPending] = useState<MockCapitalDeposit | null>(null);

  // تنبيه منع تسجيل الإيداع مرتين عند وجود طلب زيادة رأس مال مفتوح
  const requests = useQuery({
    queryKey: ['admin', 'requests', 'deposit-warning'],
    queryFn: () => getAdminRequests(),
  });
  const openIncrease = requests.data?.find(
    (r) =>
      r.type === 'capital_increase' &&
      r.shareholderName === shareholder.name &&
      (r.status === 'pending' || r.status === 'approved'),
  );

  const mutation = useMutation({
    mutationFn: (deposit: MockCapitalDeposit) => depositCapital(shareholder.id, deposit),
    onSuccess: async () => {
      await refresh();
      navigate(shareholderDetailsPath(shareholder.id));
    },
    onError: () => setPending(null),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const normalized = amount.trim().startsWith('-') ? null : normalizeAmountInput(amount);
    const validAmount = normalized && normalized !== '0.00' ? normalized : null;
    const dateOk = !!date && date <= today;
    setAmountError(validAmount ? undefined : t('shareholders.depositDialog.amountError'));
    setDateError(dateOk ? undefined : t('shareholders.depositDialog.dateError'));
    if (!validAmount || !dateOk) return;
    setPending({
      currency,
      amount: validAmount,
      date,
      note: note.trim() || t('shareholders.depositDialog.defaultNote'),
      createdBy: currentUser?.name ?? 'سامر خليل',
    });
  }

  return (
    <div className="mx-auto flex w-full max-w-200 flex-col gap-4">
      {openIncrease && (
        <Alert tone="warning" title={t('shareholders.profile.openIncreaseTitle')}>
          {t('shareholders.profile.openIncreaseBody', { name: shareholder.name })}{' '}
          <bdi dir="ltr">{openIncrease.reference}</bdi>{' '}
          <Amount value={openIncrease.amount} currency={currencyLabel(openIncrease.currency)} />
        </Alert>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-col gap-4 rounded-md border border-border bg-surface p-4 shadow-card sm:p-6"
      >
        <h2 className="m-0 text-base/6 font-semibold text-heading">
          {t('shareholders.profile.depositDetails')}
        </h2>
        <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
          <Select
            id="deposit-page-currency"
            label={t('shareholders.addWizard.step2.currencyLabel')}
            value={currency}
            onChange={(e: ChangeEvent<HTMLSelectElement>) =>
              setCurrency(e.target.value as Currency)
            }
            options={CURRENCIES.map((c) => ({
              value: c,
              label: t(`shareholders.addWizard.step2.currencies.${c}`),
            }))}
          />
          <TextField
            id="deposit-page-amount"
            label={t('shareholders.profile.amount')}
            dir="ltr"
            inputMode="decimal"
            required
            value={amount}
            error={amountError}
            onChange={(e: ChangeEvent<HTMLInputElement>) => {
              setAmount(e.target.value);
              setAmountError(undefined);
            }}
          />
          <DatePicker
            id="deposit-page-date"
            label={t('shareholders.profile.receivedDate')}
            required
            value={date}
            max={today}
            error={dateError}
            onChange={(e: ChangeEvent<HTMLInputElement>) => {
              setDate(e.target.value);
              setDateError(undefined);
            }}
          />
          <TextField
            id="deposit-page-note"
            label={t('shareholders.profile.optionalNotes')}
            maxLength={200}
            value={note}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setNote(e.target.value)}
          />
        </div>

        {mutation.isError && <Alert tone="danger">{t('shareholders.profile.saveError')}</Alert>}

        <div className="border-t border-border pt-4">
          <Button type="submit" variant="primary">
            {t('shareholders.profile.review')}
          </Button>
        </div>
      </form>

      <ConfirmDialog
        open={pending != null}
        id="confirm-capital-deposit"
        title={t('shareholders.depositDialog.confirmTitle')}
        confirmLabel={t('shareholders.depositDialog.confirmSubmit')}
        cancelLabel={t('common.cancel')}
        amount={pending?.amount}
        currency={pending ? currencyLabel(pending.currency) : undefined}
        amountTone="capital"
        amountLabel={t('shareholders.depositDialog.confirmAmountLabel')}
        loading={mutation.isPending}
        onCancel={() => setPending(null)}
        onConfirm={() => pending && mutation.mutate(pending)}
      >
        {pending &&
          t('shareholders.depositDialog.confirmBody', {
            name: shareholder.name,
            date: pending.date,
          })}
      </ConfirmDialog>
    </div>
  );
}
