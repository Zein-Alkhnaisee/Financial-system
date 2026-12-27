/** عمود في الرسم: شهر واحد، أو عدة أشهر متتالية عندما تطول المدة */
export interface GrowthBar {
  /** أول شهر وآخر شهر في العمود (بداية كل منهما) */
  from: number;
  to: number;
  /** عدد الشركات في نهاية العمود */
  total: number;
  /** ما أُنشئ منها خلاله */
  added: number;
}

const MAX_BARS = 12;
const MIN_MONTHS = 6;

/** أعمدة آخر months شهرًا حتى شهر now. دون months: منذ أول شركة، بأشهر مجمّعة كي لا تزيد الأعمدة على 12 */
export function growthBars(createdAt: readonly string[], now: number, months?: number): GrowthBar[] {
  const times = createdAt.map((iso) => new Date(iso).getTime());
  const end = new Date(now);
  const monthStart = (back: number) => new Date(end.getFullYear(), end.getMonth() - back, 1).getTime();
  const first = new Date(Math.min(now, ...times));
  const span = months ?? Math.max(MIN_MONTHS, (end.getFullYear() - first.getFullYear()) * 12 + end.getMonth() - first.getMonth() + 1);
  const size = Math.ceil(span / MAX_BARS);
  const until = (time: number) => times.filter((t) => t < time).length;
  const length = Math.ceil(span / size);
  return Array.from({ length }, (_, i) => {
    const back = (length - 1 - i) * size;
    const total = until(monthStart(back - 1));
    return { from: monthStart(back + size - 1), to: monthStart(back), total, added: total - until(monthStart(back + size - 1)) };
  });
}

/** أرقام المحور من الصفر بخطوات مدوّرة، أربع خطوات على الأكثر */
export function countTicks(max: number): number[] {
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(1, max / 4)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => Number.isInteger(s) && s * 4 >= max) ?? 1;
  return Array.from({ length: Math.max(1, Math.ceil(max / step)) + 1 }, (_, i) => i * step);
}
