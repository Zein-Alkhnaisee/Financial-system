import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { ChevronLeft, House } from 'lucide-react';
import { Link } from 'react-router-dom';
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
          <Crumbs trail={trail} />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <h1 className="m-0 text-[26px] leading-[1.45] font-bold break-words text-heading min-[640px]:text-[32px]">{title}</h1>
            {badge}
          </div>
          {subtitle && <p className="m-0 max-w-[70ch] text-[15px] text-text-muted">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-3 max-[639px]:w-full max-[639px]:[&>button]:flex-auto">{actions}</div>}
      </header>
      {card || aside ? (
        <div className="grid items-start gap-4 min-[720px]:grid-cols-[minmax(0,1fr)_300px] min-[720px]:grid-rows-[auto_1fr] min-[1280px]:grid-cols-[minmax(0,1fr)_372px] min-[1280px]:gap-5">
          {card && <div className="rl-stage max-w-[380px] min-[720px]:col-start-2">{card}</div>}
          <div className="rl-stage flex min-w-0 flex-col gap-4 min-[720px]:col-start-1 min-[720px]:row-span-2 min-[720px]:row-start-1 min-[1280px]:gap-5">{children}</div>
          {aside && <div style={{ '--from': '120ms' } as CSSProperties} className="rl-stage flex min-w-0 flex-col gap-4 min-[720px]:col-start-2 min-[1280px]:gap-5">{aside}</div>}
        </div>
      ) : (
        <div className="rl-stage flex flex-col gap-4 min-[1280px]:gap-5">{children}</div>
      )}
    </>
  );
}

/** مسار الصفحة: كل مستوى زر واضح، والحالي مملوء */
function Crumbs({ trail }: { trail: HeaderCrumb[] }) {
  const chip = 'inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold whitespace-nowrap';
  return (
    <nav aria-label="مسار الصفحة" className="mb-3">
      <ol className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0">
        {trail.map((crumb, i) => {
          const last = i === trail.length - 1;
          const content = <>{i === 0 && <House size={15} aria-hidden="true" />}{crumb.label}</>;
          return (
            <li key={`${i}-${crumb.label}`} className="rl-crumb flex items-center gap-1.5" style={{ animationDelay: `${i * 70}ms` }}>
              {i > 0 && <ChevronLeft size={15} aria-hidden="true" className="text-text-muted" />}
              {crumb.href
                ? <Link to={crumb.href.replace(/^#/, '')} className={cx(chip, 'border border-border-control bg-surface text-text no-underline transition-all duration-200 hover:-translate-y-0.5 hover:border-primary hover:bg-primary hover:text-white')}>{content}</Link>
                : <span aria-current={last ? 'page' : undefined} className={cx(chip, last ? 'bg-primary text-white' : 'text-text-muted')}>{content}</span>}
            </li>
          );
        })}
      </ol>
    </nav>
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

/** بيانات مسمّاة، سطر لكل قيمة */
export function Facts({ rows, className }: { rows: Array<[string, ReactNode]>; className?: string }) {
  return (
    <dl className={cx('@container m-0', className)}>
      {rows.map(([term, value]) => (
        <div key={term} className="grid grid-cols-[104px_minmax(0,1fr)] items-baseline gap-x-3 rounded-[10px] px-3 py-3 transition-colors even:bg-(--row-stripe) hover:bg-(--row-hover) @min-[420px]:grid-cols-[180px_minmax(0,1fr)]">
          <dt className="text-sm text-text-muted">{term}</dt>
          <dd className="m-0 min-w-0 text-[15px] font-semibold break-words text-heading">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** تصفية بنقرة واحدة. الخلفية البيضاء تنزلق من الخيار السابق إلى الجديد */
export function Segments<T extends string>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: ReadonlyArray<readonly [T, string]>;
  onChange: (value: T) => void;
}) {
  const thumb = useRef<HTMLSpanElement>(null);
  const last = useRef<{ left: number; width: number } | null>(null);
  useLayoutEffect(() => {
    const el = thumb.current;
    const button = el?.parentElement;
    if (!el || !button) return;
    const now = { left: button.offsetLeft, width: button.offsetWidth };
    const from = last.current;
    last.current = now;
    if (!from || from.left === now.left || !now.width || typeof el.animate !== 'function' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    el.animate(
      [{ left: `${from.left - now.left}px`, width: `${from.width}px` }, { left: '0px', width: `${now.width}px` }],
      { duration: 320, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );
  }, [value]);
  return (
    <div role="group" aria-label={label} className={"relative isolate flex w-fit max-w-full gap-1 overflow-x-auto rounded-sm bg-surface-2 p-1 [scrollbar-width:none]"}>
      {options.map(([key, text]) => (
        <button
          key={key}
          type="button"
          aria-pressed={key === value}
          onClick={() => onChange(key)}
          className={cx(
            'relative h-9 flex-none cursor-pointer rounded-[9px] border-0 px-3.5 text-sm font-semibold whitespace-nowrap transition-colors',
            key === value
              ? 'bg-transparent text-heading'
              : 'bg-transparent text-text-muted hover:text-heading',
          )}
        >
          {key === value && <span ref={thumb} aria-hidden="true" className="absolute inset-y-0 left-0 w-full rounded-[9px] bg-surface shadow-[0_1px_4px_rgb(11_30_66/0.18)]" />}
          <span className="relative z-1">{text}</span>
        </button>
      ))}
    </div>
  );
}
