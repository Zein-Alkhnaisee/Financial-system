import { useTranslation } from 'react-i18next';
import { Skeleton } from '@/ui';

const ROWS = [
  { nameW: 96, emailW: 132, permW: '82%' },
  { nameW: 84, emailW: 120, permW: '62%' },
  { nameW: 104, emailW: 140, permW: '74%' },
  { nameW: 88, emailW: 126, permW: '52%' },
];

/** هيكل تحميل قائمة الأدمن (4 صفوف بصورة دائرية ونصين وشريط صلاحيات وشارة) */
export function AdminsListSkeleton() {
  const { t } = useTranslation();

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={t('admins.loadingLabel')}
      className="flex flex-col divide-y divide-border/60"
    >
      {ROWS.map((row, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4 py-3.5 first:pt-1 last:pb-1">
          <div className="flex min-w-0 items-center gap-3">
            <Skeleton width={36} height={36} radius="9999px" />
            <div className="flex flex-col gap-2">
              <Skeleton width={row.nameW} height={11} />
              <Skeleton width={row.emailW} height={9} />
            </div>
          </div>

          <div className="hidden max-w-64 flex-1 sm:block">
            <Skeleton width={row.permW} height={11} />
          </div>

          <div className="shrink-0">
            <Skeleton width={52} height={22} radius="9999px" />
          </div>
        </div>
      ))}
    </div>
  );
}
