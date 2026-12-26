import { describe, expect, it } from 'vitest';
import { countTicks, growthPoints, smoothPath, timeTicks } from './growth.ts';

const at = (iso: string) => new Date(iso).getTime();

describe('منحنى نمو الشركات', () => {
  it('يعدّ الشركات المنشأة حتى كل لحظة، ومعها السابقة لبداية المدة', () => {
    const points = growthPoints(['2026-01-05T10:00', '2026-03-10T10:00', '2026-03-20T10:00'], at('2026-02-01T00:00'), at('2026-04-01T00:00'), 4);
    expect(points).toHaveLength(5);
    expect(points[0].count).toBe(1);
    expect(points[4]).toEqual({ at: at('2026-04-01T00:00'), count: 3 });
  });

  it('محور العدد يبدأ من الصفر بأعداد صحيحة ويغطي الأكبر', () => {
    expect(countTicks(64)).toEqual([0, 20, 40, 60, 80]);
    expect(countTicks(1)).toEqual([0, 1]);
    expect(countTicks(3)).toEqual([0, 1, 2, 3]);
    for (const max of [0, 5, 7, 9, 11, 23, 48, 99, 101, 640, 1250]) {
      const ticks = countTicks(max);
      expect(ticks.length).toBeLessThanOrEqual(5);
      expect(ticks.every(Number.isInteger)).toBe(true);
      expect(ticks[ticks.length - 1]).toBeGreaterThanOrEqual(max);
    }
  });

  it('محور الزمن: أشهر للمدة الطويلة وأيام للقصيرة، داخل المدة', () => {
    const [from, to] = [at('2025-12-23T09:42'), at('2026-12-23T09:42')];
    const months = timeTicks(from, to);
    expect(months.map((t) => t.label)).toEqual(['يناير', 'مارس', 'مايو', 'يوليو', 'سبتمبر', 'نوفمبر']);
    const days = timeTicks(at('2026-12-01T00:00'), at('2026-12-21T00:00'));
    expect(days).toHaveLength(4);
    expect(days.every((t) => t.at > at('2026-12-01T00:00') && t.at < at('2026-12-21T00:00'))).toBe(true);
  });

  it('المنحنى يمر بالنقاط ولا يهبط بين عددين متساويين', () => {
    const path = smoothPath([[0, 50], [50, 50], [100, 10]]);
    expect(path.startsWith('M0 50')).toBe(true);
    expect(path.endsWith('100 10')).toBe(true);
    // نقاط التحكم للجزء المستوي على الخط نفسه
    expect(path.split('C')[1].split(' ').filter((_, i) => i % 2 === 1).map(Number)).toEqual([50, 50, 50]);
  });
});
