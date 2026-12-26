import { BankCard } from '@/features/platform';
import type { PlatformCompany } from '../types/companies.types.ts';
import { cardState } from './CompanyUi.tsx';
import { shortDate } from './companyFormat.ts';

/** بطاقة الشركة في صفحاتها: التفاصيل والسجل والاستعادة */
export function CompanyCard({ company }: { company: PlatformCompany }) {
  const state = cardState(company);
  return (
    <BankCard
      title={company.name}
      code={company.slug}
      state={state}
      label={state === 'suspended' ? 'موقوفة' : state === 'blank' ? 'بانتظار التفعيل' : undefined}
      footLabel="أُنشئت"
      foot={<bdi dir="ltr">{shortDate(company.createdAt)}</bdi>}
      className="[view-transition-name:company-card]"
    />
  );
}
