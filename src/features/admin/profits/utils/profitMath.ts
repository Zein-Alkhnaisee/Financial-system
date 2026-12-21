import { toWesternDigits } from '@/utils/amount';
import type {
  ActiveShareholderCapital,
  DistributionPreviewSummary,
  ExchangeRates,
  ProfitDistributionDraft,
  ShareholderPreviewRow,
} from '../types/profits.types.ts';

/**
 * يحوّل نص مبلغ مثل "20000.00" إلى سنتات بصيغة BigInt دون أي حساب عشري عائم (Float).
 */
export function parseAmountToCents(input: string): bigint | null {
  const cleaned = toWesternDigits(input).replace(/[,٬\s]/g, '').replace('٫', '.').trim();
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return null;
  const [intPart = '0', decPart = ''] = cleaned.split('.');
  const paddedDec = decPart.padEnd(2, '0').slice(0, 2);
  return BigInt(intPart) * 100n + BigInt(paddedDec);
}

/**
 * يحوّل سعر صرف نصي (حتى 4 خانات عشرية مثل "1.08") إلى عدد صحيح مضروب بـ 10000.
 */
export function parseRateToScale4(input: string): bigint {
  const cleaned = toWesternDigits(input).replace(/[,٬\s]/g, '').replace('٫', '.').trim();
  if (!/^\d+(\.\d{0,4})?$/.test(cleaned)) return 0n;
  const [intPart = '0', decPart = ''] = cleaned.split('.');
  const paddedDec = decPart.padEnd(4, '0').slice(0, 4);
  return BigInt(intPart) * 10000n + BigInt(paddedDec);
}

/**
 * يحوّل نسبة مئوية نصية (مثل "40" أو "37.5") إلى نقاط أساس من 10000 (40% = 4000n).
 */
export function parsePercentToBasisPoints(input: string): bigint | null {
  const cleaned = toWesternDigits(input).replace(/[,٬\s%]/g, '').replace('٫', '.').trim();
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return null;
  const [intPart = '0', decPart = ''] = cleaned.split('.');
  const paddedDec = decPart.padEnd(2, '0').slice(0, 2);
  const bp = BigInt(intPart) * 100n + BigInt(paddedDec);
  if (bp < 0n || bp > 10000n) return null;
  return bp;
}

/**
 * يحوّل السنتات (BigInt) إلى نص مبلغ بخانتين عشريتين مثل "8000.00".
 */
export function centsToAmountString(cents: bigint): string {
  const safe = cents < 0n ? 0n : cents;
  const intPart = safe / 100n;
  const decPart = (safe % 100n).toString().padStart(2, '0');
  return `${intPart.toString()}.${decPart}`;
}

export interface DistributionBreakdown {
  externalAmount: string;
  percentDisplay: string;
  distributableAmount: string;
  companyRemainder: string;
}

/**
 * يحسب المبلغ القابل للتوزيع وما يبقى للشركة كنصوص مالية دقيقة.
 */
export function computeDistributionBreakdown(externalProfit: string, distributionPercent: string): DistributionBreakdown {
  const totalCents = parseAmountToCents(externalProfit) ?? 0n;
  const bp = parsePercentToBasisPoints(distributionPercent) ?? 0n;
  const distributableCents = (totalCents * bp) / 10000n;
  const remainderCents = totalCents >= distributableCents ? totalCents - distributableCents : 0n;

  const cleanedPercent = toWesternDigits(distributionPercent).replace(/[,٬\s%]/g, '').replace('٫', '.').trim();
  const percentDisplay = bp > 0n && cleanedPercent ? cleanedPercent : '0';

  return {
    externalAmount: centsToAmountString(totalCents),
    percentDisplay,
    distributableAmount: centsToAmountString(distributableCents),
    companyRemainder: centsToAmountString(remainderCents),
  };
}

/**
 * يحسب رأس مال المساهم المعتمد بالدولار (بصيغة سنتات BigInt) وفق أسعار الصرف المدخلة.
 */
export function computeShareholderCapitalCents(
  shareholder: ActiveShareholderCapital,
  exchangeRates: ExchangeRates,
): bigint {
  const eurRate = parseRateToScale4(exchangeRates.EUR);
  const goldRate = parseRateToScale4(exchangeRates.GOLD);

  let totalUsdCents = 0n;
  for (const b of shareholder.balances) {
    const amountCents = parseAmountToCents(b.amount) ?? 0n;
    if (b.currency === 'USD') {
      totalUsdCents += amountCents;
    } else if (b.currency === 'EUR') {
      totalUsdCents += (amountCents * eurRate + 5000n) / 10000n;
    } else if (b.currency === 'GOLD') {
      totalUsdCents += (amountCents * goldRate + 5000n) / 10000n;
    }
  }
  return totalUsdCents;
}

