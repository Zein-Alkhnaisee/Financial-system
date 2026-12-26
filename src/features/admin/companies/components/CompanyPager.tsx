import { cx } from '@/ui';

interface Props {
  page: number;
  lastPage: number;
  onChange: (page: number) => void;
}

const BUTTON = 'h-9.5 min-w-9.5 cursor-pointer rounded-[10px] border-0 text-sm font-semibold transition-colors duration-200';
const IDLE = 'bg-transparent text-text-muted hover:bg-primary-soft hover:text-primary-text';

/** ترقيم القوائم. الملخص في تذييل الجدول */
export function CompanyPager({ page, lastPage, onChange }: Props) {
  return (
    <nav aria-label="صفحات الشركات" className="flex flex-wrap items-center gap-1">
      {page > 1 && <button type="button" className={cx(BUTTON, IDLE, 'px-3.5')} onClick={() => onChange(page - 1)}>السابق</button>}
      {Array.from({ length: lastPage }, (_, i) => i + 1).map((p) => (
        <button key={p} type="button" aria-current={p === page ? 'page' : undefined} className={cx(BUTTON, p === page ? 'bg-primary text-white' : IDLE)} onClick={() => onChange(p)}>
          {p}
        </button>
      ))}
      {page < lastPage && <button type="button" className={cx(BUTTON, IDLE, 'px-3.5')} onClick={() => onChange(page + 1)}>التالي</button>}
    </nav>
  );
}
