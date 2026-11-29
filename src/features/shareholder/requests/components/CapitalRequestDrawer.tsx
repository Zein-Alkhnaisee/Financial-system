import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Check, Clock, Info, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Amount, AnimatedNumber, cx, formatAmount } from '@/ui';
import { CAPITAL_NOTICE_DAYS, canCancelRequest } from '../services/requestsService.ts';
import type { ShareholderRequestItem } from '../types/requests.types.ts';
import { subtractAmounts } from '../utils/moneyMath.ts';

interface CapitalRequestDrawerProps {
  request: ShareholderRequestItem | null;
  totalCapital: string;
  hidden: boolean;
  onClose: () => void;
  onRequestCancel: (request: ShareholderRequestItem) => void;
}

const R = 52;
const C = 2 * Math.PI * R;

/** اللوح الجانبي لتفاصيل طلب سحب رأس المال: عدّاد مهلة الـ 30 يومًا ومسار الخطوات الـ 5 وزر الإلغاء */
export function CapitalRequestDrawer({
  request,
  totalCapital,
  hidden,
  onClose,
  onRequestCancel,
}: CapitalRequestDrawerProps) {
  const { t } = useTranslation();

  useEffect(() => {
    if (!request) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [request, onClose]);

  if (!request) return null;

  const daysRemaining = request.daysRemaining ?? CAPITAL_NOTICE_DAYS;
  const progress = Math.min(1, Math.max(0, daysRemaining / CAPITAL_NOTICE_DAYS));
  const remainingCapital = subtractAmounts(totalCapital, request.amount);
  const cancellable = canCancelRequest(request);

  const isApprovedOrLater =
    request.status === 'approved' || request.status === 'ready' || request.status === 'completed';
  const isReadyOrLater = request.status === 'ready' || request.status === 'completed';
  const isCompleted = request.status === 'completed';

  const timeline: Array<{
    key: string;
    label: string;
    meta?: string;
    state: 'done' | 'active' | 'pending';
  }> = [
    {
      key: 'submitted',
      label: t('shareholderRequests.myRequests.drawer.steps.submitted'),
      meta: request.createdTimeLabel,
      state: 'done',
    },
    {
      key: 'approved',
      label: t('shareholderRequests.myRequests.drawer.steps.approved'),
      meta: request.approvedTimeLabel,
      state: isApprovedOrLater ? 'done' : 'active',
    },
    {
      key: 'grace',
      label: t('shareholderRequests.myRequests.drawer.steps.grace', { days: CAPITAL_NOTICE_DAYS }),
      meta: request.status === 'approved' ? t('shareholderRequests.myRequests.drawer.now') : undefined,
      state: isReadyOrLater ? 'done' : request.status === 'approved' ? 'active' : 'pending',
    },
    {
      key: 'ready',
      label: t('shareholderRequests.myRequests.drawer.steps.ready'),
      meta: request.dueShortLabel,
      state: isCompleted ? 'done' : request.status === 'ready' ? 'active' : 'pending',
    },
    {
      key: 'delivered',
      label: t('shareholderRequests.myRequests.drawer.steps.delivered'),
      state: isCompleted ? 'done' : 'pending',
    },
  ];

  const drawer = (
    <div
      className="fixed inset-0 z-(--z-overlay) flex justify-end bg-scrim backdrop-blur-sm animate-backdrop-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="capital-drawer-title"
        className="rl-drawer-end flex h-dvh w-full max-w-sm flex-col border-s border-border bg-surface text-text shadow-overlay"
      >
        <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <h2 id="capital-drawer-title" className="m-0 text-base/6 font-semibold text-heading">
            {t('shareholderRequests.myRequests.kinds.capital_withdrawal')} ·{' '}
            <bdi dir="ltr" className="tabular-nums">{request.reference}</bdi>
          </h2>
          <button
            type="button"
            aria-label={t('common.close')}
            onClick={onClose}
            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-sm border-0 bg-surface-2 text-text-muted transition-colors hover:text-text"
          >
            <X size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </header>

        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-5 py-6">
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="relative size-32">
              <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
                <circle cx="60" cy="60" r={R} fill="none" strokeWidth="7" className="stroke-capital-soft" />
                <circle
                  cx="60"
                  cy="60"
                  r={R}
                  fill="none"
                  strokeWidth="7"
                  strokeLinecap="round"
                  className="stroke-capital animate-arc-draw"
                  strokeDasharray={C}
                  strokeDashoffset={C * (1 - progress)}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <AnimatedNumber
                  value={daysRemaining}
                  className="text-3xl/9.5 font-semibold text-heading"
                />
                <span className="text-xs/4.5 text-text-muted">
                  {t('shareholderRequests.myRequests.drawer.daysLeft')}
                </span>
              </div>
            </div>

            {request.dueDate && (
              <p className="m-0 text-sm/5 text-text-muted">
                {t('shareholderRequests.myRequests.drawer.receiveSummary', {
                  amount: hidden ? '••••' : `${formatAmount(request.amount).text} ${request.currency}`,
                  date: request.dueDate,
                })}
              </p>
            )}
          </div>

          <div className="flex items-start gap-2.5 rounded-md border border-warning/25 bg-warning-soft px-4 py-3 text-xs/5 text-warning">
            <Info size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p className="m-0">
              {t('shareholderRequests.myRequests.drawer.graceWarning', {
                remaining: hidden ? '••••' : `${formatAmount(remainingCapital).text} ${request.currency}`,
              })}
            </p>
          </div>

          <ol className="m-0 flex list-none flex-col p-0">
            {timeline.map((step, index) => {
              const isLast = index === timeline.length - 1;
              return (
                <li key={step.key} className="relative flex items-start justify-between gap-3 pb-5 last:pb-0">
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className={cx(
                        'absolute start-3 top-6 bottom-0 w-px',
                        step.state === 'done' ? 'bg-success' : 'bg-border',
                      )}
                    />
                  )}
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className={cx(
                        'relative z-10 inline-flex size-6 shrink-0 items-center justify-center rounded-full',
                        step.state === 'done' && 'bg-success text-on-primary',
                        step.state === 'active' && 'bg-capital text-on-primary',
                        step.state === 'pending' && 'border-2 border-border-control bg-surface',
                      )}
                    >
                      {step.state === 'done' && <Check size={13} strokeWidth={2.5} />}
                      {step.state === 'active' && <Clock size={13} strokeWidth={2} />}
                    </span>
                    <span
                      className={cx(
                        'text-sm/5',
                        step.state === 'pending' ? 'text-text-muted' : 'font-semibold text-heading',
                      )}
                    >
                      {step.label}
                    </span>
                  </div>
                  {step.meta && (
                    <bdi dir="ltr" className="shrink-0 text-xs/4.5 text-text-muted tabular-nums">
                      {step.meta}
                    </bdi>
                  )}
                </li>
              );
            })}
          </ol>

          <div className="mt-auto flex items-center justify-between gap-2 rounded-md border border-border bg-surface-2 px-4 py-3 text-xs/4.5 text-text-muted">
            <span>{t('shareholderRequests.myRequests.columns.amount')}</span>
            {hidden ? (
              <bdi dir="ltr">••••</bdi>
            ) : (
              <Amount value={request.amount} currency={request.currency} tone="capital" size="sm" className="font-semibold" />
            )}
          </div>
        </div>

        {cancellable && (
          <footer className="flex flex-col items-center gap-2 border-t border-border px-5 py-4 text-center">
            <span className="text-xs/4.5 text-text-muted">
              {t('shareholderRequests.myRequests.drawer.canCancelNote')}
            </span>
            <button
              type="button"
              onClick={() => onRequestCancel(request)}
              className="cursor-pointer border-0 bg-transparent px-3 py-1.5 text-sm/5 font-semibold text-danger hover:underline"
            >
              {t('shareholderRequests.myRequests.drawer.cancelButton')}
            </button>
          </footer>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(drawer, document.body) : drawer;
}
