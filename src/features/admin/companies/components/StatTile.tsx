import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cx } from '@/ui';

/**
 * أيقونة داخل حلقة تمتلئ بقدر الحصة، وبجانبها الرقم وشرحه.
 * featured: السطح الأزرق للبطاقة الأبرز. compact: لعمود ضيق، ومقاسه من عرض الحاوية.
 */
export function StatTile({ icon: Icon, tone, label, value, share = 1, hint, featured, compact, className }: {
  icon: LucideIcon;
  tone: string;
  label: string;
  value: ReactNode;
  share?: number;
  hint?: ReactNode;
  featured?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      data-greet={featured || undefined}
      className={cx(
        'rl-tile rl-lift flex min-w-0 items-center py-5',
        compact ? 'gap-3 px-4 @min-[560px]:gap-3.5 @min-[560px]:px-5' : 'gap-4 px-5 min-[1280px]:px-6 min-[640px]:max-[1023px]:gap-3 min-[640px]:max-[1023px]:px-4',
        featured && 'rl-featured rl-sheen',
        className,
      )}
      style={{ color: tone }}
    >
      <span aria-hidden="true" className={cx('relative inline-flex flex-none items-center justify-center', compact ? 'size-11 @min-[560px]:size-14' : 'size-14 min-[1280px]:size-15')}>
        <svg viewBox="0 0 52 52" fill="none" stroke="currentColor" strokeWidth="4" className="rl-dial absolute inset-0 -rotate-90">
          <circle cx="26" cy="26" r="23.5" strokeOpacity="0.14" />
          <circle cx="26" cy="26" r="23.5" pathLength="1" strokeLinecap="round" strokeDasharray={`${share} 1`} className="rl-ring" />
        </svg>
        <Icon size={compact ? 20 : 22} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <dt className={cx('text-sm/5.5', featured ? 'text-white/90' : 'text-text-muted')}>{label}</dt>
        <div className={cx('flex flex-wrap items-baseline', compact ? 'gap-x-1.5' : 'gap-x-2.5 min-[640px]:max-[1279px]:flex-col min-[640px]:max-[1279px]:items-start')}>
          <dd className={cx('m-0 font-bold tabular-nums', compact ? 'text-[28px]/10' : 'text-[32px]/10', featured ? 'text-white' : 'text-heading')}>{value}</dd>
          {hint && <dd className={cx('m-0 text-[13px]/5', !compact && 'min-[1024px]:max-[1279px]:text-xs/5 min-[1024px]:whitespace-nowrap', featured ? 'text-white/90' : 'text-text-muted')}>{hint}</dd>}
        </div>
      </div>
    </div>
  );
}
