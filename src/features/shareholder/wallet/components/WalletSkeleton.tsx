import { Skeleton } from '@/ui';

/** هيكل تحميل شاشة المحفظة: لوحة الرصيد العلوية + ثلاث بطاقات متجاوبة */
export function WalletSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col">
      <div className="bg-sidebar pb-16 pt-8">
        <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-4">
            <Skeleton height={18} width="35%" className="bg-on-sidebar/15" />
            <Skeleton height={44} width="50%" className="bg-on-sidebar/15" />
            <div className="flex flex-wrap gap-3">
              <Skeleton height={64} width={144} className="rounded-md bg-on-sidebar/15" />
              <Skeleton height={64} width={144} className="rounded-md bg-on-sidebar/15" />
              <Skeleton height={64} width={144} className="rounded-md bg-on-sidebar/15" />
            </div>
          </div>
          <Skeleton height={180} width={180} className="mx-auto shrink-0 rounded-full bg-on-sidebar/15 lg:mx-0" />
        </div>
      </div>
      <div className="mx-auto -mt-8 grid w-full max-w-[1200px] grid-cols-1 gap-4 px-4 pb-8 sm:px-6 lg:-mt-10 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex flex-col gap-4 rounded-md border border-border bg-surface p-6 shadow-card">
            <Skeleton height={20} width="45%" />
            <Skeleton height={36} width="65%" />
            <Skeleton height={40} />
          </div>
        ))}
      </div>
    </div>
  );
}
