import { createElement as h } from 'react';


export function DataTable(props) {
  var cols = props.columns || [];
  var rows = props.rows || [];
  return h('div', { className: 'rl-table-wrap' },
    h('table', { className: 'rl-table' },
      h('thead', null, h('tr', null, cols.map(function (c) {
        return h('th', { key: c.key, scope: 'col', className: c.align === 'end' ? 'rl-end' : undefined }, c.label);
      }))),
      h('tbody', null, rows.length === 0
        ? h('tr', null, h('td', { colSpan: cols.length, className: 'rl-table-empty' }, props.emptyText || 'لا توجد بيانات بعد.'))
        : rows.map(function (r, i) {
          var key = r.id != null ? r.id : i;
          return h('tr', { key: key, className: props.selectedId != null && props.selectedId === r.id ? 'rl-selected' : undefined },
            cols.map(function (c) {
              return h('td', { key: c.key, className: c.align === 'end' ? 'rl-end' : undefined }, c.render ? c.render(r) : r[c.key]);
            }));
        }))));
}
