import { formatLongDate, hoursLabel, isoToDMY } from './date.ts';

describe('date utils', () => {
  it('التاريخ الطويل بأرقام غربية', () => {
    expect(formatLongDate(new Date(2026, 10, 22))).toBe('الأحد 22 نوفمبر 2026');
  });
  it('تحويل ISO إلى يوم-شهر-سنة', () => {
    expect(isoToDMY('2026-11-21')).toBe('21-11-2026');
  });
  it('صيغة الساعات', () => {
    expect([1, 2, 6, 11].map(hoursLabel)).toEqual(['ساعة', 'ساعتين', '6 ساعات', '11 ساعة']);
  });
});
