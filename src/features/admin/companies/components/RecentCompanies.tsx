import { ChevronLeft } from 'lucide-react';
import { CompanyMark } from '@/features/platform';
import type { PlatformCompany } from '../types/companies.types.ts';
import { cardState } from './CompanyUi.tsx';
import { shortDate } from './companyFormat.ts';

/** أحدث ثلاث شركات، الأحدث أولًا. أسطر بيضاء بفاصل رفيع: كل سطر زر، فالتلوين للمرور فقط */
export function RecentCompanies({ companies, onOpen }: { companies: PlatformCompany[]; onOpen: (id: string, from: HTMLElement) => void }) {
  const recent = [...companies].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3);
  return (
    <section aria-label="أحدث الشركات" className="rl-tile flex min-w-0 flex-col p-4">
      <h2 className="m-0 mb-1.5 px-2 text-base font-bold text-heading">أحدث الشركات</h2>
      <ul className="m-0 flex flex-1 list-none flex-col p-0">
        {recent.map((company) => (
          <li key={company.id} className="flex flex-1 border-t border-border py-0.5 first:border-t-0">
            <button
              type="button"
              aria-label={`عرض تفاصيل ${company.name}، أُنشئت ${shortDate(company.createdAt)}`}
              onClick={(e) => onOpen(company.id, e.currentTarget)}
              className="group flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-xl border-0 bg-transparent px-3 py-1 text-start transition-colors hover:bg-(--row-hover)"
            >
              <CompanyMark name={company.name} state={cardState(company)} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[15px] font-bold text-heading">{company.name}</span>
                <span className="text-[13px] text-text-muted">أُنشئت <bdi dir="ltr">{shortDate(company.createdAt)}</bdi></span>
              </span>
              <ChevronLeft size={18} aria-hidden="true" className="flex-none text-primary-text transition-transform group-hover:-translate-x-1" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
