import { PlatformStatus, type PlatformStatusKind } from '@/features/platform';
import type { CompanyRequestStatus as Status } from '../types/companies.types.ts';
import { REQUEST_STATUS_LABELS } from './companyFormat.ts';

const KIND: Record<Status, PlatformStatusKind> = { queued: 'pending', provisioning: 'pending', completed: 'active', failed: 'stopped', cancelled: 'neutral' };

export function CompanyRequestStatus({ status, className = 'w-34' }: { status: Status; className?: string }) {
  return <PlatformStatus kind={KIND[status]} label={REQUEST_STATUS_LABELS[status]} className={className} />;
}
