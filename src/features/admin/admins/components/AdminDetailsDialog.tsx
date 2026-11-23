import type { ReactNode } from 'react';
import { ShieldCheck, ShieldOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, StatusBadge } from '@/ui';
import type { AdminMember } from '../types/admins.types.ts';
import { DialogShell } from './DialogShell.tsx';
import { PermissionChips } from './PermissionChips.tsx';

interface AdminDetailsDialogProps {
  admin: AdminMember | null;
  onClose: () => void;
  onEditPermissions: (admin: AdminMember) => void;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 rounded-lg bg-surface-2/60 px-3.5 py-3">
      <dt className="text-xs font-medium text-text-muted">{label}</dt>
      <dd className="m-0 text-sm text-heading">{children}</dd>
    </div>
  );
}

/** ملخّص حساب أدمن: الحالة والدخول والتحقق الثنائي والصلاحيات */
export function AdminDetailsDialog({ admin, onClose, onEditPermissions }: AdminDetailsDialogProps) {
  const { t } = useTranslation();
  if (!admin) return null;

  return (
    <DialogShell
      open
      icon={<span className="text-lg font-semibold">{admin.name.trim().charAt(0)}</span>}
      title={admin.name}
      description={<bdi dir="ltr">{admin.email}</bdi>}
      onClose={onClose}
      footer={
        <>
          {!admin.isSuperAdmin && (
            <Button variant="primary" onClick={() => onEditPermissions(admin)}>
              {t('admins.detailsDialog.editPermissions')}
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>
            {t('admins.detailsDialog.close')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <dl className="m-0 grid gap-2.5 sm:grid-cols-2">
          <Row label={t('admins.detailsDialog.status')}>
            <StatusBadge status={admin.status} label={t(`status.${admin.status}`)} />
          </Row>
          <Row label={t('admins.detailsDialog.twoFactor')}>
            <span className={`inline-flex items-center gap-1.5 font-medium ${admin.twoFactorEnabled ? 'text-success' : 'text-text-muted'}`}>
              {admin.twoFactorEnabled ? (
                <ShieldCheck size={15} strokeWidth={2} aria-hidden="true" />
              ) : (
                <ShieldOff size={15} strokeWidth={2} aria-hidden="true" />
              )}
              {admin.twoFactorEnabled ? t('admins.detailsDialog.twoFactorOn') : t('admins.detailsDialog.twoFactorOff')}
            </span>
          </Row>
          <Row label={t('admins.detailsDialog.lastLogin')}>
            {admin.lastLoginAt ? (
              <bdi dir="ltr" className="tabular-nums">
                {admin.lastLoginAt}
              </bdi>
            ) : (
              <span className="text-text-muted">{t('admins.detailsDialog.never')}</span>
            )}
          </Row>
          <Row label={t('admins.detailsDialog.joinedAt')}>
            <bdi dir="ltr" className="tabular-nums">
              {admin.joinedAt}
            </bdi>
          </Row>
        </dl>

        <section className="flex flex-col gap-2">
          <h3 className="m-0 text-sm font-semibold text-heading">{t('admins.detailsDialog.permissions')}</h3>
          <PermissionChips permissions={admin.permissions} isSuperAdmin={admin.isSuperAdmin} />
        </section>
      </div>
    </DialogShell>
  );
}
