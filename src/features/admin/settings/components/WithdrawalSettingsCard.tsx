import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, ConfirmDialog, TextField } from '@/ui';
import { env } from '@/configs/env';
import { currencyLabel } from '@/utils';
import { parseGraceDaysInput, parsePositiveAmountInput } from '../schemas/settingsSchemas.ts';
import {
  INCREASE_CURRENCIES,
  type IncreaseCurrency,
  type WithdrawalSettings,
} from '../types/settings.types.ts';

interface WithdrawalSettingsCardProps {
  withdrawal: WithdrawalSettings;
  isSaving: boolean;
  onSave: (next: WithdrawalSettings) => Promise<void>;
}

const CARD = 'flex flex-col gap-5 rounded-md border border-border bg-surface p-4 shadow-card sm:p-6';
const TILE = 'flex flex-col gap-1 rounded-sm bg-surface-2 px-4 py-3';
const MAX_PAYMENT_DAYS = 90;

type Minimums = Record<IncreaseCurrency, string>;
type Errors = Partial<Record<'graceDays' | 'paymentDays' | 'minAmount' | IncreaseCurrency, string>>;

export function WithdrawalSettingsCard(props: WithdrawalSettingsCardProps) {
  return <PoliciesForm key={JSON.stringify(props.withdrawal)} {...props} />;
}

