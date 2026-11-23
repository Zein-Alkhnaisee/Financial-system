import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { cx } from '../../utils.ts';

export interface PaginationProps {
  page?: number;
  lastPage?: number;
  perPage?: number;
  total?: number;
  onChange?: (page: number) => void;
  pageSizeOptions?: readonly number[];
  onPerPageChange?: (perPage: number) => void;
  hideOnSinglePage?: boolean;
  className?: string;
}

function pageList(page: number, last: number): Array<number | '…'> {
  const out: Array<number | '…'> = [];
  if (last <= 7) {
    for (let i = 1; i <= last; i++) out.push(i);
    return out;
  }
  out.push(1);
  const from = Math.max(2, page - 1);
  const to = Math.min(last - 1, page + 1);
  if (from > 2) out.push('…');
  for (let i = from; i <= to; i++) out.push(i);
  if (to < last - 1) out.push('…');
  out.push(last);
  return out;
}

export function Pagination({
  page = 1,
  lastPage = 1,
  perPage = 20,
  total = 0,
  onChange,
  pageSizeOptions,
  onPerPageChange,
  hideOnSinglePage = false,
  className,
}: PaginationProps) {
  const safeLast = Math.max(1, lastPage);
  const safePage = Math.min(Math.max(1, page), safeLast);

  if (hideOnSinglePage && safeLast <= 1 && (!pageSizeOptions || pageSizeOptions.length <= 1)) {
    return null;
  }

  const from = total === 0 ? 0 : (safePage - 1) * perPage + 1;
  const to = Math.min(safePage * perPage, total);

  function go(next: number) {
    if (next >= 1 && next <= safeLast && next !== safePage && onChange) {
      onChange(next);
    }
  }

  return (
    <nav className={cx('rl-pager', className)} aria-label="الصفحات">
      <div className="rl-pager-meta">
        <span className="rl-pager-info">
          عرض{' '}
          <bdi dir="ltr" className="rl-num rl-pager-strong">
            {from}–{to}
          </bdi>{' '}
          من{' '}
          <bdi dir="ltr" className="rl-num rl-pager-strong">
            {total}
          </bdi>
        </span>

        {pageSizeOptions && pageSizeOptions.length > 0 && onPerPageChange && (
          <>
            <span className="rl-pager-sep" aria-hidden="true" />
            <label className="rl-pager-size">
              <span>لكل صفحة</span>
              <span className="rl-pager-select-wrap">
                <select
                  className="rl-pager-select rl-num"
                  aria-label="عدد العناصر في الصفحة"
                  value={perPage}
                  onChange={(e) => onPerPageChange(Number(e.target.value))}
                >
                  {pageSizeOptions.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} strokeWidth={2} className="rl-pager-select-icon" aria-hidden="true" />
              </span>
            </label>
          </>
        )}
      </div>

      <div className="rl-pager-pages">
        <button
          type="button"
          className="rl-pager-btn rl-pager-nav"
          disabled={safePage <= 1}
          onClick={() => go(safePage - 1)}
        >
          <ChevronRight size={15} strokeWidth={2} aria-hidden="true" />
          <span>السابق</span>
        </button>

        <div className="rl-pager-nums">
          {pageList(safePage, safeLast).map((p, i) =>
            p === '…' ? (
              <span key={`g-${i}`} className="rl-pager-gap" aria-hidden="true">
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                className={cx('rl-pager-btn rl-num', p === safePage && 'rl-pager-current')}
                aria-current={p === safePage ? 'page' : undefined}
                aria-label={`صفحة ${p}`}
                onClick={() => go(p)}
              >
                {p}
              </button>
            ),
          )}
        </div>

        <button
          type="button"
          className="rl-pager-btn rl-pager-nav"
          disabled={safePage >= safeLast}
          onClick={() => go(safePage + 1)}
        >
          <span>التالي</span>
          <ChevronLeft size={15} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
