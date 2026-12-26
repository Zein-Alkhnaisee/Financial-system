import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { getPlatformCompany } from '../services/companiesApi.ts';
import type { PlatformCompaniesOverview } from '../types/companies.types.ts';

/** fromList: تظهر بيانات القائمة فورًا إن كانت محمّلة (isPlaceholderData)، ثم تصل التفاصيل مع سجل الحالة */
export function useCompany({ fromList = false } = {}) {
  const { companyId = '' } = useParams();
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ['platform', 'company', companyId],
    queryFn: () => getPlatformCompany(companyId),
    placeholderData: () => (fromList ? queryClient.getQueryData<PlatformCompaniesOverview>(['platform', 'companies', null])?.companies.find((c) => c.id === companyId) : undefined),
  });
}
