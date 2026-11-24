import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog, FormDialog, TextField } from '@/ui';
import { addCurrencySchema } from '../schemas/settingsSchemas.ts';
import { SettingsApiError } from '../services/settingsApi.ts';
import type { AddCurrencyInput, CompanyCurrency } from '../types/settings.types.ts';

interface AddCurrencyDialogProps {
  open: boolean;
  loading: boolean;
  onCancel: () => void;
  onSubmit: (input: AddCurrencyInput) => Promise<void>;
}

export function AddCurrencyDialog({ open, loading, onCancel, onSubmit }: AddCurrencyDialogProps) {
  if (!open) return null;
  return <AddCurrencyDialogForm loading={loading} onCancel={onCancel} onSubmit={onSubmit} />;
}

function AddCurrencyDialogForm({
  loading,
  onCancel,
  onSubmit,
}: Omit<AddCurrencyDialogProps, 'open'>) {
  const { t } = useTranslation();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ code?: string; name?: string; unit?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit() {
    setFormError(null);
    const parsed = addCurrencySchema.safeParse({ code, name, unit });
    if (!parsed.success) {
      const next: { code?: string; name?: string; unit?: string } = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as 'code' | 'name' | 'unit';
        if (key && !next[key]) {
          next[key] = t(`settings.company.currencies.addDialog.validation.${key}`);
        }
      }
      setFieldErrors(next);
      return;
    }
    setFieldErrors({});
    try {
      await onSubmit({
        code: parsed.data.code ?? '',
        name: parsed.data.name,
        unit: parsed.data.unit,
      });
    } catch (err) {
      if (err instanceof SettingsApiError && err.code === 'duplicate-currency') {
        setFieldErrors({ code: t('settings.company.currencies.addDialog.duplicateError') });
      } else {
        setFormError(t('settings.company.errorBody'));
      }
    }
  }

  return (
    <FormDialog
      open
      id="add-currency-dialog"
      title={t('settings.company.currencies.addDialog.title')}
      description={t('settings.company.currencies.addDialog.description')}
      submitLabel={t('settings.company.currencies.addDialog.submit')}
      cancelLabel={t('common.cancel')}
      loading={loading}
      error={formError}
      onCancel={onCancel}
      onSubmit={() => void handleSubmit()}
    >
      <TextField
        id="new-currency-code"
        label={t('settings.company.currencies.addDialog.codeLabel')}
        placeholder={t('settings.company.currencies.addDialog.codePlaceholder')}
        hint={t('settings.company.currencies.addDialog.codeHint')}
        value={code}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
          setCode(e.target.value);
          if (fieldErrors.code) setFieldErrors((prev) => ({ ...prev, code: undefined }));
        }}
        dir="ltr"
        error={fieldErrors.code}
      />

      <TextField
        id="new-currency-name"
        label={t('settings.company.currencies.addDialog.nameLabel')}
        placeholder={t('settings.company.currencies.addDialog.namePlaceholder')}
        value={name}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
          setName(e.target.value);
          if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: undefined }));
        }}
        error={fieldErrors.name}
      />

      <TextField
        id="new-currency-unit"
        label={t('settings.company.currencies.addDialog.unitLabel')}
        placeholder={t('settings.company.currencies.addDialog.unitPlaceholder')}
        value={unit}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
          setUnit(e.target.value);
          if (fieldErrors.unit) setFieldErrors((prev) => ({ ...prev, unit: undefined }));
        }}
        error={fieldErrors.unit}
      />
    </FormDialog>
  );
}

interface SuspendCurrencyDialogProps {
  currency: CompanyCurrency | null;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function SuspendCurrencyDialog({
  currency,
  loading,
  onCancel,
  onConfirm,
}: SuspendCurrencyDialogProps) {
  const { t } = useTranslation();
  return (
    <ConfirmDialog
      open={currency != null}
      id="suspend-currency-dialog"
      tone="danger"
      title={currency ? t('settings.company.currencies.suspendDialog.title', { name: currency.name }) : ''}
      confirmLabel={t('settings.company.currencies.suspendDialog.confirm')}
      cancelLabel={t('common.cancel')}
      loading={loading}
      onCancel={onCancel}
      onConfirm={onConfirm}
    >
      <ul className="m-0 flex flex-col gap-2 ps-5 text-sm/5.5 text-text-muted">
        <li>{t('settings.company.currencies.suspendDialog.point1')}</li>
        <li>{t('settings.company.currencies.suspendDialog.point2')}</li>
        <li>{t('settings.company.currencies.suspendDialog.point3')}</li>
      </ul>
    </ConfirmDialog>
  );
}

interface DeleteCurrencyDialogProps {
  currency: CompanyCurrency | null;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteCurrencyDialog({
  currency,
  loading,
  onCancel,
  onConfirm,
}: DeleteCurrencyDialogProps) {
  const { t } = useTranslation();
  return (
    <ConfirmDialog
      open={currency != null}
      id="delete-currency-dialog"
      tone="danger"
      title={currency ? t('settings.company.currencies.deleteDialog.title', { name: currency.name }) : ''}
      confirmLabel={t('settings.company.currencies.deleteDialog.confirm')}
      cancelLabel={t('common.cancel')}
      loading={loading}
      onCancel={onCancel}
      onConfirm={onConfirm}
    >
      {t('settings.company.currencies.deleteDialog.body')}
    </ConfirmDialog>
  );
}
