import { useEffect, useRef, useState } from 'react';
import { Check, Copy, MailCheck, Unlink } from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';
import { Button } from '@/ui';
import type { InviteAdminResult } from '../types/admins.types.ts';
import { DialogShell } from './DialogShell.tsx';

interface InviteSentDialogProps {
  result: InviteAdminResult | null;
  /** resent: بعد «إعادة إرسال برابط جديد» (يذكر أن الرابط السابق توقف) */
  variant?: 'sent' | 'resent';
  onClose: () => void;
}

async function copyText(text: string, fallbackInput: HTMLInputElement | null): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    if (!fallbackInput) return false;
    fallbackInput.select();
    return document.execCommand('copy');
  }
}

/** تأكيد إرسال الدعوة مع رابطها. الرابط يُعرض هنا مرة واحدة فقط */
export function InviteSentDialog({ result, variant = 'sent', onClose }: InviteSentDialogProps) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  if (!result) return null;
  const { invitation, inviteUrl } = result;
  const strong = <bdi dir="ltr" className="font-semibold text-on-sidebar" />;

  return (
    <DialogShell
      open
      tone="success"
      icon={<MailCheck size={22} strokeWidth={2} />}
      title={variant === 'resent' ? t('admins.sentDialog.resentTitle') : t('admins.sentDialog.title')}
      description={
        <Trans
          i18nKey={invitation.phone ? 'admins.sentDialog.bodyEmailPhone' : 'admins.sentDialog.bodyEmail'}
          values={{ email: invitation.email, phone: invitation.phone }}
          components={{ bdi: strong }}
        />
      }
      onClose={onClose}
      footer={
        <>
          <Button
            variant="primary"
            onClick={async () => {
              if (await copyText(inviteUrl, inputRef.current)) setCopied(true);
            }}
          >
            {copied ? <Check size={16} strokeWidth={2.2} aria-hidden="true" /> : <Copy size={16} strokeWidth={2} aria-hidden="true" />}
            {copied ? t('admins.sentDialog.copied') : t('admins.sentDialog.copy')}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            {t('admins.sentDialog.done')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        {variant === 'resent' && (
          <p className="m-0 inline-flex w-fit items-center gap-2 rounded-md bg-warning-soft px-3 py-1.5 text-[13px] font-medium text-text">
            <Unlink size={14} strokeWidth={2} className="shrink-0 text-warning" aria-hidden="true" />
            {t('admins.sentDialog.previousStopped')}
          </p>
        )}
        <label htmlFor="invite-link" className="sr-only">
          {t('admins.sentDialog.linkLabel')}
        </label>
        <input
          ref={inputRef}
          id="invite-link"
          readOnly
          dir="ltr"
          value={inviteUrl}
          onFocus={(e) => e.currentTarget.select()}
          className="h-11 w-full truncate rounded-md border border-border bg-surface-2 px-3 font-mono text-[13px] text-heading outline-none focus-visible:border-primary"
        />
        <p className="m-0 text-xs/5 text-text-muted">{t('admins.sentDialog.note')}</p>
        <span className="sr-only" aria-live="polite">
          {copied ? t('admins.sentDialog.copied') : ''}
        </span>
      </div>
    </DialogShell>
  );
}
