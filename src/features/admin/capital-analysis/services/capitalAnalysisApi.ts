import { env } from '@/configs/env';
import type { Currency } from '@/types/money';
import { MOCK_CAPITAL_BY_CURRENCY } from '../mocks/capitalAnalysis.mock.ts';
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
