import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Segments } from '@/features/platform';
import { useAnimatedInteger } from '@/hooks/useCountUp.ts';
import { MONTHS, clock, companyCount } from './companyFormat.ts';
import { countTicks, growthPoints, smoothPath, timeTicks, type GrowthPoint } from './growth.ts';

const DAY = 86_400_000;
const RANGES = [['6', '6 أشهر'], ['12', 'سنة'], ['all', 'الكل']] as const;
type Range = (typeof RANGES)[number][0];

const monthsBefore = (time: number, months: number) => {
  const date = new Date(time);
  return date.setMonth(date.getMonth() - months);
};

/** إجمالي الشركات ومنحنى نموها، محسوبًا من تواريخ إنشائها */
export function GrowthTile({ createdAt, generatedAt }: { createdAt: string[]; generatedAt: string }) {
  const times = createdAt.map((iso) => new Date(iso).getTime());
  const now = Math.max(new Date(generatedAt).getTime(), ...times);
  const first = Math.min(...times);
  const [range, setRange] = useState<Range>(first > monthsBefore(now, 6) ? 'all' : '12');
  const from = range === 'all' ? Math.min(first, now - DAY) : monthsBefore(now, Number(range));
  const recent = times.filter((t) => t > now - 30 * DAY).length;
  const total = useAnimatedInteger(createdAt.length);

  return (
    <section aria-label="نمو عدد الشركات" className="rl-royal flex min-w-0 flex-col rounded-md p-5 min-[640px]:px-7 min-[640px]:pt-6">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div>
          <div className="text-[15px] text-(--on-royal)">إجمالي الشركات</div>
          <div className="flex flex-wrap items-center gap-x-5">
            <strong className="text-[72px] leading-[1.1] font-bold tracking-tight min-[1280px]:text-[88px]">{total}</strong>
            <span className="flex flex-col text-sm/6 text-(--on-royal)">
              <span>{recent > 0 ? <><b className="text-[15px] font-bold text-[#7FE5B8]">+{recent}</b> خلال آخر 30 يومًا</> : 'لا شركات جديدة خلال آخر 30 يومًا'}</span>
              <span>آخر تحديث اليوم، <bdi dir="ltr">{clock(generatedAt)}</bdi></span>
            </span>
          </div>
        </div>
        <Segments onRoyal label="مدة المنحنى" value={range} options={RANGES} onChange={(next) => setRange(next)} />
      </div>
      <GrowthChart key={range} points={growthPoints(createdAt, from, now)} />
    </section>
  );
}

const dayLabel = (at: number) => {
  const day = new Date(at);
  return `${day.getDate()} ${MONTHS[day.getMonth()]} ${day.getFullYear()}`;
};

/** الزمن من اليسار إلى اليمين كما في الرسوم المالية. الخطوط في SVG بإحداثيات مئوية، والنصوص HTML فلا تتشوه */
function GrowthChart({ points }: { points: GrowthPoint[] }) {
  const [active, setActive] = useState<number | null>(null);
  const last = points.length - 1;
  const [from, to] = [points[0].at, points[last].at];
  const ticks = countTicks(points[last].count);
  const top = ticks[ticks.length - 1];
  const x = (at: number) => ((at - from) / (to - from)) * 100;
  const y = (count: number) => 100 - (count / top) * 100;
  const line = smoothPath(points.map((p) => [x(p.at), y(p.count)] as const));
  const shown = points[active ?? last];

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setActive(Math.max(0, Math.min(last, Math.round(((e.clientX - box.left) / box.width) * last))));
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    setActive((i) => Math.max(0, Math.min(last, (i ?? last) + step)));
  };

  return (
    <div dir="ltr" className="mt-5 flex min-h-38 flex-1 gap-3 text-xs text-(--on-royal)">
      <div className="flex min-w-0 flex-1 flex-col">
        <div
          role="img"
          aria-label={`نمو عدد الشركات من ${points[0].count} في ${dayLabel(from)} إلى ${points[last].count} في ${dayLabel(to)}`}
          tabIndex={0}
          onPointerMove={onPointerMove}
          onPointerLeave={() => setActive(null)}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null)}
          className="relative flex-1 touch-pan-y rounded-sm"
        >
          {ticks.map((tick) => <span key={tick} className="absolute inset-x-0 h-px bg-white/12" style={{ top: `${y(tick)}%` }} />)}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="rl-reveal absolute inset-0 size-full overflow-visible">
            <defs>
              <linearGradient id="rl-growth" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#8CC2FF" stopOpacity="0.5" />
                <stop offset="1" stopColor="#8CC2FF" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={`${line}L100 100L0 100Z`} fill="url(#rl-growth)" />
          </svg>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="rl-reveal rl-glow absolute inset-0 size-full overflow-visible">
            <path d={line} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {active !== null && <span className="absolute inset-y-0 w-px bg-white/50" style={{ left: `${x(shown.at)}%` }} />}
          <span className="absolute size-0" style={{ left: `${x(shown.at)}%`, top: `${y(shown.count)}%` }}>
            {active === null && <span className="absolute -inset-2 animate-[rl-ping_2.4s_ease-out_infinite] rounded-full motion-reduce:hidden bg-accent" />}
            <span className="absolute -inset-1.75 rounded-full border-[2.5px] border-white bg-accent" />
          </span>
          {active !== null && (
            <span
              dir="rtl"
              className="pointer-events-none absolute z-10 flex flex-col rounded-xl bg-surface px-3.5 py-2 text-[13px]/5 whitespace-nowrap text-text-muted shadow-overlay"
              style={{ left: `${x(shown.at)}%`, top: `calc(${y(shown.count)}% - 16px)`, translate: `${-x(shown.at)}% -100%` }}
            >
              <b className="text-[15px] font-bold text-heading">{companyCount(shown.count)}</b>
              {dayLabel(shown.at)}
            </span>
          )}
        </div>
        <div className="relative mt-2.5 h-5">
          {timeTicks(from, to).map((tick) => (
            <span key={tick.at} className="absolute -translate-x-1/2 whitespace-nowrap first:translate-x-0" style={{ left: `${x(tick.at)}%` }}>{tick.label}</span>
          ))}
        </div>
      </div>
      <div aria-hidden="true" className="relative mb-7.5 w-6 flex-none tabular-nums">
        {ticks.map((tick) => <span key={tick} className="absolute -translate-y-1/2" style={{ top: `${y(tick)}%` }}>{tick}</span>)}
      </div>
    </div>
  );
}
