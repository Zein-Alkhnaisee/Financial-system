import type { PlatformCompany } from '../types/companies.types.ts';
import { cardState } from './CompanyUi.tsx';
import { shortDate } from './companyFormat.ts';

/** أحدث ثلاث شركات كبطاقات في محفظة، والأحدث في المقدمة */
export function RecentCompanies({ companies, onOpen }: { companies: PlatformCompany[]; onOpen: (id: string, card: HTMLElement) => void }) {
  const recent = [...companies].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3).reverse();
  return (
    <section aria-label="أحدث الشركات" className="@container flex flex-col overflow-hidden rounded-md bg-[#D3E2FA] px-5 pt-4 min-[1024px]:flex-1">
      <h2 className="m-0 mb-3 text-[15px] font-bold text-heading">أحدث الشركات</h2>
      {recent.map((company) => (
        <button
          key={company.id}
          type="button"
          aria-label={`عرض تفاصيل ${company.name}، أُنشئت ${shortDate(company.createdAt)}`}
          onClick={(e) => onOpen(company.id, e.currentTarget)}
          data-state={cardState(company)}
          className="rl-bank-card -mb-27 flex h-40 flex-none cursor-pointer items-center gap-3 rounded-2xl border-0 px-5 pb-28 text-start transition-transform duration-300 hover:-translate-y-2 focus-visible:-translate-y-2 first-of-type:[@media(max-height:760px)]:hidden"
        >
          <span className="min-w-0 flex-1 truncate text-[17px] font-bold">{company.name}</span>
          <bdi dir="ltr" className="text-[13px]">{shortDate(company.createdAt)}</bdi>
          <span aria-hidden="true" className="rl-chip hidden! h-6 w-8 rounded-[5px]! @min-[300px]:block!" />
        </button>
      ))}
    </section>
  );
}
