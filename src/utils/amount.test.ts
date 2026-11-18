import { normalizeAmountInput, toWesternDigits } from './amount.ts';

describe('amount utils', () => {
  it('يحوّل الأرقام العربية', () => {
    expect(toWesternDigits('١٢٣٤')).toBe('1234');
  });
  it('يطبّع المبلغ بخانتين بدون تقريب', () => {
    expect(normalizeAmountInput('1,500.5')).toBe('1500.50');
    expect(normalizeAmountInput('٧٠٫٥١')).toBe('70.51');
  });
  it('يرفض المبلغ غير الصالح', () => {
    expect(normalizeAmountInput('12.345')).toBeNull();
    expect(normalizeAmountInput('abc')).toBeNull();
  });
});
