import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Amount } from '@/ui';
import { adminDetailsPath, auditLogPath, shareholderDetailsPath } from '@/configs/paths';
import { currencyLabel } from '@/utils';
import type { AuditDiffField, AuditLogEntry } from '../types/auditLogs.types.ts';

interface AuditLogDetailDrawerProps {
  entry: AuditLogEntry | null;
  onClose: () => void;
}

function renderDiffCell(field: AuditDiffField, side: 'before' | 'after') {
  const isBefore = side === 'before';
  const textValue = isBefore ? field.before : field.after;
  const moneyAmount = isBefore ? field.money?.beforeAmount : field.money?.afterAmount;
  const pillCls = isBefore
    ? 'inline-flex items-center rounded-full border border-border bg-surface-2/80 px-2.5 py-0.5 text-xs/5 font-medium text-text-muted'
    : 'inline-flex items-center rounded-full bg-success-soft px-2.5 py-0.5 text-xs/5 font-semibold text-success';

  if (field.money && moneyAmount) {
    return (
      <span className={pillCls}>
        <Amount
          value={moneyAmount}
          currency={currencyLabel(field.money.currency)}
          tone={isBefore ? 'neutral' : 'profit'}
          size="sm"
          className={isBefore ? 'text-text-muted' : 'font-semibold'}
        />
      </span>
    );
  }

  if (!textValue) {
    return <span className="text-text-muted">—</span>;
  }

  if (field.isLtr) {
    return (
      <bdi dir="ltr" className={`${pillCls} tabular-nums`}>
        {textValue}
      </bdi>
    );
  }

  return <span className={pillCls}>{textValue}</span>;
}

/**
 * لوح جانبي لتفاصيل عملية في سجل التدقيق (قبل / بعد) — F14
 */
export function AuditLogDetailDrawer({ entry, onClose }: AuditLogDetailDrawerProps) {
  const { t } = useTranslation();

  useEffect(() => {
    if (!entry) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [entry, onClose]);

  if (!entry) return null;

  const targetHref =
    entry.targetKind === 'shareholder' && entry.targetId
      ? shareholderDetailsPath(entry.targetId)
      : entry.targetKind === 'admin' && entry.targetId
        ? adminDetailsPath(entry.targetId)
        : null;

  const drawer = (
    <div
      className="fixed inset-0 z-(--z-overlay) flex justify-start bg-black/45 backdrop-blur-[2px] animate-backdrop-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="audit-detail-title"
        className="rl-drawer-start flex h-dvh w-full max-w-md flex-col border-e border-border bg-surface shadow-overlay"
      >
        {/* الرأس */}
        <header className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex min-w-0 flex-col gap-0.5">
            <h2 id="audit-detail-title" className="m-0 text-base/6 font-semibold text-heading">
              {entry.actionLabel ?? t(`auditLogs.actions.${entry.action}`)}
            </h2>
            <bdi dir="ltr" className="w-fit text-xs/5 text-text-muted tabular-nums">
              {entry.reference} · {entry.occurredAt}
            </bdi>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-transparent bg-transparent text-text-muted transition-colors hover:bg-surface-2 hover:text-heading"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        {/* المحتوى */}
        <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-5 py-5">
          {/* بيانات العملية */}
          <dl className="m-0 grid grid-cols-[minmax(5.5rem,auto)_1fr] gap-x-4 gap-y-3 text-sm/5.5">
            <dt className="text-text-muted">{t('auditLogs.columns.actor')}</dt>
            <dd className="m-0 font-semibold text-heading">{entry.actorName}</dd>

            <dt className="text-text-muted">{t('auditLogs.columns.target')}</dt>
            <dd className="m-0 flex flex-col gap-0.5">
              {targetHref ? (
                <Link
                  to={targetHref}
                  onClick={onClose}
                  className="w-fit font-semibold text-primary-text no-underline hover:underline"
                >
                  {entry.targetIsLtr ? <bdi dir="ltr">{entry.targetLabel}</bdi> : entry.targetLabel}
                </Link>
              ) : (
                <span className="font-semibold text-heading">
                  {entry.targetIsLtr ? <bdi dir="ltr">{entry.targetLabel}</bdi> : entry.targetLabel}
                </span>
              )}
              {entry.targetMeta && (
                <span className="text-xs/4.5 text-text-muted">{entry.targetMeta}</span>
              )}
            </dd>

            <dt className="text-text-muted">{t('auditLogs.drawer.ipAddress')}</dt>
            <dd className="m-0 text-text">
              <bdi dir="ltr" className="tabular-nums">
                {entry.ipAddress}
              </bdi>
            </dd>

            <dt className="text-text-muted">{t('auditLogs.drawer.device')}</dt>
            <dd className="m-0 text-text">
              <bdi dir="ltr">{entry.device}</bdi>
            </dd>
          </dl>

          {/* جدول ما الذي تغيّر */}
          <section className="flex flex-col gap-2.5">
            <h3 className="m-0 text-sm/5.5 font-semibold text-heading">
              {t('auditLogs.drawer.whatChanged')}
            </h3>

            <div className="overflow-x-auto rounded-sm border border-border">
              <table className="w-full border-collapse text-xs/5">
                <thead>
                  <tr className="bg-surface-2 text-text-muted">
                    <th scope="col" className="px-3 py-2 text-start font-medium">
                      {t('auditLogs.drawer.fieldCol')}
                    </th>
                    <th scope="col" className="px-3 py-2 text-start font-medium">
                      {t('auditLogs.drawer.beforeCol')}
                    </th>
                    <th scope="col" className="px-3 py-2 text-start font-medium">
                      {t('auditLogs.drawer.afterCol')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {entry.changes.map((field) => (
                    <tr key={field.key} className="border-t border-border transition-colors even:bg-row-stripe hover:bg-row-hover">
                      <td className="px-3 py-2.5 font-medium whitespace-nowrap text-heading">
                        {t(field.labelKey, { defaultValue: field.key })}
                      </td>
                      <td className="px-3 py-2.5">{renderDiffCell(field, 'before')}</td>
                      <td className="px-3 py-2.5">{renderDiffCell(field, 'after')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <Link
            to={auditLogPath(entry.id)}
            onClick={onClose}
            className="w-fit text-sm font-medium text-primary-text no-underline hover:underline"
          >
            {t('auditLogs.drawer.openFull')}
          </Link>

          <p className="m-0 border-t border-border pt-3 text-xs/5 text-text-muted">
            {t('auditLogs.drawer.readOnlyNote')}
          </p>
        </div>
      </aside>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(drawer, document.body) : drawer;
}
