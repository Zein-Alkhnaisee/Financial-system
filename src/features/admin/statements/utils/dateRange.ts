import type { DateRange, PeriodPreset } from '../types/statements.types.ts';

const pad = (n: number) => String(n).padStart(2, '0');

/** YYYY-MM-DD بالتوقيت المحلي (دون toISOString حتى لا يتأثر بالمنطقة الزمنية) */
export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function shiftMonths(date: Date, months: number): Date {
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(date.getDate(), lastDay));
  return target;
}

/** الافتراضي: من أول الشهر قبل خمسة أشهر حتى اليوم */
export function defaultRange(today: Date): DateRange {
  const start = shiftMonths(today, -5);
  start.setDate(1);
  return { from: toIsoDate(start), to: toIsoDate(today) };
}

export function presetRange(preset: PeriodPreset, today: Date, joinedAt: string): DateRange {
  const to = toIsoDate(today);
  switch (preset) {
    case 'last30':
      return { from: toIsoDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 30)), to };
    case 'last8Months':
      return { from: toIsoDate(shiftMonths(today, -8)), to };
    case 'thisYear':
      return { from: `${today.getFullYear()}-01-01`, to };
    default:
      return { from: joinedAt, to };
  }
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** تاريخان مكتملان والبداية لا تتجاوز النهاية (المقارنة نصية لأن الصيغة ISO) */
export function isRangeValid({ from, to }: DateRange): boolean {
  return ISO.test(from) && ISO.test(to) && from <= to;
}
