import { Skeleton } from '@/ui';

export function CapitalAnalysisSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex flex-col gap-3 rounded-md border border-border bg-surface px-6 py-4 shadow-card">
            <Skeleton height={16} width="55%" />
            <Skeleton height={34} width="75%" />
            <Skeleton height={14} width="45%" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <div className="flex flex-col items-center gap-5 rounded-md border border-border bg-surface p-6 shadow-card">
          <div className="flex w-full flex-col gap-2">
            <Skeleton height={22} width="50%" />
            <Skeleton height={14} width="70%" />
          </div>
          <Skeleton height={196} width={196} className="rounded-full" />
          <div className="flex w-full flex-col gap-2.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} height={18} />
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-md border border-border bg-surface p-6 shadow-card">
          <Skeleton height={22} width="42%" />
          <Skeleton height={14} width="22%" />
          <div className="mt-2 flex flex-col gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} height={44} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
