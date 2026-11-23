import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Checkbox, FormDialog, TextField } from '@/ui';
import type { Permission } from '@/configs/permissions';
import { ASSIGNABLE_PERMISSIONS } from '../mocks/admins.mock.ts';
import { inviteAdminSchema } from '../schemas/adminsSchemas.ts';
import type { InviteAdminInput } from '../types/admins.types.ts';

interface InviteAdminDialogProps {
  open: boolean;
  loading: boolean;
  serverError: string | null;
  onCancel: () => void;
  onSubmit: (values: InviteAdminInput) => void;
}

export function InviteAdminDialog({ open, loading, serverError, onCancel, onSubmit }: InviteAdminDialogProps) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; email?: string; permissions?: string }>({});

  function togglePermission(perm: Permission) {
    setPermissions((prev) => (prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]));
    setFieldErrors((prev) => ({ ...prev, permissions: undefined }));
  }

  function handleSubmit() {
    const parsed = inviteAdminSchema.safeParse({ name, email, permissions });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        name: flat.name?.[0],
        email: flat.email?.[0],
        permissions: flat.permissions?.[0],
      });
      return;
    }
    setFieldErrors({});
    onSubmit(parsed.data);
  }

  return (
    <FormDialog
      open={open}
      id="invite-admin"
      title={t('admins.inviteDialog.title')}
      description={t('admins.inviteDialog.description')}
      submitLabel={t('admins.inviteDialog.submit')}
      cancelLabel={t('common.cancel')}
      loading={loading}
      error={serverError}
      onCancel={onCancel}
      onSubmit={handleSubmit}
    >
      <TextField
        id="invite-admin-name"
        label={t('admins.inviteDialog.nameLabel')}
        placeholder={t('admins.inviteDialog.namePlaceholder')}
        value={name}
        error={fieldErrors.name}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
          setName(e.target.value);
          if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: undefined }));
        }}
        required
      />
      <TextField
        id="invite-admin-email"
        label={t('admins.inviteDialog.emailLabel')}
        type="email"
        dir="ltr"
        placeholder="name@example.com"
        value={email}
        error={fieldErrors.email}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
          setEmail(e.target.value);
          if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
        }}
        required
      />
      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="mb-1 text-sm font-medium text-text">{t('admins.inviteDialog.permissionsLegend')}</legend>
        <div className="flex flex-col gap-1 rounded-[var(--radius-sm)] border border-border bg-surface-2/40 p-3">
          {ASSIGNABLE_PERMISSIONS.map((perm) => (
            <Checkbox
              key={perm.key}
              id={`invite-perm-${perm.key}`}
              label={t(`admins.permissions.${perm.key}.label`, { defaultValue: perm.label })}
              description={t(`admins.permissions.${perm.key}.description`, { defaultValue: perm.description })}
              checked={permissions.includes(perm.key)}
              disabled={loading}
              onChange={() => togglePermission(perm.key)}
            />
          ))}
        </div>
        {fieldErrors.permissions && <span className="text-xs text-danger">{fieldErrors.permissions}</span>}
      </fieldset>
    </FormDialog>
  );
}
