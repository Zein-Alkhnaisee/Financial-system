import { createElement as h } from 'react';
import { cx } from '../../lib/cx.ts';


var TH = 'bg-surface-2 px-4 py-3 font-medium whitespace-nowrap text-text-muted first:rounded-ss-md last:rounded-se-md';
var TD = 'border-t border-border px-4 py-3';
export function DataTable(props) {
  var cols = props.columns || [];
  var rows = props.rows || [];
  return h('div', { className: 'rounded-md border border-border bg-surface max-sm:overflow-x-auto' },
    h('table', { className: 'w-full border-collapse text-sm/5.5' },
      h('thead', null, h('tr', null, cols.map(function (c) {
        return h('th', { key: c.key, scope: 'col', className: cx(TH, c.align === 'end' ? 'text-end' : 'text-start') }, c.label);
      }))),
      h('tbody', null, rows.length === 0
        ? h('tr', null, h('td', { colSpan: cols.length, className: TD + ' text-center text-text-muted' }, props.emptyText || 'لا توجد بيانات بعد.'))
        : rows.map(function (r, i) {
          var key = r.id != null ? r.id : i;
          return h('tr', { key: key, className: cx('hover:bg-surface-2', props.selectedId != null && props.selectedId === r.id && 'bg-primary-soft') },
            cols.map(function (c) {
              return h('td', { key: c.key, className: cx(TD, c.align === 'end' && 'text-end') }, c.render ? c.render(r) : r[c.key]);
            }));
        }))));
}