function PoliciesForm({ withdrawal, isSaving, onSave }: WithdrawalSettingsCardProps) {
  const { t } = useTranslation();
  const [graceDays, setGraceDays] = useState(String(withdrawal.capitalGraceDays));
  const [paymentDays, setPaymentDays] = useState(String(withdrawal.capitalIncreasePaymentDays));
  const [minAmount, setMinAmount] = useState(withdrawal.minimumWithdrawalUsd);
  const [minimums, setMinimums] = useState<Minimums>(() => ({
    USD: withdrawal.capitalIncreaseMinimums.USD ?? '',
    EUR: withdrawal.capitalIncreaseMinimums.EUR ?? '',
    GOLD: withdrawal.capitalIncreaseMinimums.GOLD ?? '',
  }));
  const [errors, setErrors] = useState<Errors>({});
  const [pendingConfirm, setPendingConfirm] = useState<WithdrawalSettings | null>(null);

  const isDirty =
    graceDays !== String(withdrawal.capitalGraceDays) ||
    paymentDays !== String(withdrawal.capitalIncreasePaymentDays) ||
    minAmount !== withdrawal.minimumWithdrawalUsd ||
    INCREASE_CURRENCIES.some(
      (c) => minimums[c] !== (withdrawal.capitalIncreaseMinimums[c] ?? ''),
    );

  /** يعيد القيم المتحقق منها، أو يعرض الأخطاء ويعيد null */
  function validate(rawGrace: string): WithdrawalSettings | null {
    const next: Errors = {};
    const grace = parseGraceDaysInput(rawGrace);
    const payment = parseGraceDaysInput(paymentDays, MAX_PAYMENT_DAYS);
    const min = parsePositiveAmountInput(minAmount);
    if (grace == null) next.graceDays = t('settings.company.withdrawal.validation.graceDays');
    if (payment == null) next.paymentDays = t('settings.company.withdrawal.validation.paymentDays');
    if (min == null) next.minAmount = t('settings.company.withdrawal.validation.minAmount');

    const parsedMinimums: WithdrawalSettings['capitalIncreaseMinimums'] = {};
    for (const code of INCREASE_CURRENCIES) {
      if (!minimums[code].trim()) continue;
      const value = parsePositiveAmountInput(minimums[code]);
      if (value) parsedMinimums[code] = value;
      else next[code] = t('settings.company.withdrawal.validation.minAmount');
    }

    setErrors(next);
    if (Object.keys(next).length > 0 || grace == null || payment == null || min == null) return null;
    return {
      capitalGraceDays: grace,
      capitalIncreasePaymentDays: payment,
      minimumWithdrawalUsd: min,
      capitalIncreaseMinimums: parsedMinimums,
    };
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = validate(graceDays);
    if (parsed) setPendingConfirm(parsed);
  }

  async function handleConfirm() {
    if (!pendingConfirm) return;
    await onSave(pendingConfirm);
    setPendingConfirm(null);
  }

  const graceChanged =
    pendingConfirm != null && pendingConfirm.capitalGraceDays !== withdrawal.capitalGraceDays;

  const field = (
    id: string,
    label: string,
    value: string,
    onChange: (next: string) => void,
    error: string | undefined,
    extra?: { hint?: string; placeholder?: string; inputMode?: 'numeric' | 'decimal' },
  ) => (
    <TextField
      id={id}
      label={label}
      value={value}
      onChange={(e: ChangeEvent<HTMLInputElement>) => {
        onChange(e.target.value);
        setErrors({});
      }}
      dir="ltr"
      inputMode={extra?.inputMode ?? 'decimal'}
      hint={extra?.hint}
      placeholder={extra?.placeholder}
      error={error}
    />
  );

  return (
    <section className={CARD} aria-labelledby="settings-withdrawal-title">
      <div className="flex flex-col gap-0.5">
        <h2 id="settings-withdrawal-title" className="m-0 text-lg/7 font-semibold text-heading">
          {t('settings.company.withdrawal.title')}
        </h2>
        <p className="m-0 text-xs/5 text-text-muted">{t('settings.company.withdrawal.subtitle')}</p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
          {field(
            'settings-grace-days',
            t('settings.company.withdrawal.graceDaysLabel'),
            graceDays,
            setGraceDays,
            errors.graceDays,
            { hint: t('settings.company.withdrawal.graceDaysHint'), inputMode: 'numeric' },
          )}
          {field(
            'settings-payment-days',
            t('settings.company.withdrawal.paymentDaysLabel'),
            paymentDays,
            setPaymentDays,
            errors.paymentDays,
            { hint: t('settings.company.withdrawal.paymentDaysHint'), inputMode: 'numeric' },
          )}
          {field(
            'settings-min-withdrawal',
            t('settings.company.withdrawal.minAmountLabel'),
            minAmount,
            setMinAmount,
            errors.minAmount,
            { hint: t('settings.company.withdrawal.minAmountHint') },
          )}
        </div>

        <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
          <legend className="mb-3 p-0 text-sm/5.5 font-semibold text-heading">
            {t('settings.company.withdrawal.increaseMinTitle')}
          </legend>
          <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-3">
            {INCREASE_CURRENCIES.map((code) => (
              <div key={code}>
                {field(
                  `settings-increase-min-${code}`,
                  t('settings.company.withdrawal.increaseMinLabel', {
                    currency: currencyLabel(code),
                  }),
                  minimums[code],
                  (next) => setMinimums((prev) => ({ ...prev, [code]: next })),
                  errors[code],
                  { placeholder: t('settings.company.withdrawal.increaseMinPlaceholder') },
                )}
              </div>
            ))}
          </div>
        </fieldset>

        <dl className="m-0 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className={TILE}>
            <dt className="text-xs/5 text-text-muted">
              {t('settings.company.withdrawal.timezoneLabel')}
            </dt>
            <dd className="m-0 text-sm/5.5 font-semibold text-heading">
              <bdi dir="ltr">Asia/Damascus (UTC+3)</bdi>
            </dd>
          </div>
          <div className={TILE}>
            <dt className="text-xs/5 text-text-muted">
              {t('settings.company.withdrawal.depositPolicyLabel')}
            </dt>
            <dd className="m-0 text-sm/5.5 font-semibold text-heading">
              {t('settings.company.withdrawal.depositPolicyValue')}
            </dd>
          </div>
        </dl>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="submit"
            variant="primary"
            disabled={!isDirty || isSaving}
            loading={isSaving}
            loadingText={t('settings.company.withdrawal.saving')}
          >
            {t('settings.company.withdrawal.save')}
          </Button>
          {env.useMocks && (
            <Button
              type="button"
              variant="ghost"
              className="bg-danger-soft! text-danger!"
              onClick={() => {
                setGraceDays('400');
                validate('400');
              }}
            >
              {t('settings.company.withdrawal.previewError')}
            </Button>
          )}
        </div>
      </form>

      <ConfirmDialog
        open={pendingConfirm != null}
        id="confirm-withdrawal-settings"
        title={t('settings.company.withdrawal.confirmTitle')}
        confirmLabel={t('settings.company.withdrawal.confirmSubmit')}
        cancelLabel={t('common.cancel')}
        amount={pendingConfirm?.minimumWithdrawalUsd}
        currency="USD"
        amountLabel={t('settings.company.withdrawal.confirmAmountLabel')}
        loading={isSaving}
        onCancel={() => setPendingConfirm(null)}
        onConfirm={() => void handleConfirm()}
      >
        {graceChanged && pendingConfirm
          ? t('settings.company.withdrawal.confirmGraceBody', {
              from: withdrawal.capitalGraceDays,
              to: pendingConfirm.capitalGraceDays,
            })
          : t('settings.company.withdrawal.confirmGeneralBody')}
      </ConfirmDialog>
    </section>
  );
}
