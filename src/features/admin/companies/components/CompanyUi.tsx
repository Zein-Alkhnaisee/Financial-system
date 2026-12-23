import type { ReactNode } from 'react';
import { PlatformStatus } from '@/features/platform';
import type { PlatformCompanyStatus } from '../types/companies.types.ts';

export const CARD = 'rounded-md border border-border bg-surface';

export function PageHeading({ title, subtitle, action }: { title: string; subtitle: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h2 className="m-0 text-[28px] font-bold leading-[1.45] text-heading">{title}</h2>
        <p className="m-0 mt-1.5 text-sm text-text-muted">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

const TONE = {
  info: ['bg-primary', 'text-primary-text'],
  success: ['bg-success', 'text-success'],
  danger: ['bg-danger', 'text-danger'],
} as const;

export function Metric({ label, value, hint, tone = 'info' }: { label: string; value: ReactNode; hint: string; tone?: keyof typeof TONE }) {
  return (
    <div className={`${CARD} flex min-h-34 flex-col px-5 py-4`}>
      <div className="flex items-center justify-between gap-2 text-sm font-medium text-text-muted">
        {label}
        <span aria-hidden="true" className={`size-2.5 flex-none rounded-full ${TONE[tone][0]}`} />
      </div>
      <div className={`mt-3.5 text-[32px] font-bold leading-[1.45] tabular-nums ${TONE[tone][1]}`}>{value}</div>
      <div className="mt-2 text-xs text-text-muted">{hint}</div>
    </div>
  );
}

export function CompanyStatus({ status }: { status: PlatformCompanyStatus }) {
  return <PlatformStatus kind={status === 'active' ? 'active' : 'stopped'} />;
}
