import { useEffect, useRef, useState } from 'react';
import { Bell, Check, Clock, ShieldAlert, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNotifications } from '../hooks/useNotifications.ts';
import type { NotificationKind } from '../types/wallet.types.ts';

const ICON: Record<NotificationKind, { Icon: typeof Bell; box: string }> = {
  profit: { Icon: Sparkles, box: 'bg-success-soft text-success' },
  request: { Icon: Clock, box: 'bg-warning-soft text-warning' },
  delivered: { Icon: Check, box: 'bg-surface-2 text-text-muted' },
  security: { Icon: ShieldAlert, box: 'bg-danger-soft text-danger' },
};

/** جرس الإشعارات في الشريط العلوي: قائمة منسدلة + «تعليم الكل كمقروء» */
export function NotificationsMenu() {
  const { t } = useTranslation();
  const { items, unread, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={unread > 0 ? t('shareholderPortfolio.notifications.labelUnread', { count: unread }) : t('shareholderPortfolio.notifications.label')}
        onClick={() => setOpen((o) => !o)}
        className="relative inline-flex size-9 cursor-pointer items-center justify-center rounded-sm border border-on-sidebar/15 bg-on-sidebar/8 text-on-sidebar transition-colors hover:bg-sidebar-hover focus-visible:outline-on-sidebar aria-expanded:bg-sidebar-hover"
      >
        <Bell size={16} strokeWidth={1.5} aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute -end-1 -top-1 inline-flex min-w-4.5 items-center justify-center rounded-full bg-danger px-1 text-xs/4.5 font-semibold text-on-primary tabular-nums">
            <bdi dir="ltr">{unread}</bdi>
          </span>
        )}
      </button>
      {open && (
        <div
          role="region"
          aria-label={t('shareholderPortfolio.notifications.title')}
          className="z-(--z-dropdown) flex max-h-[calc(100dvh-5rem)] flex-col overflow-hidden rounded-md border border-border bg-surface text-text shadow-overlay max-sm:fixed max-sm:inset-x-4 max-sm:top-16 sm:absolute sm:end-0 sm:top-full sm:mt-2 sm:w-80"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
            <h2 className="m-0 text-sm/5 font-semibold text-heading">{t('shareholderPortfolio.notifications.title')}</h2>
            <button
              type="button"
              disabled={unread === 0}
              onClick={markAllRead}
              className="cursor-pointer border-0 bg-transparent p-0 text-xs/4.5 font-medium text-primary-text hover:underline disabled:cursor-not-allowed disabled:text-text-muted disabled:no-underline"
            >
              {t('shareholderPortfolio.notifications.markAllRead')}
            </button>
          </div>
          {items.length === 0 ? (
            <p className="m-0 px-4 py-6 text-center text-sm/5.5 text-text-muted">{t('shareholderPortfolio.notifications.empty')}</p>
          ) : (
            <ul className="m-0 flex max-h-96 list-none flex-col overflow-y-auto p-0">
              {items.map((n) => {
                const { Icon, box } = ICON[n.kind];
                return (
                  <li key={n.id} data-unread={!n.read} className="flex gap-3 border-b border-border px-4 py-3 last:border-b-0 data-[unread=true]:bg-surface-2">
                    <span aria-hidden="true" className={`inline-flex size-9 shrink-0 items-center justify-center rounded-full ${box}`}>
                      <Icon size={16} strokeWidth={1.5} />
                    </span>
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-sm/5 font-semibold text-heading">{n.title}</span>
                      <span className="text-xs/4.5 text-text-muted">{n.body}</span>
                      <span className="text-xs/4.5 text-text-muted">{n.timeLabel}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
