import type { CSSProperties } from 'react';
import { useAnimatedInteger } from '@/hooks/useCountUp.ts';
import type { PlatformCompany } from '../types/companies.types.ts';
import { companyActivity } from './activity.ts';
import { dayCount, shortDate } from './companyFormat.ts';

const DAY_TONE = { active: 'rl-day-on', suspended: 'bg-danger', none: 'bg-border' } as const;
const DAY_LABEL = { active: 'نشطة', suspended: 'موقوفة', none: 'قبل الإنشاء' } as const;

/** استمرارية الشركة: حلقة بأيام عملها دون إيقاف منذ الإنشاء، وعمود لكل يوم من آخر 30 يومًا بلون حالته */
export function ActivityPanel({ company, today }: { company: PlatformCompany; today: string }) {
  const { totalDays, stoppedDays, recent } = companyActivity(company, today);
  const activeDays = totalDays - stoppedDays;
  const share = activeDays / totalDays;
  const shown = useAnimatedInteger(activeDays);
  const everStopped = company.history.some((e) => e.action === 'suspended');
  const beforeCreation = recent.some((d) => !d.status);
  return (
    <div className="@container">
      <div className="flex flex-col items-center gap-x-8 gap-y-5 @min-[480px]:flex-row">
        <div className="relative flex size-34 flex-none flex-col items-center justify-center">
          <svg viewBox="0 0 136 136" fill="none" strokeWidth="9" aria-hidden="true" className="absolute inset-0 -rotate-90">
            <defs>
              <linearGradient id="rl-activity" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#7DB0FF" /><stop offset="1" stopColor="#1D4ED8" /></linearGradient>
            </defs>
            <circle cx="68" cy="68" r="61" stroke={share < 1 ? 'var(--danger)' : 'var(--primary-soft)'} />
            {/* فاصل أبيض رفيع بين النشاط والإيقاف */}
            {share < 1 && <circle cx="68" cy="68" r="61" stroke="var(--surface)" strokeWidth="11" pathLength="1" strokeDasharray={`${Math.min(share, 0.97) + 0.012} 1`} strokeDashoffset="0.006" />}
            <circle cx="68" cy="68" r="61" stroke="url(#rl-activity)" pathLength="1" strokeLinecap={share < 1 ? 'butt' : 'round'} strokeDasharray={`${share < 1 ? Math.min(share, 0.97) : 2} 1`} className="rl-ring" />
          </svg>
          <b className="text-[36px]/10 font-bold tabular-nums text-heading">{shown}</b>
          <span className="text-center text-xs/4.5 text-text-muted">أيام العمل<br />منذ الإنشاء</span>
        </div>
        <div className="w-full min-w-0 flex-1">
          <p className="m-0 text-[15px]/6 text-text">
            عمر الشركة على المنصة <b className="font-bold text-heading">{dayCount(totalDays)}</b>
            {everStopped ? <>، ومدة إيقافها <b className="font-bold text-danger">{dayCount(stoppedDays)}</b>.</> : '، دون أي إيقاف.'}
          </p>
          <h3 className="m-0 mt-4 text-sm/5 font-semibold text-heading">آخر {recent.length} يومًا</h3>
          <div role="img" aria-label={`حالة الشركة في آخر ${recent.length} يومًا: موقوفة في ${recent.filter((d) => d.status === 'suspended').length} منها`} dir="ltr" className="mt-2 flex h-11 gap-[3px] @min-[480px]:gap-1">
            {recent.map(({ date, status }, i) => (
              <span key={date} title={`${shortDate(date)} · ${DAY_LABEL[status ?? 'none']}`} className={`rl-day min-w-0 flex-1 rounded-full ${DAY_TONE[status ?? 'none']}`} style={{ '--i': i } as CSSProperties} />
            ))}
          </div>
          <div className="mt-2 flex flex-row-reverse items-center justify-between text-[13px]/5 text-text-muted">
            <bdi dir="ltr">{shortDate(recent[0].date)}</bdi>
            <span>اليوم</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px]/5 text-text-muted">
            <Key tone={DAY_TONE.active} label={DAY_LABEL.active} />
            {everStopped && <Key tone={DAY_TONE.suspended} label={DAY_LABEL.suspended} />}
            {beforeCreation && <Key tone={DAY_TONE.none} label={DAY_LABEL.none} />}
          </div>
        </div>
      </div>
    </div>
  );
}

const Key = ({ tone, label }: { tone: string; label: string }) => (
  <span className="flex items-center gap-1.5"><span aria-hidden="true" className={`h-3 w-1.5 rounded-full ${tone}`} />{label}</span>
);
