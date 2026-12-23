interface Props {
  page: number;
  lastPage: number;
  onChange: (page: number) => void;
}

const PILL = 'h-8.5 min-w-8.5 cursor-pointer rounded-full border text-[13px] font-medium';
const IDLE = `${PILL} border-border-control bg-surface text-heading hover:bg-surface-2`;

/** ترقيم قائمة الشركات (PA02): أزرار دائرية بلا ملخص، فالملخص في تذييل الجدول */
export function CompanyPager({ page, lastPage, onChange }: Props) {
  return (
    <nav aria-label="صفحات الشركات" className="flex flex-wrap items-center gap-1.5">
      {page > 1 && <button type="button" className={`${IDLE} px-5`} onClick={() => onChange(page - 1)}>السابق</button>}
      {Array.from({ length: lastPage }, (_, i) => i + 1).map((p) => (
        <button key={p} type="button" aria-current={p === page ? 'page' : undefined} className={p === page ? `${PILL} border-primary bg-primary text-white` : IDLE} onClick={() => onChange(p)}>
          {p}
        </button>
      ))}
      {page < lastPage && <button type="button" className={`${IDLE} px-5`} onClick={() => onChange(page + 1)}>التالي</button>}
    </nav>
  );
}
