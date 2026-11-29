import { useEffect, useState, type ReactNode } from 'react';
import { DataTable, isInteractiveClick } from './DataTable.tsx';

export interface ResponsiveColumn<Row> {
  key: string;
  label: string;
  align?: 'start' | 'end';
  render?: (row: Row) => ReactNode;
}

interface ResponsiveDataTableProps<Row extends { id?: string | number }> {
  columns: ResponsiveColumn<Row>[];
  rows: Row[];
  emptyText?: string;
  /** مفتاح العمود الذي يُعرض كعنوان للبطاقة على الجوال (الافتراضي: أول عمود) */
  primaryKey?: string;
  /** مفتاح عمود الإجراءات الذي يوضع في زاوية البطاقة (الافتراضي: عمود بلا عنوان) */
  actionsKey?: string;
  /** نقرة على الصف/البطاقة (تُتجاهل النقرات على الأزرار والروابط داخله) */
  onRowClick?: (row: Row) => void;
}

const DESKTOP_QUERY = '(min-width: 768px)';

/** true على الشاشات المتوسطة فأكبر. بدون matchMedia (الاختبارات) يُعتبر سطح مكتب */
function useIsDesktop(): boolean {
  const get = () => typeof window === 'undefined' || typeof window.matchMedia !== 'function' || window.matchMedia(DESKTOP_QUERY).matches;
  const [desktop, setDesktop] = useState(get);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const mq = window.matchMedia(DESKTOP_QUERY);
    const onChange = () => setDesktop(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);
  return desktop;
}

/**
 * جدول على الشاشات المتوسطة فأكبر، وبطاقات على الجوال:
 * العمود الأساسي عنوانًا، والإجراءات في الزاوية، وبقية الأعمدة صفوف «عنوان: قيمة».
 */
export function ResponsiveDataTable<Row extends { id?: string | number }>({
  columns,
  rows,
  emptyText,
  primaryKey,
  actionsKey,
  onRowClick,
}: ResponsiveDataTableProps<Row>) {
  const isDesktop = useIsDesktop();
  const primary = columns.find((c) => c.key === primaryKey) ?? columns[0];
  const actions = columns.find((c) => (actionsKey ? c.key === actionsKey : c.label === ''));
  const details = columns.filter((c) => c !== primary && c !== actions);
  const cell = (c: ResponsiveColumn<Row>, row: Row) => (c.render ? c.render(row) : ((row as Record<string, unknown>)[c.key] as ReactNode));

  if (isDesktop) return <DataTable columns={columns} rows={rows} emptyText={emptyText} onRowClick={onRowClick} />;

  return (
    <div>
        {rows.length === 0 ? (
          <p className="m-0 rounded-md border border-border px-4 py-6 text-center text-sm text-text-muted">{emptyText ?? 'لا توجد بيانات بعد.'}</p>
        ) : (
          <ul className="rl-stagger-rows m-0 flex list-none flex-col gap-3 p-0">
            {rows.map((row, i) => (
              <li
                key={row.id ?? i}
                onClick={onRowClick ? (e) => !isInteractiveClick(e) && onRowClick(row) : undefined}
                className={`flex flex-col gap-3 rounded-md border border-border bg-surface p-4 shadow-card ${onRowClick ? 'cursor-pointer transition-[transform,border-color,box-shadow] duration-(--duration-base) hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card-hover' : ''}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">{cell(primary, row)}</div>
                  {actions && <div className="-me-1 -mt-1 shrink-0">{cell(actions, row)}</div>}
                </div>
                {details.length > 0 && (
                  <dl className="m-0 flex flex-col gap-2.5 border-t border-border pt-3">
                    {details.map((c) => (
                      <div key={c.key} className="flex flex-col gap-1">
                        <dt className="text-xs font-medium text-text-muted">{c.label}</dt>
                        <dd className="m-0 min-w-0 break-words text-sm">{cell(c, row)}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </li>
            ))}
          </ul>
        )}
    </div>
  );
}
