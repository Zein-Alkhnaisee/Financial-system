import { useQuery } from '@tanstack/react-query';
import type { Currency } from '@/types/money';
import { getCapitalAnalysis, getDistributedProfits } from '../services/capitalAnalysisApi.ts';
import type { CapitalAnalysisScenario } from '../types/capitalAnalysis.types.ts';

export function useCapitalAnalysis(
  currency: Currency,
  scenario?: CapitalAnalysisScenario,
  enabled = true,
) {
  return useQuery({
    queryKey: ['admin', 'capital-analysis', currency, scenario ?? 'default'],
    queryFn: () => getCapitalAnalysis(currency, scenario),
    enabled,
  });
}

export function useDistributedProfits(from: string, to: string, enabled = true) {
  return useQuery({
    queryKey: ['admin', 'distributed-profits', from, to],
    queryFn: () => getDistributedProfits(from, to),
    enabled,
  });
}
