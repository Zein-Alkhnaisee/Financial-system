import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addCompanyCurrency,
  deleteCompanyCurrency,
  getCompanySettings,
  toggleCompanyCurrencyStatus,
  updateWithdrawalSettings,
} from '../services/settingsApi.ts';
import type {
  AddCurrencyInput,
  CurrencyStatus,
  SettingsScenario,
  WithdrawalSettings,
} from '../types/settings.types.ts';

export const COMPANY_SETTINGS_KEY = ['admin', 'company-settings'] as const;

export function useCompanySettings(scenario?: SettingsScenario, enabled = true) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: [...COMPANY_SETTINGS_KEY, scenario ?? 'default'],
    queryFn: () => getCompanySettings(scenario),
    enabled,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: COMPANY_SETTINGS_KEY });

  const saveWithdrawal = useMutation({
    mutationFn: (input: WithdrawalSettings) => updateWithdrawalSettings(input),
    onSuccess: invalidate,
  });

  const addCurrency = useMutation({
    mutationFn: (input: AddCurrencyInput) => addCompanyCurrency(input),
    onSuccess: invalidate,
  });

  const toggleCurrency = useMutation({
    mutationFn: ({ currencyId, status }: { currencyId: string; status: CurrencyStatus }) =>
      toggleCompanyCurrencyStatus(currencyId, status),
    onSuccess: invalidate,
  });

  const removeCurrency = useMutation({
    mutationFn: (currencyId: string) => deleteCompanyCurrency(currencyId),
    onSuccess: invalidate,
  });

  return {
    query,
    saveWithdrawal,
    addCurrency,
    toggleCurrency,
    removeCurrency,
  };
}
