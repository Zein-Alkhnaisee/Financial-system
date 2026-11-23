import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FormDialog } from '@/ui';
import type { Permission } from '@/configs/permissions';
import { editPermissionsSchema } from '../schemas/adminsSchemas.ts';
import type { AdminMember } from '../types/admins.types.ts';
import { PermissionPicker } from './PermissionPicker.tsx';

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
      <PermissionPicker
        idPrefix="edit-perm"
        value={permissions}
        disabled={loading}
        error={error}
        onChange={(next) => {
          setPermissions(next);
          if (error) setError(undefined);
        }}
      />
    </FormDialog>
  );
}
