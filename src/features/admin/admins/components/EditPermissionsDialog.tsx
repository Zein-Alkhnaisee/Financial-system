import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Checkbox, FormDialog } from '@/ui';
import type { Permission } from '@/configs/permissions';
import { ASSIGNABLE_PERMISSIONS } from '../mocks/admins.mock.ts';
import { editPermissionsSchema } from '../schemas/adminsSchemas.ts';
import type { AdminMember } from '../types/admins.types.ts';

interface EditPermissionsDialogProps {
  admin: AdminMember | null;
  loading: boolean;
  serverError: string | null;
  onCancel: () => void;
  onSubmit: (adminId: string, permissions: Permission[]) => void;
}

export function EditPermissionsDialog({ admin, loading, serverError, onCancel, onSubmit }: EditPermissionsDialogProps) {
  const { t } = useTranslation();
  const [permissions, setPermissions] = useState<Permission[]>(() => (admin ? [...admin.permissions] : []));
  const [error, setError] = useState<string | undefined>();

  function togglePermission(perm: Permission) {
    setPermissions((prev) => (prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]));
    if (error) setError(undefined);
  }

  function handleSubmit() {
    if (!admin) return;
    const parsed = editPermissionsSchema.safeParse({ permissions });
    if (!parsed.success) {
      setError(parsed.error.flatten().fieldErrors.permissions?.[0]);
      return;
    }
    setError(undefined);
    onSubmit(admin.id, parsed.data.permissions);
  }

  return (
    <FormDialog
      open={admin !== null}
      id="edit-admin-permissions"
      title={t('admins.editDialog.title', { name: admin?.name ?? '' })}
      description={admin ? t('admins.editDialog.description', { email: admin.email }) : undefined}
      submitLabel={t('admins.editDialog.submit')}
      cancelLabel={t('common.cancel')}
      loading={loading}
      error={serverError}
      onCancel={onCancel}
      onSubmit={handleSubmit}
    >
      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="mb-1 text-sm font-medium text-text">{t('admins.editDialog.permissionsLegend')}</legend>
        <div className="flex flex-col gap-1 rounded-[var(--radius-sm)] border border-border bg-surface-2/40 p-3">
          {ASSIGNABLE_PERMISSIONS.map((perm) => (
            <Checkbox
              key={perm.key}
              id={`edit-perm-${perm.key}`}
              label={t(`admins.permissions.${perm.key}.label`, { defaultValue: perm.label })}
              description={t(`admins.permissions.${perm.key}.description`, { defaultValue: perm.description })}
              checked={permissions.includes(perm.key)}
              disabled={loading}
              onChange={() => togglePermission(perm.key)}
            />
          ))}
        </div>
        {error && <span className="text-xs text-danger">{error}</span>}
      </fieldset>
    </FormDialog>
  );
}
