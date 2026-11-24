import { Skeleton } from '@/ui';

export function CompanySettingsSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true">
      <Skeleton height={44} />
      <div className="flex flex-col gap-4 rounded-md border border-border bg-surface p-6 shadow-card">
        <Skeleton height={22} width="30%" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Skeleton height={64} />
          <Skeleton height={64} />
        </div>
        <Skeleton height={36} width={140} />
      </div>
      <div className="flex flex-col gap-3 rounded-md border border-border bg-surface p-6 shadow-card">
        <Skeleton height={22} width="24%" />
        <Skeleton height={44} />
        <Skeleton height={44} />
        <Skeleton height={44} />
      </div>
    </div>
  );
}
