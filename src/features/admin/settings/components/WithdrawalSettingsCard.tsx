import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, ConfirmDialog, TextField } from '@/ui';
import { parseGraceDaysInput, parsePositiveAmountInput } from '../schemas/settingsSchemas.ts';
import type { WithdrawalSettings } from '../types/settings.types.ts';

interface WithdrawalSettingsCardProps {
  withdrawal: WithdrawalSettings;
  isSaving: boolean;
  onSave: (next: WithdrawalSettings) => Promise<void>;
}

const CARD = 'flex flex-col gap-5 rounded-md border border-border bg-surface p-4 shadow-card sm:p-6';

export function WithdrawalSettingsCard({ withdrawal, isSaving, onSave }: WithdrawalSettingsCardProps) {
  return (
    <WithdrawalSettingsForm
      key={`${withdrawal.capitalGraceDays}-${withdrawal.minimumWithdrawalUsd}`}
      withdrawal={withdrawal}
      isSaving={isSaving}
      onSave={onSave}
    />
  );
}

function WithdrawalSettingsForm({ withdrawal, isSaving, onSave }: WithdrawalSettingsCardProps) {
  const { t } = useTranslation();
  const [graceDays, setGraceDays] = useState(String(withdrawal.capitalGraceDays));
  const [minAmount, setMinAmount] = useState(withdrawal.minimumWithdrawalUsd);
  const [errors, setErrors] = useState<{ graceDays?: string; minAmount?: string }>({});
  const [pendingConfirm, setPendingConfirm] = useState<WithdrawalSettings | null>(null);

  const parsedGrace = parseGraceDaysInput(graceDays);
  const parsedMin = parsePositiveAmountInput(minAmount);
  const isDirty =
    parsedGrace !== withdrawal.capitalGraceDays || parsedMin !== withdrawal.minimumWithdrawalUsd;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors: { graceDays?: string; minAmount?: string } = {};
    if (parsedGrace == null) nextErrors.graceDays = t('settings.company.withdrawal.validation.graceDays');
    if (parsedMin == null) nextErrors.minAmount = t('settings.company.withdrawal.validation.minAmount');
    setErrors(nextErrors);
    if (parsedGrace == null || parsedMin == null) return;
    setPendingConfirm({ capitalGraceDays: parsedGrace, minimumWithdrawalUsd: parsedMin });
  }

  async function handleConfirm() {
    if (!pendingConfirm) return;
    const payload = pendingConfirm;
    await onSave(payload);
    setPendingConfirm(null);
  }

  const graceChanged =
    pendingConfirm != null && pendingConfirm.capitalGraceDays !== withdrawal.capitalGraceDays;

  return (
    <section className={CARD} aria-labelledby="settings-withdrawal-title">
      <div className="flex flex-col gap-0.5">
        <h2 id="settings-withdrawal-title" className="m-0 text-lg/7 font-semibold text-heading">
          {t('settings.company.withdrawal.title')}
        </h2>
        <p className="m-0 text-xs/5 text-text-muted">{t('settings.company.withdrawal.subtitle')}</p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <TextField
            id="settings-grace-days"
            label={t('settings.company.withdrawal.graceDaysLabel')}
            value={graceDays}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              setGraceDays(e.target.value);
              if (errors.graceDays) setErrors((prev) => ({ ...prev, graceDays: undefined }));
            }}
            dir="ltr"
            inputMode="numeric"
            hint={t('settings.company.withdrawal.graceDaysHint')}
            error={errors.graceDays}
          />

          <TextField
            id="settings-min-withdrawal"
            label={t('settings.company.withdrawal.minAmountLabel')}
            value={minAmount}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              setMinAmount(e.target.value);
              if (errors.minAmount) setErrors((prev) => ({ ...prev, minAmount: undefined }));
            }}
            dir="ltr"
            inputMode="decimal"
            hint={t('settings.company.withdrawal.minAmountHint')}
            error={errors.minAmount}
          />
        </div>

        <div>
          <Button
            type="submit"
            variant="primary"
            disabled={!isDirty || isSaving}
            loading={isSaving}
            loadingText={t('settings.company.withdrawal.saving')}
          >
            {t('settings.company.withdrawal.save')}
          </Button>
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
