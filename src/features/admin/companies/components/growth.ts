import { MONTHS } from './companyFormat.ts';

const DAY = 86_400_000;

export interface GrowthPoint {
  at: number;
  count: number;
}

/** عدد الشركات المنشأة حتى كل لحظة، في لحظات متساوية التباعد من from إلى to */
export function growthPoints(createdAt: readonly string[], from: number, to: number, steps = 24): GrowthPoint[] {
  const times = createdAt.map((iso) => new Date(iso).getTime());
  return Array.from({ length: steps + 1 }, (_, i) => {
    const at = i === steps ? to : from + ((to - from) * i) / steps;
    return { at, count: times.filter((t) => t <= at).length };
  });
}

/** أرقام المحور من الصفر بخطوات مدوّرة، أربع خطوات على الأكثر */
export function countTicks(max: number): number[] {
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(1, max / 4)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => Number.isInteger(s) && s * 4 >= max) ?? 1;
  return Array.from({ length: Math.max(1, Math.ceil(max / step)) + 1 }, (_, i) => i * step);
}

/** تسميات المحور الزمني: بدايات أشهر، أو أيام للمدة القصيرة */
export function timeTicks(from: number, to: number, limit = 6): Array<{ at: number; label: string }> {
  const span = to - from;
  if (span < 75 * DAY) {
    return Array.from({ length: 4 }, (_, i) => {
      const at = from + (span * (i + 0.5)) / 4;
      const day = new Date(at);
      return { at, label: `${day.getDate()} ${MONTHS[day.getMonth()]}` };
    });
  }
  const ticks: Array<{ at: number; label: string }> = [];
  const month = new Date(from);
  month.setHours(0, 0, 0, 0);
  month.setDate(1);
  for (month.setMonth(month.getMonth() + 1); month.getTime() <= to; month.setMonth(month.getMonth() + 1)) {
    ticks.push({ at: month.getTime(), label: MONTHS[month.getMonth()] });
  }
  const every = Math.ceil(ticks.length / limit);
  return ticks.filter((_, i) => i % every === 0);
}

/** منحنى ناعم يمر بكل النقاط دون أن يتجاوزها صعودًا أو هبوطًا (monotone cubic) */
export function smoothPath(points: ReadonlyArray<readonly [number, number]>): string {
  const slope = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]));
  const tangent = points.map((_, i) => {
    const before = slope[i - 1] ?? slope[i];
    const after = slope[i] ?? slope[i - 1];
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });
  return points.reduce((path, [x, y], i) => {
    if (i === 0) return `M${x} ${y}`;
    const [px, py] = points[i - 1];
    const third = (x - px) / 3;
    return `${path}C${px + third} ${py + tangent[i - 1] * third} ${x - third} ${y - tangent[i] * third} ${x} ${y}`;
  }, '');
}
