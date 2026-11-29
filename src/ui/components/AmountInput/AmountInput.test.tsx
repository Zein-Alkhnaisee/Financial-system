import { describe, expect, it } from 'vitest';
import { normalizeAmount, sanitizeAmountInput } from './AmountInput.tsx';

describe('sanitizeAmountInput', () => {
  it('keeps digits and a single decimal point with max 2 decimals', () => {
    expect(sanitizeAmountInput('10,000.509')).toBe('10000.50');
    expect(sanitizeAmountInput('1.2.3')).toBe('1.23');
    expect(sanitizeAmountInput('abc')).toBe('');
  });

  it('converts Arabic-Indic digits and decimal separator', () => {
    expect(sanitizeAmountInput('١٢٣٫٤٥')).toBe('123.45');
  });
});

describe('normalizeAmount', () => {
  it('pads decimals and strips leading zeros', () => {
    expect(normalizeAmount('1500')).toBe('1500.00');
    expect(normalizeAmount('007.5')).toBe('7.50');
    expect(normalizeAmount('.5')).toBe('0.50');
    expect(normalizeAmount('')).toBe('');
  });
});
