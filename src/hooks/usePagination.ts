import { useCallback, useMemo, useState } from 'react';

export interface UsePaginationOptions {
  initialPage?: number;
  initialPerPage?: number;
}

export interface UsePaginationResult<T> {
  page: number;
  perPage: number;
  total: number;
  lastPage: number;
  pageItems: T[];
  setPage: (next: number) => void;
  setPerPage: (next: number) => void;
}

/**
 * هوك ترقيم صفحات مشترك على مستوى التطبيق.
 * يضبط رقم الصفحة تلقائيًا إذا قلّ عدد العناصر (مثل حذف آخر عنصر في الصفحة) دون حاجة إلى useEffect.
 */
export function usePagination<T>(
  items: readonly T[],
  { initialPage = 1, initialPerPage = 10 }: UsePaginationOptions = {},
): UsePaginationResult<T> {
  const [rawPage, setRawPage] = useState(initialPage);
  const [perPage, setPerPageState] = useState(initialPerPage);

  const total = items.length;
  const lastPage = Math.max(1, Math.ceil(total / perPage));
  const page = Math.min(Math.max(1, rawPage), lastPage);

  const pageItems = useMemo(() => {
    const start = (page - 1) * perPage;
    return items.slice(start, start + perPage);
  }, [items, page, perPage]);

  const setPage = useCallback((next: number) => {
    setRawPage(Math.max(1, next));
  }, []);

  const setPerPage = useCallback((next: number) => {
    setPerPageState(Math.max(1, next));
    setRawPage(1);
  }, []);

  return { page, perPage, total, lastPage, pageItems, setPage, setPerPage };
}
