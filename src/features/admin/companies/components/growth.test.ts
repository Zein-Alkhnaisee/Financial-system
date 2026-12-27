import { describe, expect, it } from 'vitest';
import { countTicks, growthBars } from './growth.ts';

const at = (iso: string) => new Date(iso).getTime();

describe('نمو الشركات', () => {
  it('عمود لكل شهر: الإجمالي في نهايته وما أُنشئ خلاله، مع احتساب ما سبق المدة', () => {
    const bars = growthBars(['2025-01-05T10:00', '2026-02-10T10:00', '2026-02-20T10:00', '2026-04-01T00:00'], at('2026-04-15T09:00'), 6);
    expect(bars).toHaveLength(6);
    expect(bars.map((b) => b.total)).toEqual([1, 1, 1, 3, 3, 4]);
    expect(bars.map((b) => b.added)).toEqual([0, 0, 0, 2, 0, 1]);
    expect(bars[5].from).toBe(at('2026-04-01T00:00'));
  });

  it('منذ البداية: 6 أشهر على الأقل، وتُجمع الأشهر فلا تزيد الأعمدة على 12', () => {
    expect(growthBars(['2026-04-02T10:00'], at('2026-04-15T09:00'))).toHaveLength(6);
    const bars = growthBars(['2024-01-05T10:00', '2026-04-02T10:00'], at('2026-04-15T09:00'));
    expect(bars).toHaveLength(10);
    expect([bars[9].from, bars[9].to]).toEqual([at('2026-02-01T00:00'), at('2026-04-01T00:00')]);
    expect(bars.reduce((sum, b) => sum + b.added, 0)).toBe(2);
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
});
