import { PlatformStatus, type BankCardState, type PlatformStatusKind } from '@/features/platform';
import { isRunning } from '../services/provisioningApi.ts';
import type { CompanyRequest, CompanyRequestStatus as Status } from '../types/companies.types.ts';
import { REQUEST_STATUS_LABELS } from './companyFormat.ts';

const KIND: Record<Status, PlatformStatusKind> = { queued: 'pending', provisioning: 'running', completed: 'active', failed: 'stopped', cancelled: 'neutral' };

export function CompanyRequestStatus({ status, ...look }: { status: Status; pill?: boolean; cell?: boolean }) {
  return <PlatformStatus kind={KIND[status]} label={REQUEST_STATUS_LABELS[status]} {...look} />;
}

/** بطاقة الطلب: فارغة حتى تُنشأ الشركة، ورمادية إن أُلغي */
export function requestCard({ status, companyId }: CompanyRequest): { state: BankCardState; live: boolean } {
  return { state: companyId ? 'active' : status === 'cancelled' ? 'suspended' : 'blank', live: isRunning(status) };
}
