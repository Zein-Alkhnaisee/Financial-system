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
  tone?: 'primary' | 'success' | 'danger';
  /** لون الرأس: brand بلون الشريط الجانبي، danger أحمر للإجراءات الخطرة */
  headerTone?: 'brand' | 'danger';
  /** alertdialog لنوافذ التأكيد الحساسة */
  role?: 'dialog' | 'alertdialog';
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
/** أحمر ثابت في الوضعين ليبقى النص الأبيض مقروءًا (--danger فاتح في الوضع الداكن) */
const HEADER = {
  brand: {
    bar: 'bg-sidebar text-on-sidebar',
    title: 'text-on-sidebar',
    desc: 'text-on-sidebar-muted',
    close: 'text-on-sidebar-muted hover:bg-sidebar-hover hover:text-on-sidebar focus-visible:outline-on-sidebar',
  },
  danger: {
    bar: 'bg-gradient-to-br from-[#B91C1C] to-[#7F1D1D] text-white',
    title: 'text-white',
    desc: 'text-white/80',
    close: 'text-white/80 hover:bg-white/15 hover:text-white focus-visible:outline-white',
  },
};

const TONE = {
  primary: 'bg-sidebar-hover text-on-sidebar ring-white/10',
  success: 'bg-white text-success ring-white/40',
  danger: 'bg-white text-danger ring-white/40',
};

/** إطار نافذة مشترك: رأس بأيقونة وعنوان ووصف وزر إغلاق، ثم محتوى قابل للتمرير، ثم شريط أزرار ثابت */
export function DialogShell({
  open,
  title,
  description,
  icon,
  tone = 'primary',
  size = 'md',
  role = 'dialog',
  headerTone = 'brand',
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

  const hdr = HEADER[headerTone];
  const panelClass = cx(
    'box-border flex max-h-[calc(100dvh-1.5rem)] w-full flex-col overflow-hidden rounded-xl bg-surface text-text shadow-overlay sm:max-h-[calc(100dvh-2rem)]',
    size === 'lg' ? 'max-w-215' : 'max-w-115',
  );

  const content = (
    <>
      <header className={cx('relative flex shrink-0 items-start gap-3 overflow-hidden px-4 py-4 sm:gap-4 sm:px-6 sm:pt-6 sm:pb-5', hdr.bar)}>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -end-10 -top-16 size-44 rounded-full bg-white/5 blur-2xl"
        />
        {icon && (
          <span
            className={cx('relative inline-flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 backdrop-blur-sm sm:size-11', TONE[tone])}
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
        <div className="relative flex min-w-0 flex-1 flex-col gap-0.5 pe-8 sm:gap-1">
          <h2 id={titleId} className={cx('m-0 text-base/6 font-semibold sm:text-lg/7', hdr.title)}>
            {title}
          </h2>
          {description && (
            <p id={descId} className={cx('m-0 text-xs/5 sm:text-[13px]/5.5', hdr.desc)}>
              {description}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          aria-label={t('common.close')}
          className={cx('absolute end-3.5 top-3.5 inline-flex size-8 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent transition disabled:cursor-not-allowed disabled:opacity-50 sm:end-4 sm:top-4', hdr.close)}
        >
          <X size={18} strokeWidth={2} aria-hidden="true" />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">{children}</div>
      <footer className="flex shrink-0 flex-wrap items-center gap-2 border-t border-border bg-surface-2/50 px-4 py-3 max-sm:[&>*]:flex-1 max-sm:[&>*]:justify-center max-sm:[&>button]:h-10 sm:px-6 sm:py-4">{footer}</footer>
    </>
  );

  const a11y = {
    role,
    'aria-modal': true,
    'aria-labelledby': titleId,
    'aria-describedby': description ? descId : undefined,
    className: panelClass,
  };

  return (
    <div
      className="fixed inset-0 z-(--z-overlay) flex items-center justify-center bg-scrim p-3 sm:p-4"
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
