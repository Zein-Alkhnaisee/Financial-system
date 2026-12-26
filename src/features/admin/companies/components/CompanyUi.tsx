import type { ReactNode } from 'react';
import { PlatformStatus } from '@/features/platform';
import type { PlatformCompanyStatus } from '../types/companies.types.ts';

export const CARD = 'rounded-md border border-border bg-surface';
/** ثلاث بطاقات أرقام بصف واحد على كل المقاسات */
export const METRICS = 'grid grid-cols-3 gap-2 min-[640px]:gap-4 min-[1024px]:gap-5';

export function PageHeading({ title, subtitle, action }: { title: string; subtitle: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h2 className="m-0 text-[22px] font-bold leading-[1.45] text-heading min-[480px]:text-[28px]">{title}</h2>
        <p className="m-0 mt-1 text-sm text-text-muted">{subtitle}</p>
      </div>
      {action && <div className="max-[479px]:w-full max-[479px]:[&>button]:w-full">{action}</div>}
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
    <div className={`${CARD} flex flex-col p-3 min-[640px]:min-h-34 min-[640px]:px-5 min-[640px]:py-4`}>
      <div className="flex items-start justify-between gap-1 text-xs font-medium text-text-muted min-[640px]:items-center min-[640px]:text-sm">
        {label}
        <span aria-hidden="true" className={`mt-1 size-2 flex-none rounded-full min-[640px]:mt-0 min-[640px]:size-2.5 ${TONE[tone][0]}`} />
      </div>
      <div className={`mt-auto pt-2 text-2xl font-bold leading-[1.45] tabular-nums min-[640px]:pt-3.5 min-[640px]:text-[32px] ${TONE[tone][1]}`}>{value}</div>
      <div className="mt-2 hidden text-xs text-text-muted min-[640px]:block">{hint}</div>
    </div>
  );
}

export function CompanyStatus({ status }: { status: PlatformCompanyStatus }) {
  return <PlatformStatus kind={status === 'active' ? 'active' : 'stopped'} />;
}
