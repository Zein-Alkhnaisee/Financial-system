import { useEffect, useRef, useState, type ReactNode } from 'react';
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
  /** أقل عرض للحاوية (px) يُعرض عنده الجدول، وتحته بطاقات */
  tableMinWidth?: number;
  /** صفوف أعلى للجداول قليلة المحتوى */
  roomy?: boolean;
}

/** يكفي معظم الجداول. الجدول الأعرض يمرّر tableMinWidth */
const TABLE_MIN_WIDTH = 670;

/** يقيس عرض الحاوية لا الشاشة، لأن الشريط الجانبي يقتطع منها. بدون ResizeObserver (الاختبارات) يُعرض الجدول */
function useFitsTable(minWidth: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [fits, setFits] = useState(true);
  useEffect(() => {
    if (!ref.current || typeof ResizeObserver !== 'function') return undefined;
    const observer = new ResizeObserver(([entry]) => setFits(entry.contentRect.width >= minWidth));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [minWidth]);
  return { ref, fits };
}

/**
 * جدول حين تتسع الحاوية، وبطاقات حين تضيق:
 * العمود الأساسي عنوانًا، والإجراءات في الزاوية، وبقية الأعمدة صفوف «عنوان: قيمة».
 */
export function ResponsiveDataTable<Row extends { id?: string | number }>({
  columns,
  rows,
  emptyText,
  primaryKey,
  actionsKey,
  onRowClick,
  tableMinWidth = TABLE_MIN_WIDTH,
  roomy,
}: ResponsiveDataTableProps<Row>) {
  const { ref, fits } = useFitsTable(tableMinWidth);
  const primary = columns.find((c) => c.key === primaryKey) ?? columns[0];
  const actions = columns.find((c) => (actionsKey ? c.key === actionsKey : c.label === ''));
  const details = columns.filter((c) => c !== primary && c !== actions);
  const cell = (c: ResponsiveColumn<Row>, row: Row) => (c.render ? c.render(row) : ((row as Record<string, unknown>)[c.key] as ReactNode));

  return (
    <div ref={ref} className="min-w-0">
        {fits ? (
          <DataTable columns={columns} rows={rows} emptyText={emptyText} onRowClick={onRowClick} roomy={roomy} />
        ) : rows.length === 0 ? (
          <p className="m-0 rounded-md border border-border px-4 py-6 text-center text-sm text-text-muted">{emptyText ?? 'لا توجد بيانات بعد.'}</p>
        ) : (
          <ul className="@container rl-stagger-rows m-0 flex list-none flex-col gap-3 p-0">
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
                  <dl className="m-0 grid gap-x-4 gap-y-2.5 border-t border-border pt-3 @min-[480px]:grid-cols-3">
                    {details.map((c) => (
                      <div key={c.key} className="flex min-w-0 flex-col gap-1">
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
