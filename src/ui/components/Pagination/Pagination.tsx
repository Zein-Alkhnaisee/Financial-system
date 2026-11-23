import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cx } from '../../lib/cx.ts';

export interface PaginationProps {
  page?: number;
  lastPage?: number;
  perPage?: number;
  total?: number;
  onChange?: (page: number) => void;
  pageSizeOptions?: readonly number[];
  onPerPageChange?: (perPage: number) => void;
  hideOnSinglePage?: boolean;
  embedded?: boolean;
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

const BTN_BASE =
  'inline-flex h-8.5 min-w-8.5 cursor-pointer items-center justify-center gap-1 rounded-sm border px-2 text-[13px] font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:text-text-muted disabled:opacity-50';
const BTN_NAV =
  'border-border bg-surface-2 px-2.5 text-text enabled:hover:border-primary-text enabled:hover:bg-primary-soft enabled:hover:text-primary-text';
const BTN_PAGE =
  'border-transparent bg-transparent text-text enabled:hover:border-primary-soft enabled:hover:bg-primary-soft enabled:hover:text-primary-text';
const BTN_ACTIVE = 'border-primary bg-primary font-semibold text-on-primary';

export function Pagination({
  page = 1,
  lastPage = 1,
  perPage = 20,
  total = 0,
  onChange,
  pageSizeOptions,
  onPerPageChange,
  hideOnSinglePage = false,
  embedded = false,
  className,
}: PaginationProps) {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.dir() === 'rtl';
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
    <nav
      className={cx(
        'flex items-center justify-between gap-2 sm:flex-wrap sm:gap-3',
        embedded
          ? 'border-t border-border px-3 py-3 sm:px-5'
          : 'rounded-md border border-border bg-surface px-4 py-2.5 shadow-card',
        className,
      )}
      aria-label={t('pagination.ariaLabel')}
    >
      <div className="flex min-w-0 items-center gap-2 sm:flex-wrap sm:gap-3">
        <span className="whitespace-nowrap text-[13px] text-text-muted">
          <span className="max-sm:hidden">{t('pagination.showing')} </span>
          <bdi dir="ltr" className="font-semibold text-heading tabular-nums">
            {from}–{to}
          </bdi>{' '}
          {t('pagination.of')}{' '}
          <bdi dir="ltr" className="font-semibold text-heading tabular-nums">
            {total}
          </bdi>
        </span>

        {pageSizeOptions && pageSizeOptions.length > 0 && onPerPageChange && (
          <>
            <span className="h-4.5 w-px shrink-0 bg-border" aria-hidden="true" />
            <label className="inline-flex items-center gap-2 text-[13px] text-text-muted">
              <span className="max-sm:hidden">{t('pagination.perPage')}</span>
              <span className="relative inline-flex items-center">
                <select
                  className="h-8 min-w-15 cursor-pointer appearance-none rounded-sm border border-border bg-surface-2 ps-2.5 pe-6.5 text-[13px] font-semibold text-heading tabular-nums transition-colors hover:border-primary-text hover:bg-surface"
                  aria-label={t('pagination.perPageAria')}
                  value={perPage}
                  onChange={(e) => onPerPageChange(Number(e.target.value))}
                >
                  {pageSizeOptions.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} strokeWidth={2} className="pointer-events-none absolute end-2 text-text-muted" aria-hidden="true" />
              </span>
            </label>
          </>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:flex-wrap sm:gap-2">
        <button
          type="button"
          className={cx(BTN_BASE, BTN_NAV)}
          disabled={safePage <= 1}
          onClick={() => go(safePage - 1)}
        >
          {isRtl ? <ChevronRight size={15} strokeWidth={2} aria-hidden="true" /> : <ChevronLeft size={15} strokeWidth={2} aria-hidden="true" />}
          <span className="max-sm:sr-only">{t('pagination.previous')}</span>
        </button>

        <span className="inline-flex h-8.5 min-w-14 items-center justify-center rounded-sm bg-surface-2 px-2.5 text-[13px] font-semibold text-heading tabular-nums sm:hidden" aria-live="polite">
          <bdi dir="ltr">
            {safePage} <span className="font-normal text-text-muted">/ {safeLast}</span>
          </bdi>
        </span>

        <div className="hidden items-center gap-1 sm:inline-flex">
          {pageList(safePage, safeLast).map((p, i) =>
            p === '…' ? (
              <span key={`g-${i}`} className="select-none px-1 text-text-muted" aria-hidden="true">
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                className={cx(BTN_BASE, 'tabular-nums', p === safePage ? BTN_ACTIVE : BTN_PAGE)}
                aria-current={p === safePage ? 'page' : undefined}
                aria-label={t('pagination.pageAria', { page: p })}
                onClick={() => go(p)}
              >
                {p}
              </button>
            ),
          )}
        </div>

        <button
          type="button"
          className={cx(BTN_BASE, BTN_NAV)}
          disabled={safePage >= safeLast}
          onClick={() => go(safePage + 1)}
        >
          <span className="max-sm:sr-only">{t('pagination.next')}</span>
          {isRtl ? <ChevronLeft size={15} strokeWidth={2} aria-hidden="true" /> : <ChevronRight size={15} strokeWidth={2} aria-hidden="true" />}
        </button>
      </div>
    </nav>
  );
}
