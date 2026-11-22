import { Skeleton } from '@/design-system';
import { PANEL, PANEL_HEAD, PANEL_LINK, PANEL_TITLE } from './panelStyles.ts';

function SkeletonPanel({ title, link }: { title: string; link: string }) {
  return (
    <section className={PANEL} aria-hidden="true">
      <header className={PANEL_HEAD}>
        <h2 className={PANEL_TITLE}>{title}</h2>
        <span className={PANEL_LINK}>{link}</span>
      </header>
      <div className="flex flex-col gap-4 px-6 pt-4 pb-6">
        {[100, 78, 92, 70, 85].map((w, i) => <Skeleton key={i} width={`${w}%`} height={12} />)}
      </div>
    </section>
  );
}

/** هيكل التحميل: أربع بطاقات ولوحتان، بنفس شبكة الحالة المعبّأة حتى لا تقفز الصفحة */
export function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="جارٍ التحميل">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex min-h-[82px] flex-col gap-3 rounded-[var(--radius-md)] border border-border bg-surface px-6 py-4 shadow-[var(--shadow-card)]">
            <Skeleton width="45%" height={12} />
            <Skeleton width="70%" height={24} />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
        <SkeletonPanel title="آخر الإيداعات" link="عرض الكل" />
        <SkeletonPanel title="آخر العمليات" link="سجل التدقيق" />
      </div>
    </div>
  );
}