import { env } from '@/configs/env';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, ResponsiveDataTable, StatusBadge, type ResponsiveColumn } from '@/ui';
import type { CompanyCurrency } from '../types/settings.types.ts';

interface CurrenciesCardProps {
  currencies: CompanyCurrency[];
  busyCurrencyId: string | null;
  onAddClick: () => void;
  onSuspendClick: (currency: CompanyCurrency) => void;
  onActivateClick: (currency: CompanyCurrency) => void;
  onDeleteClick: (currency: CompanyCurrency) => void;
}

export function CurrenciesCard({
  currencies,
  busyCurrencyId,
  onAddClick,
  onSuspendClick,
  onActivateClick,
  onDeleteClick,
}: CurrenciesCardProps) {
  const { t } = useTranslation();

  const columns = useMemo<ResponsiveColumn<CompanyCurrency>[]>(
    () => [
      {
        key: 'currency',
        label: t('settings.company.currencies.columns.currency'),
        render: (row) => (
          <div className="flex flex-col gap-0.5">
            <span className="font-medium text-heading">{row.name}</span>
            <span className="text-xs/4.5 text-text-muted">
              <bdi dir="ltr">{row.code}</bdi>
              {row.isDistributionCurrency
                ? ` · ${t('settings.company.currencies.distributionTag')}`
                : null}
            </span>
          </div>
        ),
      },
      {
        key: 'unit',
        label: t('settings.company.currencies.columns.unit'),
        render: (row) => <span className="text-text">{row.unit}</span>,
      },
      {
        key: 'shareholdersWithBalance',
        label: t('settings.company.currencies.columns.shareholdersCount'),
        render: (row) => (
          <bdi dir="ltr" className="font-medium text-heading tabular-nums">
            {env.useMocks ? row.shareholdersWithBalance : '—'}
          </bdi>
        ),
      },
      {
        key: 'status',
        label: t('settings.company.currencies.columns.status'),
        render: (row) =>
          row.status === 'active' ? (
            <StatusBadge status="active" label={t('settings.company.currencies.status.active')} />
          ) : (
            <StatusBadge status="closed" label={t('settings.company.currencies.status.suspended')} />
          ),
      },
      {
        key: 'actions',
        label: '',
        align: 'end',
        render: (row) => {
          if (row.isDistributionCurrency) {
            return (
              <span className="text-xs text-text-muted">
                {t('settings.company.currencies.cannotSuspend')}
              </span>
            );
          }
          const busy = busyCurrencyId === row.id;
          // الحذف غير متاح في الخادم (العملات توقف فقط)
          const canDelete = env.useMocks && row.shareholdersWithBalance === 0;
          return (
            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
              {row.status === 'active' ? (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  onClick={() => onSuspendClick(row)}
                >
                  {t('settings.company.currencies.actions.suspend')}
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  loading={busy}
                  onClick={() => onActivateClick(row)}
                >
                  {t('settings.company.currencies.actions.activate')}
                </Button>
              )}
              {canDelete && (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  className="text-danger! enabled:hover:bg-danger-soft"
                  onClick={() => onDeleteClick(row)}
                >
                  {t('settings.company.currencies.actions.delete')}
                </Button>
              )}
            </div>
          );
        },
      },
    ],
    [t, busyCurrencyId, onSuspendClick, onActivateClick, onDeleteClick],
  );

  return (
    <section
      className="flex min-w-0 flex-col overflow-hidden rounded-md border border-border bg-surface shadow-card"
      aria-labelledby="settings-currencies-title"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 id="settings-currencies-title" className="m-0 text-lg/7 font-semibold text-heading">
            {t('settings.company.currencies.title')}
          </h2>
          <p className="m-0 text-xs/5 text-text-muted">{t('settings.company.currencies.subtitle')}</p>
        </div>
        <Button variant="primary" size="sm" onClick={onAddClick}>
          {t('settings.company.currencies.addButton')}
        </Button>
      </div>

      <div className="max-md:p-4 max-md:pt-0 md:[&>div]:rounded-none md:[&>div]:border-x-0 md:[&>div]:border-b-0 md:[&>div_th]:rounded-none">
        <ResponsiveDataTable
          columns={columns}
          rows={currencies}
          primaryKey="currency"
          actionsKey="actions"
        />
      </div>
    </section>
  );
}
