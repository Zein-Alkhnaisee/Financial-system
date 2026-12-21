import type { DistributionRecord } from '../types/profits.types.ts';

// المبالغ والأعداد مطابقة لإطار 03.05 (بيانات محاكاة فقط)
const SEED: readonly DistributionRecord[] = [
  {
    code: 'DIST-2026-0010',
    date: '2026-11-01',
    method: 'daily_average',
    distributed: '42500.00',
    externalProfit: '53125.00',
    retained: '10625.00',
    retainedPercent: '20',
    shareholdersCount: 118,
    approvedBy: 'سامر خليل',
    periodFrom: '2026-10-01',
    periodTo: '2026-10-31',
  },
  {
    code: 'DIST-2026-0009',
    date: '2026-10-01',
    method: 'snapshot',
    distributed: '38000.00',
    externalProfit: '47500.00',
    retained: '9500.00',
    retainedPercent: '20',
    shareholdersCount: 115,
    approvedBy: 'سامر خليل',
    periodFrom: '2026-09-01',
    periodTo: '2026-09-30',
  },
];

let store: DistributionRecord[] = [...SEED];

export function getMockDistributions(): DistributionRecord[] {
  return store;
}

/** يضيف توزيعًا معتمدًا ويعيد رقمه المرجعي */
export function recordDistribution(entry: Omit<DistributionRecord, 'code'>): string {
  const last = Number(store[0].code.slice(-4));
  const code = `DIST-${entry.date.slice(0, 4)}-${String(last + 1).padStart(4, '0')}`;
  store = [{ code, ...entry }, ...store];
  return code;
}

export function resetMockDistributions() {
  store = [...SEED];
}
