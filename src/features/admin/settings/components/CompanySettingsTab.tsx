import { env } from '@/configs/env';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Toast } from '@/ui';
import { AsyncState } from '@/components';
import { useCompanySettings } from '../hooks/useCompanySettings.ts';
import type {
  AddCurrencyInput,
  CompanyCurrency,
  SettingsScenario,
  WithdrawalSettings,
} from '../types/settings.types.ts';
import { CompanySettingsSkeleton } from './CompanySettingsSkeleton.tsx';
import { CurrenciesCard } from './CurrenciesCard.tsx';
import {
  AddCurrencyDialog,
  DeleteCurrencyDialog,
  SuspendCurrencyDialog,
} from './CurrencyDialogs.tsx';
import { WithdrawalSettingsCard } from './WithdrawalSettingsCard.tsx';

interface CompanySettingsTabProps {
  previewLoading: boolean;
  scenario?: SettingsScenario;
}

interface Notice {
  tone: 'success' | 'danger';
  message: string;
}

export function CompanySettingsTab({ previewLoading, scenario }: CompanySettingsTabProps) {
  const { t } = useTranslation();
  const { query, saveWithdrawal, addCurrency, toggleCurrency, removeCurrency } = useCompanySettings(
    scenario,
    !previewLoading,
  );

  const [addOpen, setAddOpen] = useState(false);
  const [suspendTarget, setSuspendTarget] = useState<CompanyCurrency | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CompanyCurrency | null>(null);
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const isLoading = previewLoading || query.isLoading;
  const isError = !isLoading && (scenario === 'error' || query.isError);
  const data = query.data;

  async function handleSaveWithdrawal(next: WithdrawalSettings) {
    await saveWithdrawal.mutateAsync(next);
    setNotice({ tone: 'success', message: t('settings.company.withdrawal.savedToast') });
  }

  async function handleAddCurrency(input: AddCurrencyInput) {
    const created = await addCurrency.mutateAsync(input);
    setAddOpen(false);
    setNotice({
      tone: 'success',
      message: t('settings.company.currencies.toasts.added', { name: created.name }),
    });
  }

  async function handleConfirmSuspend() {
    if (!suspendTarget) return;
    const target = suspendTarget;
    await toggleCurrency.mutateAsync({ currencyId: target.id, status: 'suspended' });
    setSuspendTarget(null);
    setNotice({
      tone: 'success',
      message: t('settings.company.currencies.toasts.suspended', { name: target.name }),
    });
  }

  async function handleActivate(currency: CompanyCurrency) {
    setActivatingId(currency.id);
    try {
      await toggleCurrency.mutateAsync({ currencyId: currency.id, status: 'active' });
      setNotice({
        tone: 'success',
        message: t('settings.company.currencies.toasts.activated', { name: currency.name }),
      });
    } finally {
      setActivatingId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    const target = deleteTarget;
    await removeCurrency.mutateAsync(target.id);
    setDeleteTarget(null);
    setNotice({
      tone: 'success',
      message: t('settings.company.currencies.toasts.deleted', { name: target.name }),
    });
  }

  return (
    <AsyncState
      isLoading={isLoading}
      isError={isError}
      isEmpty={false}
      onRetry={() => void query.refetch()}
      loadingFallback={<CompanySettingsSkeleton />}
      errorTitle={t('settings.company.errorTitle')}
      errorMessage={t('settings.company.errorBody')}
    >
      {data && (
        <div className="flex flex-col gap-5">
          {/* سياسات السحب لا endpoint لها بعد: تُخفى مع الـ API الفعلي */}
          {env.useMocks && (
            <WithdrawalSettingsCard
              withdrawal={data.withdrawal}
              isSaving={saveWithdrawal.isPending}
              onSave={handleSaveWithdrawal}
            />
          )}

          <CurrenciesCard
            currencies={data.currencies}
            busyCurrencyId={activatingId}
            onAddClick={() => setAddOpen(true)}
            onSuspendClick={setSuspendTarget}
            onActivateClick={(c) => void handleActivate(c)}
            onDeleteClick={setDeleteTarget}
          />

          <AddCurrencyDialog
            open={addOpen}
            loading={addCurrency.isPending}
            onCancel={() => setAddOpen(false)}
            onSubmit={handleAddCurrency}
          />

          <SuspendCurrencyDialog
            currency={suspendTarget}
            loading={toggleCurrency.isPending}
            onCancel={() => setSuspendTarget(null)}
            onConfirm={() => void handleConfirmSuspend()}
          />

          <DeleteCurrencyDialog
            currency={deleteTarget}
            loading={removeCurrency.isPending}
            onCancel={() => setDeleteTarget(null)}
            onConfirm={() => void handleConfirmDelete()}
          />

          {notice && (
            <div className="fixed inset-x-4 bottom-4 z-(--z-toast) sm:inset-x-auto sm:bottom-6 sm:end-6">
              <Toast
                tone={notice.tone}
                message={notice.message}
                onClose={() => setNotice(null)}
              />
            </div>
          )}
        </div>
      )}
    </AsyncState>
  );
}
