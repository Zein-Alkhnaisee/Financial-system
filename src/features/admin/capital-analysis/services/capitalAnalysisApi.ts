import { env } from '@/configs/env';
import type { Currency } from '@/types/money';
import { addAmounts } from '@/utils';
import { MOCK_CAPITAL_BY_CURRENCY, MOCK_DISTRIBUTED_PROFITS } from '../mocks/capitalAnalysis.mock.ts';
import type { CapitalAnalysisScenario, CapitalAnalysisSummary } from '../types/capitalAnalysis.types.ts';
import { computeCapitalAnalysis } from '../utils/capitalAnalysisMath.ts';

const wait = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

// TODO: ربط الدالة بالـ API الفعلي. بدونه (VITE_USE_MOCKS=false) تفشل بخطأ.
export async function getCapitalAnalysis(
  currency: Currency,
  scenario?: CapitalAnalysisScenario,
): Promise<CapitalAnalysisSummary> {
  if (!env.useMocks) throw new Error('capital-analysis-api-not-connected');
  await wait();
  if (scenario === 'error') throw new Error('capital-analysis-preview-error');
  if (scenario === 'empty') return computeCapitalAnalysis(currency, []);
  const entries = MOCK_CAPITAL_BY_CURRENCY[currency] ?? [];
  return computeCapitalAnalysis(currency, entries);
}

/** مجموع الأرباح الموزَّعة لكل عملة ضمن فترة (شاملة الطرفين). لا جمع بين العملات أبدًا. TODO: GET /admin/reports/distributed-profits */
export async function getDistributedProfits(from: string, to: string): Promise<Record<Currency, string>> {
  if (!env.useMocks) throw new Error('distributed-profits-api-not-connected');
  await wait(150);
  const totals: Record<Currency, string> = { USD: '0.00', EUR: '0.00', GOLD: '0.00' };
  for (const r of MOCK_DISTRIBUTED_PROFITS) {
    if ((from && r.date < from) || (to && r.date > to)) continue;
    totals[r.currency] = addAmounts(totals[r.currency], r.amount);
  }
  return totals;
}
