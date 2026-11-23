import { useState } from 'react';
import { Checkbox, FormDialog } from '@/design-system';
import type { Permission } from '@/configs/permissions';
import { ASSIGNABLE_PERMISSIONS } from '@/mocks/admins.mock';
import type { AdminMember } from '@/types/admins';
import { editPermissionsSchema } from './schemas.ts';

interface EditPermissionsDialogProps {
  admin: AdminMember | null;
  loading: boolean;
  serverError: string | null;
  onCancel: () => void;
  onSubmit: (adminId: string, permissions: Permission[]) => void;
}

export function EditPermissionsDialog({ admin, loading, serverError, onCancel, onSubmit }: EditPermissionsDialogProps) {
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
      title={`تعديل صلاحيات ${admin?.name ?? ''}`}
      description={admin ? `التغييرات تنطبق فورًا على حساب ${admin.email}.` : undefined}
      submitLabel="حفظ الصلاحيات"
      cancelLabel="إلغاء"
      loading={loading}
      error={serverError}
      onCancel={onCancel}
      onSubmit={handleSubmit}
    >
      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="mb-1 text-sm font-medium text-text">الصلاحيات الممنوحة</legend>
        <div className="flex flex-col gap-1 rounded-[var(--radius-sm)] border border-border bg-surface-2/40 p-3">
          {ASSIGNABLE_PERMISSIONS.map((perm) => (
            <Checkbox
              key={perm.key}
              id={`edit-perm-${perm.key}`}
              label={perm.label}
              description={perm.description}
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
