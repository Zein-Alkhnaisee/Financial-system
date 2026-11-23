import type { ReactNode } from 'react';
import {
  Ban,
  History,
  Info,
  KeyRound,
  LogOut,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  TriangleAlert,
  Unlink,
  UserCheck,
  UserX,
  type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, StatusBadge } from '@/ui';
import type { AdminMember } from '../types/admins.types.ts';
import { DialogShell } from './DialogShell.tsx';
import { PermissionChips } from './PermissionChips.tsx';

/** بطاقة صغيرة تعرّف بالأدمن المعني في نوافذ التأكيد */
function AdminCard({ admin, badge }: { admin: AdminMember; badge?: ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-surface-2/60 p-3">
      <span
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-surface to-surface-2 text-sm font-semibold text-primary-text shadow-sm ring-1 ring-border"
        aria-hidden="true"
      >
        {admin.name.trim().charAt(0)}
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-semibold text-heading">{admin.name}</span>
        <bdi dir="ltr" className="w-fit max-w-full truncate text-xs text-text-muted">
          {admin.email}
        </bdi>
      </div>
      {badge}
    </div>
  );
}

interface IconPointsProps {
  title: string;
  points: string[];
  icons: LucideIcon[];
  tone?: 'primary' | 'danger';
}

/** قائمة نقاط، لكل نقطة أيقونة في مربع ملوّن */
function IconPoints({ title, points, icons, tone = 'primary' }: IconPointsProps) {
  const iconBox = tone === 'danger' ? 'bg-danger-soft text-danger' : 'bg-primary-soft text-primary-text';
  return (
    <section className="flex flex-col gap-2">
      <h3 className="m-0 text-xs font-semibold text-text-muted">{title}</h3>
      <ol className="m-0 flex list-none flex-col gap-2 p-0">
        {points.map((point, i) => {
          const Icon = icons[i] ?? Info;
          return (
            <li key={point} className="flex items-start gap-3">
              <span className={`mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-lg ${iconBox}`} aria-hidden="true">
                <Icon size={15} strokeWidth={2} />
              </span>
              <span className="pt-1 text-sm/5.5 text-text">{point}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

interface AdminActionDialogProps {
  admin: AdminMember | null;
  loading: boolean;
  onCancel: () => void;
  onConfirm: (admin: AdminMember) => void;
}

const SUSPEND_ICONS = [Ban, LogOut, History, RotateCcw];

/** إيقاف الحساب أو إعادة تفعيله، حسب حالته الحالية */
export function AdminStatusDialog({ admin, loading, onCancel, onConfirm }: AdminActionDialogProps) {
  const { t } = useTranslation();
  if (!admin) return null;
  const reactivate = admin.status === 'suspended';

  return (
    <DialogShell
      open
      role="alertdialog"
      tone={reactivate ? 'success' : 'danger'}
      headerTone={reactivate ? 'brand' : 'danger'}
      busy={loading}
      icon={reactivate ? <UserCheck size={22} strokeWidth={2} /> : <UserX size={22} strokeWidth={2} />}
      title={
        reactivate
          ? t('admins.statusDialog.reactivateTitle', { name: admin.name })
          : t('admins.statusDialog.suspendTitle', { name: admin.name })
      }
      description={reactivate ? t('admins.statusDialog.reactivateDescription') : t('admins.statusDialog.suspendDescription')}
      onClose={onCancel}
      footer={
        <>
          <Button variant={reactivate ? 'primary' : 'danger'} loading={loading} onClick={() => onConfirm(admin)}>
            {reactivate ? t('admins.statusDialog.reactivateConfirm') : t('admins.statusDialog.suspendConfirm')}
          </Button>
          <Button variant="secondary" disabled={loading} onClick={onCancel}>
            {t('common.cancel')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <AdminCard admin={admin} badge={<StatusBadge status={admin.status} label={t(`status.${admin.status}`)} />} />

        {reactivate ? (
          <>
            <section className="flex flex-col gap-2">
              <p className="m-0 text-sm/5.5 text-text">{t('admins.statusDialog.reactivateIntro')}</p>
              <div className="rounded-lg border border-dashed border-border p-3">
                <h3 className="m-0 mb-2 text-xs font-semibold text-text-muted">{t('admins.statusDialog.permissionsTitle')}</h3>
                <PermissionChips permissions={admin.permissions} />
              </div>
            </section>
            <div className="flex items-start gap-2.5 rounded-lg bg-info-soft p-3">
              <Info size={16} strokeWidth={2} className="mt-0.5 shrink-0 text-info" aria-hidden="true" />
              <p className="m-0 text-[13px]/5 text-text">{t('admins.statusDialog.reactivateHint')}</p>
            </div>
          </>
        ) : (
          <IconPoints
            tone="danger"
            title={t('admins.statusDialog.suspendIntro')}
            points={t('admins.statusDialog.suspendPoints', { returnObjects: true }) as string[]}
            icons={SUSPEND_ICONS}
          />
        )}
      </div>
    </DialogShell>
  );
}

const TWO_FACTOR_ICONS = [Unlink, LogOut, Smartphone];

/** إعادة تعيين التحقق الثنائي: يُلغى ربط التطبيق ويُطلب إعداده من جديد (الخيار معطّل إن لم يكن مفعّلًا) */
export function ResetTwoFactorDialog({ admin, loading, onCancel, onConfirm }: AdminActionDialogProps) {
  const { t } = useTranslation();
  if (!admin) return null;

  return (
    <DialogShell
      open
      role="alertdialog"
      tone="danger"
      busy={loading}
      icon={<KeyRound size={22} strokeWidth={2} />}
      title={t('admins.twoFactorDialog.title')}
      description={t('admins.twoFactorDialog.description', { name: admin.name })}
      onClose={onCancel}
      footer={
        <>
          <Button variant="danger" loading={loading} onClick={() => onConfirm(admin)}>
            {t('admins.twoFactorDialog.confirm')}
          </Button>
          <Button variant="secondary" disabled={loading} onClick={onCancel}>
            {t('common.cancel')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <AdminCard
          admin={admin}
          badge={
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-semibold text-success">
              <ShieldCheck size={12} strokeWidth={2.4} aria-hidden="true" />
              2FA
            </span>
          }
        />

        <IconPoints
          title={t('admins.twoFactorDialog.intro')}
          points={t('admins.twoFactorDialog.points', { returnObjects: true }) as string[]}
          icons={TWO_FACTOR_ICONS}
        />

        <div className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning-soft p-3">
          <TriangleAlert size={18} strokeWidth={2} className="mt-0.5 shrink-0 text-warning" aria-hidden="true" />
          <div className="flex flex-col gap-0.5">
            <strong className="text-sm font-semibold text-heading">{t('admins.twoFactorDialog.warningTitle')}</strong>
            <p className="m-0 text-[13px]/5 text-text">{t('admins.twoFactorDialog.warning')}</p>
          </div>
        </div>
      </div>
    </DialogShell>
  );
}
