import type { CSSProperties } from 'react';
import type { CompanyStatusEvent } from '../types/companies.types.ts';
import { CompanyStatus } from './CompanyUi.tsx';
import { ACTION_LABELS, clock, longDate } from './companyFormat.ts';

/** عمليات الحالة على خط زمني، الأحدث أولًا. detailed: مع المنفّذ */
export function StatusTimeline({ events, detailed = false }: { events: CompanyStatusEvent[]; detailed?: boolean }) {
  return (
    <ol aria-label="سجل الحالة" className="m-0 flex list-none flex-col p-0">
      {events.map((e, i) => (
        <li key={`${e.at}-${i}`} style={{ '--i': Math.min(i + 3, 9) } as CSSProperties} className="rl-row-in relative rounded-xl py-3 ps-11 pe-3 transition-colors even:bg-(--row-stripe) hover:bg-(--row-hover)">
          {i < events.length - 1 && <span aria-hidden="true" className="absolute start-4.75 top-9 -bottom-3 w-px bg-border-control" />}
          <span aria-hidden="true" className={`absolute start-3 top-4.5 size-4 rounded-full border-4 ${e.statusAfter === 'active' ? 'border-success-soft bg-success' : 'border-danger-soft bg-danger'}`} />
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-0.5">
            <h3 className="m-0 text-[15px] font-bold text-heading">{ACTION_LABELS[e.action]}</h3>
            <time dateTime={e.at} className="text-sm text-text-muted">{longDate(e.at)}، <bdi dir="ltr" className="tabular-nums">{clock(e.at)}</bdi></time>
          </div>
          <p className="m-0 mt-1 max-w-[65ch] text-[15px]/7">{e.reason}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-6 gap-y-1 text-sm text-text-muted">
            <span className="inline-flex items-center gap-2">الحالة بعد الإجراء: <CompanyStatus status={e.statusAfter} /></span>
            {detailed && <span>المنفّذ: <span className="font-semibold text-text">{e.actor}</span></span>}
          </div>
        </li>
      ))}
    </ol>
  );
}
