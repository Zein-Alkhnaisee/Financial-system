import { useMemo, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alert, Amount, Button } from '@/ui';
import { AsyncState } from '@/components';
import { PATHS, adminDetailsPath, shareholderDetailsPath } from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import { useCan } from '@/hooks/useCan';
import { useHeaderActions, useHeaderMeta } from '@/layouts/DashboardLayout';
import { currencyLabel } from '@/utils';
import { getAuditLogEntry } from '../services/auditLogsApi.ts';
import type { AuditDiffField } from '../types/auditLogs.types.ts';

const CARD = 'rounded-md border border-border bg-surface p-4 shadow-card sm:p-5';

function Meta({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-xs/5 text-text-muted">{label}</dt>
      <dd className="m-0 text-sm/5.5 font-semibold text-heading">{children}</dd>
    </div>
  );
}

/** قيمة الحقل كسطر «الحقل: القيمة»، بالمبلغ النصي عند وجوده */
function ValueLine({ field, side }: { field: AuditDiffField; side: 'before' | 'after' }) {
  const { t } = useTranslation();
  const amount = side === 'before' ? field.money?.beforeAmount : field.money?.afterAmount;
  const text = side === 'before' ? field.before : field.after;
  return (
    <li className="flex flex-wrap items-baseline gap-x-2 text-[13px]/6">
      <span className="text-text-muted">{t(field.labelKey, { defaultValue: field.key })}:</span>
      {field.money && amount ? (
        <Amount value={amount} currency={currencyLabel(field.money.currency)} tone="neutral" size="sm" animate={false} />
      ) : text ? (
        <bdi dir="ltr" className="font-medium text-heading tabular-nums">{text}</bdi>
      ) : (
        <span className="text-text-muted">—</span>
      )}
    </li>
  );
}

/** 06.01 — تفاصيل حدث تدقيق: بيانات العملية ثم القيم السابقة والمحدّثة (للقراءة فقط) */
export function AuditLogDetailsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const can = useCan();
  const { entryId } = useParams();
  const canView = can(PERM.auditView);

  const query = useQuery({ queryKey: ['admin', 'audit-log', entryId], queryFn: () => getAuditLogEntry(entryId ?? ''), enabled: canView && Boolean(entryId) });
  const entry = query.data ?? undefined;

  useHeaderMeta({
    title: entry
      ? t('auditLogs.detailsPage.title', { reference: entry.reference })
      : t('auditLogs.detailsPage.fallbackTitle'),
    breadcrumb: [
      { label: t('nav.home'), href: `#${PATHS.admin.home}` },
      { label: t('nav.audit-logs'), href: `#${PATHS.admin.auditLogs}` },
      ...(entry ? [{ label: entry.reference }] : []),
    ],
  });

  const actions = useMemo(
    () =>
      canView ? (
        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-full border border-border bg-surface-2 px-3 py-1 text-xs/5 text-text-muted sm:inline-flex">
            <Lock size={13} aria-hidden="true" />
            {t('auditLogs.detailsPage.readOnlyBadge')}
          </span>
          <Button variant="secondary" size="sm" onClick={() => navigate(PATHS.admin.auditLogs)}>
            {t('auditLogs.detailsPage.back')}
          </Button>
        </div>
      ) : null,
    [canView, navigate, t],
  );
  useHeaderActions(actions);

  if (!canView) {
    return (
      <Alert tone="warning" title={t('auditLogs.guardTitle')}>
        {t('auditLogs.guardBody')}
      </Alert>
    );
  }

  const targetHref = entry
    ? entry.targetKind === 'shareholder' && entry.targetId
      ? shareholderDetailsPath(entry.targetId)
      : entry.targetKind === 'admin' && entry.targetId
        ? adminDetailsPath(entry.targetId)
        : null
    : null;

  return (
    <AsyncState
      isLoading={query.isLoading}
      isError={query.isError}
      isEmpty={!entry}
      onRetry={() => void query.refetch()}
      errorTitle={t('auditLogs.error.title')}
      errorMessage={t('auditLogs.error.bodyPrefix')}
      empty={{ title: t('auditLogs.detailsPage.notFound') }}
    >
      {entry && (
        <div className="flex flex-col gap-5">
          <section className={CARD}>
            <dl className="m-0 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <Meta label={t('auditLogs.columns.action')}>{entry.actionLabel ?? t(`auditLogs.actions.${entry.action}`)}</Meta>
              <Meta label={t('auditLogs.columns.actor')}>{entry.actorName}</Meta>
              <Meta label={t('auditLogs.columns.target')}>
                {targetHref ? (
                  <Link to={targetHref} state={{ name: entry.targetLabel }} className="text-primary-text no-underline hover:underline">
                    {entry.targetIsLtr ? <bdi dir="ltr">{entry.targetLabel}</bdi> : entry.targetLabel}
                  </Link>
                ) : entry.targetIsLtr ? (
                  <bdi dir="ltr">{entry.targetLabel}</bdi>
                ) : (
                  entry.targetLabel
                )}
              </Meta>
              <Meta label={t('auditLogs.drawer.ipAddress')}>
                <bdi dir="ltr" className="tabular-nums">{entry.ipAddress}</bdi>
              </Meta>
              <Meta label={t('auditLogs.detailsPage.occurredAt')}>
                <bdi dir="ltr" className="tabular-nums">{entry.occurredAt}</bdi>
              </Meta>
            </dl>
            <p className="m-0 mt-3 text-xs/5 text-text-muted">
              {t('auditLogs.drawer.device')}: <bdi dir="ltr">{entry.device}</bdi>
            </p>
          </section>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <section className={CARD} aria-label={t('auditLogs.detailsPage.after')}>
              <h2 className="m-0 mb-3 text-base/6 font-semibold text-success">{t('auditLogs.detailsPage.after')}</h2>
              <ul className="m-0 flex list-none flex-col gap-1 rounded-sm border border-success/25 bg-success-soft/60 p-3">
                {entry.changes.map((f) => <ValueLine key={f.key} field={f} side="after" />)}
              </ul>
            </section>
            <section className={CARD} aria-label={t('auditLogs.detailsPage.before')}>
              <h2 className="m-0 mb-3 text-base/6 font-semibold text-danger">{t('auditLogs.detailsPage.before')}</h2>
              <ul className="m-0 flex list-none flex-col gap-1 rounded-sm border border-danger/25 bg-danger-soft/60 p-3">
                {entry.changes.map((f) => <ValueLine key={f.key} field={f} side="before" />)}
              </ul>
            </section>
          </div>

          <p className="m-0 text-xs/5 text-text-muted">{t('auditLogs.drawer.readOnlyNote')}</p>
        </div>
      )}
    </AsyncState>
  );
}
