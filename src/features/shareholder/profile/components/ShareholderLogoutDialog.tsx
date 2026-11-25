import { useEffect } from 'react';
import { LogOut } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/ui';

interface ShareholderLogoutDialogProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/** نافذة تأكيد تسجيل الخروج من بوابة المساهم */
export function ShareholderLogoutDialog({
  open,
  onCancel,
  onConfirm,
}: ShareholderLogoutDialogProps) {
  const { t } = useTranslation();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-(--z-overlay) flex items-center justify-center bg-scrim p-3 backdrop-blur-sm sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="shareholder-logout-title"
        aria-describedby="shareholder-logout-body"
        className="box-border flex max-h-[calc(100dvh-1.5rem)] w-full max-w-md flex-col items-center gap-4 overflow-y-auto rounded-md border border-border bg-surface p-4 text-center text-text shadow-overlay sm:max-h-[calc(100dvh-2rem)] sm:p-6"
      >
        <span
          aria-hidden="true"
          className="inline-flex size-12 items-center justify-center rounded-full bg-surface-2 text-heading"
        >
          <LogOut size={20} strokeWidth={1.75} />
        </span>

        <h2 id="shareholder-logout-title" className="m-0 text-lg/7 font-semibold text-heading">
          {t('shareholderProfile.logoutDialog.title')}
        </h2>

        <p id="shareholder-logout-body" className="m-0 text-sm/5.5 text-text-muted">
          {t('shareholderProfile.logoutDialog.body')}
        </p>

        <div className="mt-1 grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex h-9 cursor-pointer items-center justify-center rounded-sm border border-danger bg-danger px-4 text-sm/5 font-semibold text-on-primary transition-opacity hover:opacity-90"
          >
            {t('shareholderProfile.logoutDialog.confirm')}
          </button>
          <Button variant="secondary" onClick={onCancel} className="w-full justify-center">
            {t('shareholderProfile.logoutDialog.back')}
          </Button>
        </div>
      </div>
    </div>
  );
}
