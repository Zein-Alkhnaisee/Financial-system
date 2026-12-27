import type { PlatformCompany, PlatformCompanyStatus } from '../types/companies.types.ts';

const time = (iso: string) => new Date(iso).getTime();

export interface ActivityDay {
  /** YYYY-MM-DD */
  date: string;
  /** null: قبل الإنشاء */
  status: PlatformCompanyStatus | null;
}

export interface CompanyActivity {
  /** أيام التقويم من يوم الإنشاء إلى اليوم، وكلاهما محسوب */
  totalDays: number;
  stoppedDays: number;
  /** آخر الأيام، الأقدم أولًا */
  recent: ActivityDay[];
}

/**
 * حالة كل يوم من عمر الشركة، من تاريخ إنشائها وعمليات إيقافها وتفعيلها. today بصيغة YYYY-MM-DD.
 * المجاميع والأعمدة من العدّ نفسه، فلا يختلف الرقم عن عدد الأعمدة.
 */
export function companyActivity(company: Pick<PlatformCompany, 'createdAt' | 'history' | 'status'>, today: string, window = 30): CompanyActivity {
  const changes = company.history.filter((e) => e.action !== 'created').sort((a, b) => time(a.at) - time(b.at));
  const stops = changes.flatMap((e, i) => (e.statusAfter === 'suspended' ? [[time(e.at), changes[i + 1] ? time(changes[i + 1].at) : Infinity] as const] : []));
  const created = time(company.createdAt);
  const [year, month, day] = today.split('-').map(Number);

  /** back: عدد الأيام قبل اليوم */
  const dayAt = (back: number): ActivityDay => {
    const start = new Date(year, month - 1, day - back);
    const date = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
    // اليوم الجاري بحالته الآن، وما قبله بحالته في معظم اليوم
    if (back === 0) return { date, status: company.status };
    const [from, to] = [Math.max(start.getTime(), created), new Date(year, month - 1, day - back + 1).getTime()];
    if (to <= created) return { date, status: null };
    const stopped = stops.reduce((sum, [a, b]) => sum + Math.max(0, Math.min(b, to) - Math.max(a, from)), 0);
    return { date, status: stopped >= (to - from) / 2 ? 'suspended' : 'active' };
  };

  let totalDays = 0;
  let stoppedDays = 0;
  for (let at = dayAt(0); at.status; at = dayAt(totalDays)) {
    totalDays += 1;
    if (at.status === 'suspended') stoppedDays += 1;
  }
  return { totalDays, stoppedDays, recent: Array.from({ length: window }, (_, i) => dayAt(window - 1 - i)) };
}
