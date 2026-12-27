import { useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { cx } from '@/ui';
import { Segments } from '@/features/platform';
import { MONTHS, clock, companyCount } from './companyFormat.ts';
import { countTicks, growthBars, type GrowthBar } from './growth.ts';

const RANGES = [['6', '6 أشهر'], ['12', 'سنة'], ['all', 'الكل']] as const;
type Range = (typeof RANGES)[number][0];

/** نمو عدد الشركات بأعمدة شهرية، محسوبًا من تواريخ إنشائها */
export function GrowthTile({ createdAt, generatedAt }: { createdAt: string[]; generatedAt: string }) {
  const [range, setRange] = useState<Range>('12');
  const now = new Date(generatedAt).getTime();
  return (
    <section aria-label="نمو عدد الشركات" className="rl-tile flex min-w-0 flex-col p-4 min-[640px]:px-6">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <div>
          <h2 className="m-0 text-base/6 font-bold text-heading">نمو الشركات</h2>
          <span className="text-[13px]/5 text-text-muted">آخر تحديث اليوم، <bdi dir="ltr">{clock(generatedAt)}</bdi></span>
        </div>
        <div className="flex gap-4 text-[13px]/5 text-text-muted max-[1279px]:order-last max-[1279px]:w-full min-[1280px]:ms-auto">
          <span className="flex items-center gap-1.5"><span aria-hidden="true" className="rl-col-new size-2.5 rounded-[3px]" />شركات جديدة</span>
          <span className="flex items-center gap-1.5"><span aria-hidden="true" className="rl-col size-2.5 rounded-[3px]" />شركات سابقة</span>
        </div>
        <Segments label="مدة المخطط" value={range} options={RANGES} onChange={(next) => setRange(next)} />
      </div>
      <GrowthChart key={range} bars={growthBars(createdAt, now, range === 'all' ? undefined : Number(range))} />
    </section>
  );
}

const monthLabel = (at: number) => MONTHS[new Date(at).getMonth()];
const periodLabel = ({ from, to }: GrowthBar) => {
  const [first, last] = [new Date(from).getFullYear(), new Date(to).getFullYear()];
  if (from === to) return `${monthLabel(to)} ${last}`;
  return `${monthLabel(from)}${first === last ? '' : ` ${first}`} – ${monthLabel(to)} ${last}`;
};

/** الزمن من اليسار إلى اليمين كما في الرسوم المالية */
function GrowthChart({ bars }: { bars: GrowthBar[] }) {
  const [active, setActive] = useState<number | null>(null);
  const last = bars.length - 1;
  const ticks = countTicks(bars[last].total);
  // فراغ فوق أعلى عمود يتسع لرقمه، فلا يصعد فوق عنوان اللوحة
  const top = Math.max(ticks[ticks.length - 1], bars[last].total * 1.18);
  const height = (count: number) => `${(count / top) * 100}%`;
  const centre = (i: number) => ((i + 0.5) / bars.length) * 100;
  const shown = active === null ? null : bars[active];

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setActive(Math.max(0, Math.min(last, Math.floor(((e.clientX - box.left) / box.width) * bars.length))));
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    setActive((i) => Math.max(0, Math.min(last, (i ?? last + 1) + step)));
  };

  return (
    <div dir="ltr" className="mt-5 flex h-38 flex-none gap-3 text-xs text-text-muted">
      <div className="@container flex min-w-0 flex-1 flex-col">
        <div
          role="img"
          aria-label={`نمو عدد الشركات من ${bars[0].total - bars[0].added} قبل ${periodLabel({ ...bars[0], to: bars[0].from })} إلى ${bars[last].total} في ${periodLabel({ ...bars[last], from: bars[last].to })}`}
          tabIndex={0}
          onPointerMove={onPointerMove}
          onPointerLeave={() => setActive(null)}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null)}
          className="relative flex-1 touch-pan-y rounded-sm"
        >
          {ticks.map((tick) => <span key={tick} className={cx('absolute inset-x-0 border-t border-border', tick > 0 && 'border-dashed')} style={{ bottom: height(tick) }} />)}
          <div className="absolute inset-0 flex">
            {bars.map((bar, i) => (
              <span key={bar.to} className={cx('flex h-full flex-1 items-end justify-center transition-opacity duration-200', active !== null && active !== i && 'opacity-45')}>
                {bar.total > 0 && (
                  <span className="rl-col-in flex w-[62%] max-w-9 flex-col gap-0.5" style={{ height: height(bar.total), '--i': i } as CSSProperties}>
                    {bar.added > 0 && <span className="rl-col-new min-h-1 flex-none rounded-t-[5px]" style={{ height: `${(bar.added / bar.total) * 100}%` }} />}
                    {bar.total > bar.added && <span className={cx('rl-col min-h-0 flex-1', bar.added === 0 && 'rounded-t-[5px]')} />}
                  </span>
                )}
              </span>
            ))}
          </div>
          {!shown && (
            <span className="absolute size-0" style={{ left: `${centre(last)}%`, bottom: height(bars[last].total) }}>
              <span aria-hidden="true" className="absolute bottom-1.5 left-0 -translate-x-1/2">
                <span className="rl-pop block rounded-lg bg-primary px-2 py-0.5 text-xs/4.5 font-bold text-white shadow-[0_6px_12px_-6px_var(--primary)]" style={{ '--at': '700ms' } as CSSProperties}>{bars[last].total}</span>
              </span>
            </span>
          )}
          {shown && active !== null && (
            <span
              dir="rtl"
              className="pointer-events-none absolute z-10 flex flex-col rounded-xl border border-border bg-surface px-3.5 py-2 text-[13px]/5 whitespace-nowrap text-text-muted shadow-overlay transition-[left,bottom,translate] duration-150 ease-out motion-reduce:transition-none"
              style={{ left: `${centre(active)}%`, bottom: `calc(${height(shown.total)} + 10px)`, translate: `${-centre(active)}% 0` }}
            >
              <b className="text-[15px] font-bold text-heading">{companyCount(shown.total)}</b>
              <span>{shown.added > 0 ? <><bdi dir="ltr" className="font-semibold text-primary-text">+{shown.added}</bdi> جديدة، </> : 'لا جديد، '}{periodLabel(shown)}</span>
            </span>
          )}
        </div>
        <div aria-hidden="true" className="mt-2 flex h-5">
          {bars.map((bar, i) => (
            <span key={bar.to} className={cx('flex flex-1 justify-center', (last - i) % 2 === 1 && bars.length > 6 && '@max-[520px]:invisible')}>
              <span className={cx('w-0 flex-none', active === i && 'font-semibold text-heading')}><span className="block w-max -translate-x-1/2">{monthLabel(bar.to)}</span></span>
            </span>
          ))}
        </div>
      </div>
      <div aria-hidden="true" className="relative mb-7 w-6 flex-none tabular-nums">
        {ticks.map((tick) => <span key={tick} className="absolute translate-y-1/2" style={{ bottom: height(tick) }}>{tick}</span>)}
      </div>
    </div>
  );
}
