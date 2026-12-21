import { describe, expect, it } from 'vitest';
import { INITIAL_PROFIT_DRAFT, MOCK_ACTIVE_SHAREHOLDERS } from '../mocks/profits.mock.ts';
import { computePreviewSummary, parseAmountToCents } from './profitMath.ts';

const sum = (values: string[]) => values.reduce((total, v) => total + parseAmountToCents(v)!, 0n);

describe('computePreviewSummary', () => {
  it('مع مساهمين محددين يوزَّع كامل المبلغ عليهم وحدهم', () => {
    const summary = computePreviewSummary(
      { ...INITIAL_PROFIT_DRAFT, scope: 'selected', selectedShareholderIds: ['sh-2', 'sh-5'] },
      MOCK_ACTIVE_SHAREHOLDERS,
    );
    expect(summary.allocatedToSelected).toBe(summary.distributableAmount);
    expect(summary.unselectedSharesAmount).toBe('0.00');
    expect(summary.totalCompanyRemainder).toBe(summary.companyBaseRemainder);
    expect(summary.totalActiveCapitalUsd).toBe('65000.00');
    expect(summary.rows.filter((r) => !r.included).every((r) => r.shareAmount === '0.00')).toBe(true);
  });

  it('مع جميع النشطين يساوي مجموع الحصص المبلغ القابل للتوزيع', () => {
    const summary = computePreviewSummary(INITIAL_PROFIT_DRAFT, MOCK_ACTIVE_SHAREHOLDERS);
    expect(sum(summary.rows.map((r) => r.shareAmount))).toBe(
      parseAmountToCents(summary.distributableAmount),
    );
  });
});
