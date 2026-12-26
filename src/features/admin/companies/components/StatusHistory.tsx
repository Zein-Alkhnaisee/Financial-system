import type { CompanyStatusEvent, PlatformCompany } from '../types/companies.types.ts';
import { CompanyStatus } from './CompanyUi.tsx';
import { ACTION_LABELS, clock, longDate, shortDate } from './companyFormat.ts';

const time = (iso: string) => new Date(iso).getTime();

/** مدد النشاط والإيقاف منذ الإنشاء حتى today على شريط واحد، من اليسار إلى اليمين */
export function StatusStrip({ company, today }: { company: PlatformCompany; today: string }) {
  const changes = company.history.filter((e) => e.action !== 'created').reverse();
  const periods = [{ status: 'active', at: company.createdAt }, ...changes.map((e) => ({ status: e.statusAfter, at: e.at }))];
  const end = Math.max(time(today), ...periods.map((p) => time(p.at)));
  const total = Math.max(1, end - time(company.createdAt));
  return (
    <div dir="ltr" className="text-[13px] text-text-muted">
      <div role="img" aria-label={`مدد نشاط الشركة وإيقافها منذ ${longDate(company.createdAt)}`} className="flex h-2 gap-0.5">
        {periods.map((p, i) => (
          <span
            key={p.at}
            className={`min-w-1.5 rounded-full ${p.status === 'active' ? 'bg-primary' : 'bg-danger'}`}
            style={{ flexGrow: ((periods[i + 1] ? time(periods[i + 1].at) : end) - time(p.at)) / total }}
          />
        ))}
      </div>
      <div dir="rtl" className="mt-2 flex flex-row-reverse flex-wrap items-center justify-between gap-x-4">
        <span>أُنشئت <bdi dir="ltr">{shortDate(company.createdAt)}</bdi></span>
        {changes.length > 0 && (
          <span className="flex items-center gap-4">
            <span className="flex items-center gap-1.5"><span aria-hidden="true" className="h-2 w-3.5 rounded-full bg-primary" />نشطة</span>
            <span className="flex items-center gap-1.5"><span aria-hidden="true" className="h-2 w-3.5 rounded-full bg-danger" />موقوفة</span>
          </span>
        )}
        <span>اليوم</span>
      </div>
    </div>
  );
}

/** عمليات الحالة على خط زمني، الأحدث أولًا. detailed: مع المنفّذ */
export function StatusTimeline({ events, detailed = false }: { events: CompanyStatusEvent[]; detailed?: boolean }) {
  return (
    <ol aria-label="سجل الحالة" className="m-0 flex list-none flex-col p-0">
      {events.map((e, i) => (
        <li key={`${e.at}-${i}`} className="relative ps-8 pb-7 last:pb-0">
          {i < events.length - 1 && <span aria-hidden="true" className="absolute start-1.75 top-6 bottom-0 w-px bg-border-control" />}
          <span aria-hidden="true" className={`absolute start-0 top-1.5 size-4 rounded-full border-4 ${e.statusAfter === 'active' ? 'border-success-soft bg-success' : 'border-danger-soft bg-danger'}`} />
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
