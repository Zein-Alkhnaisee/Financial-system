import type { Currency } from '@/types/money';
import type {
  CapitalAnalysisSummary,
  CapitalDonutSlice,
  CapitalShareholderRow,
  RawCapitalEntry,
} from '../types/capitalAnalysis.types.ts';

const TOP_CHART_COUNT = 5;

/**
 * يحوّل مبلغًا نصيًا بخانتين عشريتين (مثل "60000.00") إلى أصغر وحدة (سنتات/أجزاء من مئة) باستخدام BigInt.
 */
export function toMinorUnits(value: string): bigint {
  const cleaned = value.trim().replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return 0n;
  const [intPart = '0', decPart = ''] = cleaned.split('.');
  return BigInt(intPart) * 100n + BigInt(decPart.padEnd(2, '0').slice(0, 2));
}

/**
 * يحوّل أصغر وحدة (BigInt) إلى مبلغ نصي بخانتين عشريتين مثل "60000.00".
 */
export function fromMinorUnits(minor: bigint): string {
  const safe = minor < 0n ? 0n : minor;
  const intPart = safe / 100n;
  const decPart = (safe % 100n).toString().padStart(2, '0');
  return `${intPart.toString()}.${decPart}`;
}

/**
 * يحسب نقاط الأساس (0..10000، حيث 10000 = 100.00%) بتقريب نصف-أعلى عبر BigInt دون أي أعداد عشرية عائمة.
 */
export function computeShareBasisPoints(part: bigint, total: bigint): bigint {
  if (total <= 0n || part <= 0n) return 0n;
  return (part * 10000n + total / 2n) / total;
}

/**
 * ينسّق نقاط الأساس (مثل 2880n) إلى نسبة مئوية نصية مثل "28.80%".
 */
export function formatBasisPoints(bp: bigint): string {
  const safe = bp < 0n ? 0n : bp;
  const intPart = safe / 100n;
  const decPart = (safe % 100n).toString().padStart(2, '0');
  return `${intPart.toString()}.${decPart}%`;
}

/**
 * يبني ملخص تحليل رؤوس الأموال لعملة واحدة فقط (دون أي تحويل أو جمع بين العملات).
 */
export function computeCapitalAnalysis(
  currency: Currency,
  entries: readonly RawCapitalEntry[],
): CapitalAnalysisSummary {
  const weighted = entries
    .map((entry) => ({ entry, minor: toMinorUnits(entry.capital) }))
    .filter((item) => item.minor > 0n)
    .sort((a, b) => {
      if (b.minor > a.minor) return 1;
      if (b.minor < a.minor) return -1;
      return a.entry.accountNumber.localeCompare(b.entry.accountNumber);
    });

  const totalMinor = weighted.reduce((acc, item) => acc + item.minor, 0n);
  const count = weighted.length;

  if (count === 0 || totalMinor === 0n) {
    return {
      currency,
      totalCapital: '0.00',
      shareholdersCount: 0,
      largestSharePercentText: '0.00%',
      largestShareholderName: '',
      topConcentrationCount: 0,
      topConcentrationPercentText: '0.00%',
      remainingShareholdersCount: 0,
      hasOthersSlice: false,
      slices: [],
      rows: [],
    };
  }

  const maxMinor = weighted[0].minor;
  const rows: CapitalShareholderRow[] = weighted.map(({ entry, minor }, idx) => {
    const bp = computeShareBasisPoints(minor, totalMinor);
    const relBp = computeShareBasisPoints(minor, maxMinor);
    return {
      id: entry.id,
      rank: idx + 1,
      name: entry.name,
      accountNumber: entry.accountNumber,
      capital: fromMinorUnits(minor),
      sharePercentText: formatBasisPoints(bp),
      relativeBarPercent: Number(relBp) / 100,
      colorIndex: idx < TOP_CHART_COUNT ? idx : null,
      inWithdrawalGrace: entry.inWithdrawalGrace ?? null,
    };
  });

  const largestBp = computeShareBasisPoints(weighted[0].minor, totalMinor);
  const topConcentrationCount = count > 10 ? 10 : Math.min(3, count);
  const topConcentrationMinor = weighted
    .slice(0, topConcentrationCount)
    .reduce((acc, item) => acc + item.minor, 0n);
  const topConcentrationBp = computeShareBasisPoints(topConcentrationMinor, totalMinor);
  const remainingShareholdersCount = count > 10 ? count - topConcentrationCount : 0;

  const hasOthersSlice = count > TOP_CHART_COUNT;
  const topItems = weighted.slice(0, TOP_CHART_COUNT);

  const slices: CapitalDonutSlice[] = topItems.map(({ entry, minor }, idx) => {
    const bp = computeShareBasisPoints(minor, totalMinor);
    return {
      key: entry.id,
      label: entry.name,
      isOthers: false,
      amount: fromMinorUnits(minor),
      sharePercentText: formatBasisPoints(bp),
      basisPoints: Number(bp),
      colorIndex: idx,
    };
  });

  if (hasOthersSlice) {
    const topFiveMinor = topItems.reduce((acc, item) => acc + item.minor, 0n);
    const othersMinor = totalMinor - topFiveMinor;
    const topFiveBpSum = slices.reduce((acc, s) => acc + BigInt(s.basisPoints), 0n);
    const othersBp = 10000n > topFiveBpSum ? 10000n - topFiveBpSum : 0n;
    slices.push({
      key: 'others',
      label: '',
      isOthers: true,
      othersCount: count - TOP_CHART_COUNT,
      amount: fromMinorUnits(othersMinor),
      sharePercentText: formatBasisPoints(othersBp),
      basisPoints: Number(othersBp),
      colorIndex: null,
    });
  }

  return {
    currency,
    totalCapital: fromMinorUnits(totalMinor),
    shareholdersCount: count,
    largestSharePercentText: formatBasisPoints(largestBp),
    largestShareholderName: weighted[0].entry.name,
    topConcentrationCount,
    topConcentrationPercentText: formatBasisPoints(topConcentrationBp),
    remainingShareholdersCount,
    hasOthersSlice,
    slices,
    rows,
  };
}
