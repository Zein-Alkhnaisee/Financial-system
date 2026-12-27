import type { MouseEventHandler, ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react';
import { EmptyState } from '@/ui';
import { CompanyMark, PlatformButton, PlatformPage, PlatformStatus, Tile, type BankCardState } from '@/features/platform';
import type { PlatformCompany, PlatformCompanyStatus } from '../types/companies.types.ts';

export function CompanyStatus({ status, ...look }: { status: PlatformCompanyStatus; pill?: boolean; cell?: boolean; note?: string }) {
  return <PlatformStatus kind={status === 'active' ? 'active' : 'stopped'} {...look} />;
}

/** السوبر أدمن المفعّل محسوب ضمن العدّاد، فصفر (أو قبل أول عدّ) يعني أنه لم يقبل دعوته بعد */
export const awaitsSuperAdmin = (company: PlatformCompany) => company.status === 'active' && !company.adminsCount;

export const cardState = (company: PlatformCompany): BankCardState => (company.status === 'suspended' ? 'suspended' : awaitsSuperAdmin(company) ? 'blank' : 'active');

/** الرمز والاسم والمعرّف */
export function CompanyName({ name, slug, state }: { name: string; slug: string; state?: BankCardState }) {
  return (
    <span className="flex min-w-0 items-center gap-3.5">
      <CompanyMark name={name} state={state} />
      <span className="flex min-w-0 flex-col items-start leading-[1.5]">
        <span className="line-clamp-2 max-w-full text-[15px]/5.5 font-bold break-words text-heading">{name}</span>
        <bdi dir="ltr" className="max-w-full truncate text-[13px] text-text-muted">{slug}</bdi>
      </span>
    </span>
  );
}

/** صف عناوين الجدول: أكبر قليلًا من محتواه وبوزن متوسط */
export const HEAD = 'border-t border-border bg-surface-2 text-[15px] font-medium text-heading @min-[860px]:text-base';

/** صف في قائمة: زره ممتد فوقه كله، فالصف كله قابل للنقر */
export const ROW = 'group relative transition-colors duration-200 hover:bg-(--row-hover)!';

export function RowAction({ label, onClick, children }: { label: string; onClick: MouseEventHandler<HTMLButtonElement>; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-sm font-semibold whitespace-nowrap text-primary-text outline-none transition-colors group-hover:text-primary-hover after:absolute after:inset-0 focus-visible:after:rounded-lg focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-primary"
    >
      {children}
      <ChevronLeft size={16} aria-hidden="true" className="transition-transform group-hover:-translate-x-1" />
    </button>
  );
}

/** رابط لعنصر غير موجود */
export function MissingPage({ crumb, title, description, backLabel, onBack }: { crumb: string; title: string; description: string; backLabel: string; onBack: () => void }) {
  return (
    <PlatformPage crumbs={[{ label: crumb }]} title={title}>
      <Tile className="flex flex-col items-center gap-4">
        <EmptyState title={title} description={description} />
        <PlatformButton variant="secondary" onClick={onBack}>{backLabel}</PlatformButton>
      </Tile>
    </PlatformPage>
  );
}
