import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { getPlatformCompany } from '../services/companiesApi.ts';

export function useCompany() {
  const { companyId = '' } = useParams();
  return useQuery({ queryKey: ['platform', 'company', companyId], queryFn: () => getPlatformCompany(companyId) });
}
