import { useState, type ChangeEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { isApiError } from '@/api';
import { Alert, ConfirmDialog, Textarea } from '@/ui';
import {
  cancelShareholderInvitation,
  reissueShareholderInvitation,
  sendShareholderInvitation,
} from '../services/shareholderInvitationsApi.ts';
import type { ShareholderInvitation } from '../types/shareholderInvitations.types.ts';

export type InvitationAction = 'send' | 'reissue' | 'cancel';

/** تأكيد إرسال الدعوة أو إعادة إصدارها أو إلغائها (02.10–02.12). تُركَّب عند الفتح فقط */
export function ShareholderInvitationDialog({ action, shareholderId, name, phone, onDone, onFailed, onClose }: {
  action: InvitationAction;
  shareholderId: string;
  name: string;
  phone?: string;
  onDone: (invitation: ShareholderInvitation) => void;
  onFailed: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const k = `shareholders.invitations.${action}`;
  const cancelling = action === 'cancel';
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  const length = reason.trim().length;
  const valid = !cancelling || (length >= 3 && length <= 500);

  const run = useMutation({
    mutationFn: () =>
      cancelling
        ? cancelShareholderInvitation(shareholderId, reason)
        : action === 'send'
          ? sendShareholderInvitation(shareholderId)
          : reissueShareholderInvitation(shareholderId),
    onSuccess: onDone,
    // قد تكون الدعوة تغيّرت من أدمن آخر: تُحدَّث القائمة خلف النافذة
    onError: onFailed,
  });

  return (
    <ConfirmDialog
      open
      id={`invitation-${action}`}
      tone={cancelling ? 'danger' : 'primary'}
      title={t(`${k}.title`)}
      confirmLabel={t(`${k}.confirm`)}
      cancelLabel={t('common.back')}
      confirmDisabled={!valid}
      loading={run.isPending}
      onConfirm={() => run.mutate()}
      onCancel={onClose}
    >
      <div className="flex flex-col gap-4 text-text">
        <p className="m-0 flex flex-wrap items-baseline gap-x-2">
          <strong className="text-heading">{name}</strong>
          {phone && <bdi dir="ltr" className="text-sm text-text-muted">{phone}</bdi>}
        </p>
        <Alert tone={cancelling ? 'warning' : 'info'} title={t(`${k}.noticeTitle`)}>
          {t(`${k}.noticeBody`)}
        </Alert>
        {run.isError && (
          <Alert tone="danger" title={t('shareholders.invitations.failed')}>
            {isApiError(run.error) ? run.error.errors?.reason?.[0] ?? run.error.message : t('shareholders.invitations.failedBody')}
          </Alert>
        )}
        {cancelling && (
          <Textarea
            id="invitation-cancel-reason"
            label={t(`${k}.reasonLabel`)}
            placeholder={t(`${k}.reasonPlaceholder`)}
            rows={3}
            value={reason}
            onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setReason(e.target.value)}
            onBlur={() => setTouched(true)}
            error={touched && !valid ? t(`${k}.reasonInvalid`) : undefined}
          />
        )}
      </div>
    </ConfirmDialog>
  );
}
