import { RefreshCw, UserCog, Users } from 'lucide-react';
import { useAnimatedInteger } from '@/hooks/useCountUp.ts';
import type { PlatformCompany } from '../types/companies.types.ts';
import { clock, shortDate } from './companyFormat.ts';
import { StatTile } from './StatTile.tsx';

/** قبل أول عدّ من الخادم */
const NOT_YET = <span className="text-[15px] font-semibold">لم يُحسب بعد</span>;

/** عددا المساهمين والأدمن ووقت آخر عدّ لهما */
export function CompanyFigures({ company, today }: { company: PlatformCompany; today: string }) {
  const { shareholdersCount, adminsCount, updatedAt } = company;
  const shareholders = useAnimatedInteger(shareholdersCount ?? 0);
  const admins = useAnimatedInteger(adminsCount ?? 0);
  return (
    <div className="@container">
      <dl aria-label="أرقام الشركة" className="rl-stage m-0 grid gap-3 @min-[340px]:grid-cols-2 @min-[560px]:grid-cols-3 @min-[560px]:gap-4">
        <StatTile compact featured icon={Users} tone="var(--accent)" label="المساهمون" value={shareholdersCount === null ? NOT_YET : shareholders} className="@min-[340px]:col-span-2 @min-[560px]:col-span-1" />
        <StatTile compact icon={UserCog} tone="var(--primary)" label="الأدمن" value={adminsCount === null ? NOT_YET : admins} />
        <StatTile
          compact
          icon={RefreshCw}
          tone="var(--primary)"
          label="آخر تحديث"
          value={updatedAt ? <bdi dir="ltr">{clock(updatedAt)}</bdi> : NOT_YET}
          hint={updatedAt && (updatedAt.slice(0, 10) === today ? 'اليوم' : <bdi dir="ltr">{shortDate(updatedAt)}</bdi>)}
        />
      </dl>
    </div>
  );
}
