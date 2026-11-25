import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  cancelShareholderRequest,
  getShareholderRequests,
} from '../services/requestsService.ts';

export const SHAREHOLDER_REQUESTS_KEY = ['shareholder', 'requests'] as const;

export function useShareholderRequests() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: SHAREHOLDER_REQUESTS_KEY,
    queryFn: getShareholderRequests,
  });

  const cancelMutation = useMutation({
    mutationFn: (requestId: string) => cancelShareholderRequest(requestId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: SHAREHOLDER_REQUESTS_KEY }),
        queryClient.invalidateQueries({ queryKey: ['shareholder', 'portfolio'] }),
      ]);
    },
  });

  return { query, cancelMutation };
}
