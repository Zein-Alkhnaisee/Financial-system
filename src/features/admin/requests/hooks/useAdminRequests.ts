import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  approveAdminRequest,
  confirmRequestDelivery,
  getAdminRequests,
  getAdminRequestsSummary,
  rejectAdminRequest,
  shortenCapitalGrace,
} from '../services/adminRequestsApi.ts';
import type {
  AdminRequestsScenario,
  ApproveRequestPayload,
  ConfirmDeliveryPayload,
  RejectRequestPayload,
  ShortenGracePayload,
} from '../types/adminRequests.types.ts';

export const ADMIN_REQUESTS_KEYS = {
  all: ['admin', 'requests'] as const,
  list: (scenario?: AdminRequestsScenario) => ['admin', 'requests', 'list', scenario ?? 'default'] as const,
  summary: (scenario?: AdminRequestsScenario) => ['admin', 'requests', 'summary', scenario ?? 'default'] as const,
};

/** ملخص الطلبات للشارة الجانبية ولوحة الرئيسية (يتحدث تلقائيًا كل 45 ثانية حسب F19) */
export function useAdminRequestsSummary(enabled = true, scenario?: AdminRequestsScenario) {
  return useQuery({
    queryKey: ADMIN_REQUESTS_KEYS.summary(scenario),
    queryFn: () => getAdminRequestsSummary(scenario),
    enabled,
    refetchInterval: enabled ? 45_000 : false,
  });
}

export function useAdminRequests(enabled = true, scenario?: AdminRequestsScenario) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ADMIN_REQUESTS_KEYS.list(scenario),
    queryFn: () => getAdminRequests(scenario),
    enabled,
  });

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ADMIN_REQUESTS_KEYS.all }),
      queryClient.invalidateQueries({ queryKey: ['admin', 'shareholders'] }),
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] }),
    ]);
  };

  const approveMutation = useMutation({
    mutationFn: (payload: ApproveRequestPayload) => approveAdminRequest(payload),
    onSuccess: invalidateAll,
  });

  const rejectMutation = useMutation({
    mutationFn: (payload: RejectRequestPayload) => rejectAdminRequest(payload),
    onSuccess: invalidateAll,
  });

  const deliverMutation = useMutation({
    mutationFn: (payload: ConfirmDeliveryPayload) => confirmRequestDelivery(payload),
    onSuccess: invalidateAll,
  });

  const shortenMutation = useMutation({
    mutationFn: (payload: ShortenGracePayload) => shortenCapitalGrace(payload),
    onSuccess: invalidateAll,
  });

  return {
    query,
    approveMutation,
    rejectMutation,
    deliverMutation,
    shortenMutation,
  };
}

export function createIdempotencyKey(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `adm-req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
