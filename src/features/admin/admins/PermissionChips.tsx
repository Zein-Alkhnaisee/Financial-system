import type { Permission } from '@/configs/permissions';
import { PERMISSION_LABELS } from '@/mocks/admins.mock';

interface PermissionChipsProps {
  permissions: readonly Permission[];
  isSuperAdmin?: boolean;
}

export function PermissionChips({ permissions, isSuperAdmin = false }: PermissionChipsProps) {
  if (isSuperAdmin) {
    return <span className="text-sm text-text-muted">كل الصلاحيات</span>;
  }
  if (permissions.length === 0) {
    return <span className="text-sm text-text-muted">بلا صلاحيات</span>;
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {permissions.map((perm) => (
        <span
          key={perm}
          className="inline-flex items-center rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary-text"
        >
          {PERMISSION_LABELS[perm] ?? perm}
        </span>
      ))}
    </div>
  );
}