/**
 * ينسّق نسبة المساهم من إجمالي رأس مال النشطين بـ 4 خانات عشرية مثل "32.0944%".
 */
function formatRatioPercent4(capitalCents: bigint, totalCapitalCents: bigint): string {
  if (totalCapitalCents <= 0n) return '0.0000%';
  const scaled = (capitalCents * 1_000_000n + totalCapitalCents / 2n) / totalCapitalCents;
  const intPart = scaled / 10000n;
  const decPart = (scaled % 10000n).toString().padStart(4, '0');
  return `${intPart.toString()}.${decPart}%`;
}

/**
 * يحسب جدول المعاينة الكامل وتوزيع سنتات الكسور بطريقة الأكبر كسرًا أولًا (Largest Remainder).
 */
export function computePreviewSummary(
  draft: ProfitDistributionDraft,
  shareholders: ActiveShareholderCapital[],
): DistributionPreviewSummary {
  const breakdown = computeDistributionBreakdown(draft.externalProfit, draft.distributionPercent);
  const distributableCents = parseAmountToCents(breakdown.distributableAmount) ?? 0n;
  const baseRemainderCents = parseAmountToCents(breakdown.companyRemainder) ?? 0n;

  const capitals = shareholders.map((sh) => computeShareholderCapitalCents(sh, draft.exchangeRates));
  const selectedSet =
    draft.scope === 'all_active'
      ? new Set(shareholders.map((sh) => sh.id))
      : new Set(draft.selectedShareholderIds);
  // مع «مساهمين محددين» يوزَّع كامل المبلغ عليهم وحدهم (Figma 03.02)
  const weights = capitals.map((c, i) => (selectedSet.has(shareholders[i].id) ? c : 0n));
  const totalActiveCapitalCents = weights.reduce((acc, c) => acc + c, 0n);

  const floorShares: bigint[] = [];
  const remainders: { index: number; rem: bigint }[] = [];
  let sumFloor = 0n;

  for (let i = 0; i < shareholders.length; i += 1) {
    const cap = weights[i];
    if (totalActiveCapitalCents > 0n) {
      const product = cap * distributableCents;
      const fl = product / totalActiveCapitalCents;
      const rem = product % totalActiveCapitalCents;
      floorShares.push(fl);
      remainders.push({ index: i, rem });
      sumFloor += fl;
    } else {
      floorShares.push(0n);
      remainders.push({ index: i, rem: 0n });
    }
  }

  const leftoverCents =
    totalActiveCapitalCents > 0n && distributableCents > sumFloor ? distributableCents - sumFloor : 0n;

  const sortedRemainders = [...remainders].sort((a, b) => {
    if (b.rem > a.rem) return 1;
    if (b.rem < a.rem) return -1;
    return a.index - b.index;
  });

  const extraCentIndices = new Set<number>();
  const extraCount = Number(leftoverCents);
  for (let k = 0; k < extraCount && k < sortedRemainders.length; k += 1) {
    if (sortedRemainders[k].rem > 0n) {
      extraCentIndices.add(sortedRemainders[k].index);
    }
  }

  let allocatedCents = 0n;
  let unselectedCents = 0n;

  const rows: ShareholderPreviewRow[] = shareholders.map((sh, i) => {
    const extraCent = extraCentIndices.has(i);
    const shareCents = floorShares[i] + (extraCent ? 1n : 0n);
    const included = selectedSet.has(sh.id);

    if (included) {
      allocatedCents += shareCents;
    } else {
      unselectedCents += shareCents;
    }

    const hasNonUsdBalance = sh.balances.some((b) => b.currency !== 'USD');
    const customNote = draft.customNotes[sh.id]?.trim() || null;

    return {
      shareholder: sh,
      capitalUsd: centsToAmountString(capitals[i]),
      hasNonUsdBalance,
      ratioPercentText: formatRatioPercent4(weights[i], totalActiveCapitalCents),
      shareAmount: centsToAmountString(shareCents),
      extraCent,
      included,
      customNote,
    };
  });

  const selectedCount = rows.filter((r) => r.included).length;
  const unselectedCount = rows.length - selectedCount;

  return {
    externalAmount: breakdown.externalAmount,
    percentDisplay: breakdown.percentDisplay,
    distributableAmount: breakdown.distributableAmount,
    companyBaseRemainder: breakdown.companyRemainder,
    allocatedToSelected: centsToAmountString(allocatedCents),
    unselectedSharesAmount: centsToAmountString(unselectedCents),
    totalCompanyRemainder: centsToAmountString(baseRemainderCents + unselectedCents),
    totalActiveCapitalUsd: centsToAmountString(totalActiveCapitalCents),
    remainderPoolDistributed: centsToAmountString(leftoverCents),
    selectedCount,
    unselectedCount,
    activeCount: rows.length,
    rows,
  };
}
