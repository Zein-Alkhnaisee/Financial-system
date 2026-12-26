import { Fragment, type ReactNode } from 'react';
import { cx } from '@/ui';
import { PATHS } from '@/configs/paths';
import type { HeaderCrumb } from '@/layouts/DashboardLayout/HeaderActionsContext.tsx';

const ROOT: HeaderCrumb = { label: 'إدارة المنصة', href: `#${PATHS.admin.companies}` };

/**
 * صفحة المنصة: المسار والعنوان والإجراءات ثم المتن.
 * card وaside عمود جانبي من 720px. على الجوال تسبق البطاقة المتن ويليه aside.
 */
export function PlatformPage({ crumbs, title, subtitle, badge, actions, card, aside, children }: {
  crumbs: HeaderCrumb[];
  title: ReactNode;
  subtitle?: ReactNode;
  badge?: ReactNode;
  actions?: ReactNode;
  card?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}) {
  const trail = [ROOT, ...crumbs];
  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pt-2 pb-5 min-[1024px]:pt-3 min-[1024px]:pb-6">
        <div className="min-w-0">
          <nav aria-label="مسار الصفحة" className="mb-1 text-[13px] text-text-muted">
            {trail.map((crumb, i) => (
              <Fragment key={i}>
                {i > 0 && <span aria-hidden="true" className="mx-2 opacity-50">/</span>}
                {crumb.href
                  ? <a href={crumb.href} className="text-inherit no-underline hover:text-primary-text hover:underline">{crumb.label}</a>
                  : <span aria-current={i === trail.length - 1 ? 'page' : undefined}>{crumb.label}</span>}
              </Fragment>
            ))}
          </nav>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <h1 className="m-0 text-[26px] leading-[1.45] font-bold break-words text-heading min-[640px]:text-[32px]">{title}</h1>
            {badge}
          </div>
          {subtitle && <p className="m-0 max-w-[70ch] text-[15px] text-text-muted">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-3 max-[639px]:w-full max-[639px]:[&>button]:flex-1">{actions}</div>}
      </header>
      {card || aside ? (
        <div className="grid animate-page-in items-start gap-4 min-[720px]:grid-cols-[minmax(0,1fr)_300px] min-[720px]:grid-rows-[auto_1fr] min-[1280px]:grid-cols-[minmax(0,1fr)_372px] min-[1280px]:gap-5">
          {card && <div className="max-w-[380px] min-[720px]:col-start-2">{card}</div>}
          <div className="flex min-w-0 flex-col gap-4 min-[720px]:col-start-1 min-[720px]:row-span-2 min-[720px]:row-start-1 min-[1280px]:gap-5">{children}</div>
          {aside && <div className="flex min-w-0 flex-col gap-4 min-[720px]:col-start-2 min-[1280px]:gap-5">{aside}</div>}
        </div>
      ) : (
        <div className="flex animate-page-in flex-col gap-4 min-[1280px]:gap-5">{children}</div>
      )}
    </>
  );
}

/** لوحة بيضاء بعنوان اختياري */
export function Tile({ title, text, action, className, children }: { title?: ReactNode; text?: ReactNode; action?: ReactNode; className?: string; children?: ReactNode }) {
  return (
    <section className={cx('rl-tile box-border p-5 min-[640px]:p-7', className)}>
      {title && (
        <div className={cx('flex flex-wrap items-start justify-between gap-x-4 gap-y-3', !!children && 'mb-5')}>
          <div className="min-w-0">
            <h2 className="m-0 text-lg leading-[1.55] font-bold text-heading">{title}</h2>
            {text && <p className="m-0 text-sm/6 text-text-muted">{text}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** رقم كبير بتسمية فوقه وشرح تحته */
export function Figure({ label, value, hint }: { label: ReactNode; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col">
      <dt className="text-sm text-text-muted">{label}</dt>
      <dd className="m-0 text-[34px] leading-[1.35] font-bold text-heading min-[1280px]:text-[44px] min-[1280px]:leading-[1.3]">{value}</dd>
      {hint && <dd className="m-0 text-[13px] text-text-muted">{hint}</dd>}
    </div>
  );
}

/** بيانات مسمّاة، سطر لكل قيمة */
export function Facts({ rows, className }: { rows: Array<[string, ReactNode]>; className?: string }) {
  return (
    <dl className={cx('m-0 divide-y divide-border', className)}>
      {rows.map(([term, value]) => (
        <div key={term} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-0.5 py-3 first:pt-0 last:pb-0">
          <dt className="text-sm text-text-muted">{term}</dt>
          <dd className="m-0 min-w-0 text-[15px] font-semibold break-words text-heading">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** تصفية بنقرة واحدة. onRoyal: فوق اللوحة الزرقاء */
export function Segments<T extends string>({ label, value, options, onChange, onRoyal = false }: {
  label: string;
  value: T;
  options: ReadonlyArray<readonly [T, string]>;
  onChange: (value: T) => void;
  onRoyal?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className={cx('flex w-fit max-w-full gap-1 overflow-x-auto rounded-sm p-1 [scrollbar-width:none]', onRoyal ? 'bg-[#0B3179]/50' : 'bg-surface-2')}>
      {options.map(([key, text]) => (
        <button
          key={key}
          type="button"
          aria-pressed={key === value}
          onClick={() => onChange(key)}
          className={cx(
            'h-9 flex-none cursor-pointer rounded-[9px] border-0 px-3.5 text-sm font-semibold whitespace-nowrap transition-colors',
            key === value
              ? 'bg-surface text-heading shadow-[0_1px_4px_rgb(11_30_66/0.18)]'
              : cx('bg-transparent', onRoyal ? 'text-(--on-royal) hover:text-white' : 'text-text-muted hover:text-heading'),
          )}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
