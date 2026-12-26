import type { MouseEventHandler, ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react';
import { EmptyState } from '@/ui';
import { BankCardMini, PlatformButton, PlatformPage, PlatformStatus, Tile, type BankCardState } from '@/features/platform';
import type { PlatformCompany, PlatformCompanyStatus } from '../types/companies.types.ts';

export function CompanyStatus({ status, pill }: { status: PlatformCompanyStatus; pill?: boolean }) {
  return <PlatformStatus kind={status === 'active' ? 'active' : 'stopped'} pill={pill} />;
}

/** السوبر أدمن المفعّل محسوب ضمن العدّاد، فصفر (أو قبل أول عدّ) يعني أنه لم يقبل دعوته بعد */
export const awaitsSuperAdmin = (company: PlatformCompany) => company.status === 'active' && !company.adminsCount;

export const cardState = (company: PlatformCompany): BankCardState => (company.status === 'suspended' ? 'suspended' : awaitsSuperAdmin(company) ? 'blank' : 'active');

/** البطاقة المصغّرة والاسم والمعرّف */
export function CompanyName({ name, slug, state }: { name: string; slug: string; state?: BankCardState }) {
  return (
    <span className="flex min-w-0 items-center gap-3.5">
      <BankCardMini name={name} state={state} />
      <span className="flex min-w-0 flex-col items-start leading-[1.5]">
        <span className="max-w-full truncate text-[15px] font-bold text-heading">{name}</span>
        <bdi dir="ltr" className="max-w-full truncate text-[13px] text-text-muted">{slug}</bdi>
      </span>
    </span>
  );
}

/** صف في قائمة: زره ممتد فوقه كله، فالصف كله قابل للنقر */
export const ROW = 'relative transition-colors duration-200 hover:bg-surface-2';

export function RowAction({ label, onClick, children }: { label: string; onClick: MouseEventHandler<HTMLButtonElement>; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-sm font-semibold whitespace-nowrap text-primary-text outline-none after:absolute after:inset-0 focus-visible:after:rounded-lg focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-primary"
    >
      {children}
      <ChevronLeft size={16} aria-hidden="true" />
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
