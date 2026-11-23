import { useTranslation } from 'react-i18next';
import type { Permission } from '@/configs/permissions';
import { usePermissionLabel } from './usePermissionLabel.ts';

interface PermissionChipsProps {
  permissions: readonly Permission[];
  isSuperAdmin?: boolean;
}

export function PermissionChips({ permissions, isSuperAdmin = false }: PermissionChipsProps) {
  const { t } = useTranslation();
  const labelOf = usePermissionLabel();

  if (isSuperAdmin) {
    return <span className="text-sm text-text-muted">{t('admins.allPermissions')}</span>;
  }
  if (permissions.length === 0) {
    return <span className="text-sm text-text-muted">{t('admins.noPermissions')}</span>;
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {permissions.map((perm) => (
        <span
          key={perm}
          className="inline-flex items-center rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary-text"
        >
          {labelOf(perm)}
        </span>
      ))}
    </div>
  );
}
