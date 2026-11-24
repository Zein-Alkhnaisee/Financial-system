import { Info, Link2Off, MailX, RotateCcw, Send, ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/ui';
import type { AdminInvitation } from '../types/admins.types.ts';
import { DialogShell } from './DialogShell.tsx';
import { PermissionChips } from './PermissionChips.tsx';

interface InvitationDialogProps {
  invitation: AdminInvitation | null;
  loading: boolean;
  onCancel: () => void;
  onConfirm: (invitation: AdminInvitation) => void;
}

function InviteeCard({ invitation }: { invitation: AdminInvitation }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-surface-2/60 p-3">
      <span
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-surface to-surface-2 text-sm font-semibold text-primary-text shadow-sm ring-1 ring-border"
        aria-hidden="true"
      >
        {invitation.name.trim().charAt(0)}
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-semibold text-heading">{invitation.name}</span>
        <bdi dir="ltr" className="w-fit max-w-full truncate text-xs text-text-muted">
          {invitation.email}
        </bdi>
      </div>
    </div>
  );
}

/** إعادة الإرسال برابط جديد: يُبطل الرابط السابق والصلاحيات تبقى كما هي */
export function ResendInvitationDialog({ invitation, loading, onCancel, onConfirm }: InvitationDialogProps) {
  const { t } = useTranslation();
  if (!invitation) return null;
  const k = 'admins.resendDialog';

  return (
    <DialogShell
      open
      busy={loading}
      icon={<RotateCcw size={22} strokeWidth={2} />}
      title={t(`${k}.title`)}
      description={
        <>
          {t(`${k}.to`)} <bdi dir="ltr">{invitation.email}</bdi>
        </>
      }
      onClose={onCancel}
      footer={
        <>
          <Button variant="primary" loading={loading} onClick={() => onConfirm(invitation)}>
            <Send size={15} aria-hidden="true" />
            {t(`${k}.confirm`)}
          </Button>
          <Button variant="secondary" disabled={loading} onClick={onCancel}>
            {t('common.cancel')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3.5 sm:gap-4">
        <InviteeCard invitation={invitation} />
        <p className="m-0 text-[13px]/5.5 text-text sm:text-sm/6">{t(`${k}.body`)}</p>
        <div className="rounded-lg border border-dashed border-border bg-surface-2/30 p-3">
          <h3 className="m-0 mb-2 text-xs font-semibold text-text-muted">{t(`${k}.permissionsTitle`)}</h3>
          <PermissionChips permissions={invitation.permissions} />
        </div>
        <div className="flex items-start gap-2.5 rounded-lg border border-info/20 bg-info-soft p-3">
          <Info size={16} strokeWidth={2} className="mt-0.5 shrink-0 text-info" aria-hidden="true" />
          <p className="m-0 text-xs/5 text-text sm:text-[13px]/5">{t(`${k}.hint`)}</p>
        </div>
      </div>
    </DialogShell>
  );
}

const CANCEL_ICONS = [Link2Off, ShieldAlert, Send];

/** إلغاء دعوة بانتظار القبول: يتوقف رابطها فورًا */
export function CancelInvitationDialog({ invitation, loading, onCancel, onConfirm }: InvitationDialogProps) {
  const { t } = useTranslation();
  if (!invitation) return null;
  const k = 'admins.cancelDialog';
  const points = t(`${k}.points`, { returnObjects: true }) as string[];

  return (
    <DialogShell
      open
      role="alertdialog"
      tone="danger"
      headerTone="danger"
      busy={loading}
      icon={<MailX size={22} strokeWidth={2} />}
      title={t(`${k}.title`)}
      description={
        <>
          {t(`${k}.to`)} <bdi dir="ltr">{invitation.email}</bdi>
        </>
      }
      onClose={onCancel}
      footer={
        <>
          <Button variant="danger" loading={loading} onClick={() => onConfirm(invitation)}>
            {t(`${k}.confirm`)}
          </Button>
          <Button variant="secondary" disabled={loading} onClick={onCancel}>
            {t(`${k}.back`)}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3.5 sm:gap-4">
        <InviteeCard invitation={invitation} />
        <section className="flex flex-col gap-2.5 rounded-lg border border-border/80 bg-surface-2/35 p-3">
          <h3 className="m-0 text-xs font-semibold text-text-muted">{t(`${k}.intro`)}</h3>
          <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
            {points.map((point, i) => {
              const Icon = CANCEL_ICONS[i] ?? Info;
              return (
                <li key={point} className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-danger-soft text-danger" aria-hidden="true">
                    <Icon size={15} strokeWidth={2} />
                  </span>
                  <span className="pt-0.5 text-[13px]/5 text-text sm:text-sm/5.5">{point}</span>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </DialogShell>
  );
}
