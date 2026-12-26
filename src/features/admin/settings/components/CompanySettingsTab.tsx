import { env } from '@/configs/env';
import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Toast } from '@/ui';
import { AsyncState } from '@/components';
import { PATHS } from '@/configs/paths';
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

  function formatAdminsSummary(active: number, pending: number): string {
    if (pending === 0) return t('settings.company.adminsCard.summaryZeroPending', { active });
    if (pending === 1) return t('settings.company.adminsCard.summaryOnePending', { active });
    if (pending === 2) return t('settings.company.adminsCard.summaryTwoPending', { active });
    return t('settings.company.adminsCard.summary', { active, pending });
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

          <section
            className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-border bg-surface px-4 py-3.5 shadow-card sm:px-6 sm:py-4"
            aria-labelledby="settings-admins-summary-title"
          >
            <div className="flex flex-col gap-0.5">
              <h2
                id="settings-admins-summary-title"
                className="m-0 text-base/6 font-semibold text-heading"
              >
                {t('settings.company.adminsCard.title')}
              </h2>
              <p className="m-0 text-xs/5 text-text-muted">
                {formatAdminsSummary(
                  data.adminsSummary.activeAdmins,
                  data.adminsSummary.pendingInvitations,
                )}
              </p>
            </div>
            <Link
              to={PATHS.admin.security}
              className="inline-flex items-center gap-1.5 text-sm/5 font-medium text-primary-text no-underline hover:underline"
            >
              <span>{t('settings.company.adminsCard.link')}</span>
              <ArrowLeft size={16} aria-hidden="true" className="ltr:rotate-180" />
            </Link>
          </section>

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
