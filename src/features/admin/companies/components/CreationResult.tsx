import type { ReactNode } from 'react';
import { PlatformStatus, type PlatformStatusKind } from '@/features/platform';
import { CARD } from './CompanyUi.tsx';
import type { CreateCompanyInput } from '../types/companies.types.ts';

const TONE = { info: 'bg-primary-soft text-primary-text', success: 'bg-success-soft text-success', danger: 'bg-danger-soft text-danger' } as const;

/** بطاقة نتيجة الإنشاء (PA09-D/E/F): رمز وعنوان وملخص البيانات ثم المحتوى الخاص بالحالة */
export function CreationResult({ symbol, tone, title, subtitle, input, children }: {
  symbol: string; tone: keyof typeof TONE; title: string; subtitle: string; input: CreateCompanyInput; children: ReactNode;
}) {
  const rows = [
    ['اسم الشركة', input.name],
    ['المعرف الفريد', input.slug],
    ['السوبر أدمن', input.superAdminName],
    ['البريد الإلكتروني', input.superAdminEmail],
  ];
  return (
    <section className={`${CARD} flex flex-col gap-5 p-6 sm:px-9 sm:pt-10 sm:pb-9`} aria-live="polite">
      <span aria-hidden="true" className={`inline-flex mb-1 size-18 items-center justify-center self-center rounded-full text-[34px] font-bold ${TONE[tone]}`}>{symbol}</span>
      <h2 className="m-0 text-center text-[26px] font-bold leading-[1.45] text-heading">{title}</h2>
      <p className="m-0 text-center text-[15px] text-text-muted">{subtitle}</p>
      <dl className="m-0 flex flex-col gap-4.5 rounded-2xl bg-surface-2 px-6 py-6.5 text-sm">
        {rows.map(([term, value]) => (
          <div key={term} className="flex justify-between gap-3">
            <dt className="text-text-muted">{term}</dt>
            <dd className="m-0 min-w-0 break-all font-semibold"><bdi>{value}</bdi></dd>
          </div>
        ))}
      </dl>
      {children}
    </section>
  );
}

export function ProgressStage({ kind, state, label }: { kind: PlatformStatusKind; state: string; label: string }) {
  return (
    <li className="flex min-h-10 items-center justify-between gap-3 rounded-[10px] bg-surface-2 px-2.5 py-1.5">
      <span className="text-sm font-medium">{label}</span>
      <PlatformStatus kind={kind} label={state} />
    </li>
  );
}
