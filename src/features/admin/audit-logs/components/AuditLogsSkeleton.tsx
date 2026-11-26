import { useTranslation } from 'react-i18next';
import { Skeleton } from '@/ui';

const ROWS = [
  { midW: '76%' },
  { midW: '58%' },
  { midW: '84%' },
  { midW: '66%' },
  { midW: '78%' },
  { midW: '60%' },
  { midW: '82%' },
];

/** هيكل تحميل جدول سجل التدقيق (7 صفوف بأعمدة الوقت والمنفّذ والتفاصيل والتغيير) */
export function AuditLogsSkeleton() {
  const { t } = useTranslation();

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={t('auditLogs.loadingLabel')}
      className="flex flex-col divide-y divide-border/60 rounded-md border border-border bg-surface px-4 py-1 shadow-card"
    >
      {ROWS.map((row, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4 py-3.5">
          <div className="flex items-center gap-4">
            <Skeleton width={96} height={11} />
            <Skeleton width={76} height={11} />
          </div>

          <div className="hidden max-w-md flex-1 sm:block">
            <Skeleton width={row.midW} height={11} />
          </div>

          <div className="shrink-0">
            <Skeleton width={72} height={11} />
          </div>
        </div>
      ))}
    </div>
  );
}
