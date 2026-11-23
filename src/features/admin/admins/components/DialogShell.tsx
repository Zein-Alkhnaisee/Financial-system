import { useEffect, useId, type FormEvent, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cx } from '@/ui/lib/cx';

interface DialogShellProps {
  open: boolean;
  title: ReactNode;
  description?: ReactNode;
  /** أيقونة رأس النافذة داخل دائرة ملوّنة */
  icon?: ReactNode;
  tone?: 'primary' | 'success';
  /** عرض النافذة الأقصى */
  size?: 'md' | 'lg';
  /** يمنع الإغلاق أثناء الإرسال */
  busy?: boolean;
  onClose: () => void;
  /** إن مُرّر تصبح النافذة نموذجًا (form) */
  onSubmit?: () => void;
  footer: ReactNode;
  children: ReactNode;
}

/** أيقونة الرأس فوق الخلفية البنفسجية */
const TONE = {
  primary: 'bg-sidebar-hover text-on-sidebar ring-white/10',
  success: 'bg-white text-success ring-white/40',
};

/** إطار نافذة مشترك: رأس بأيقونة وعنوان ووصف وزر إغلاق، ثم محتوى قابل للتمرير، ثم شريط أزرار ثابت */
export function DialogShell({
  open,
  title,
  description,
  icon,
  tone = 'primary',
  size = 'md',
  busy = false,
  onClose,
  onSubmit,
  footer,
  children,
}: DialogShellProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onClose]);

  if (!open) return null;

  const panelClass = cx(
    'box-border flex max-h-[calc(100dvh-2rem)] w-full flex-col overflow-hidden rounded-xl bg-surface text-text shadow-overlay',
    size === 'lg' ? 'max-w-215' : 'max-w-115',
  );

  const content = (
    <>
      <header className="relative flex items-start gap-4 overflow-hidden bg-sidebar px-6 pt-6 pb-5 text-on-sidebar">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -end-10 -top-16 size-44 rounded-full bg-white/5 blur-2xl"
        />
        {icon && (
          <span
            className={cx('relative inline-flex size-11 shrink-0 items-center justify-center rounded-xl ring-1 backdrop-blur-sm', TONE[tone])}
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
        <div className="relative flex min-w-0 flex-1 flex-col gap-1 pe-8">
          <h2 id={titleId} className="m-0 text-lg/7 font-semibold text-on-sidebar">
            {title}
          </h2>
          {description && (
            <p id={descId} className="m-0 text-[13px]/5.5 text-on-sidebar-muted">
              {description}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          aria-label={t('common.close')}
          className="absolute end-4 top-4 inline-flex size-8 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-on-sidebar-muted transition hover:bg-sidebar-hover hover:text-on-sidebar focus-visible:outline-on-sidebar disabled:cursor-not-allowed disabled:opacity-50"
        >
          <X size={18} strokeWidth={2} aria-hidden="true" />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
      <footer className="flex flex-wrap items-center gap-2 border-t border-border bg-surface-2/50 px-6 py-4">{footer}</footer>
    </>
  );

  const a11y = {
    role: 'dialog' as const,
    'aria-modal': true,
    'aria-labelledby': titleId,
    'aria-describedby': description ? descId : undefined,
    className: panelClass,
  };

  return (
    <div
      className="fixed inset-0 z-(--z-overlay) flex items-center justify-center bg-scrim p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      {onSubmit ? (
        <form
          {...a11y}
          noValidate
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!busy) onSubmit();
          }}
        >
          {content}
        </form>
      ) : (
        <div {...a11y}>{content}</div>
      )}
    </div>
  );
}
