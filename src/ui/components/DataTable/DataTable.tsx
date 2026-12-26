import { createElement as h } from 'react';
import { cx } from '../../lib/cx.ts';


var TH = 'bg-surface-2 px-4 py-3 font-medium whitespace-nowrap text-text-muted first:rounded-ss-md last:rounded-se-md';
var TD = 'border-t border-border px-4';
/** نقرة داخل عنصر تفاعلي في الصف (زر، رابط، قائمة) لا تُعتبر نقرة على الصف */
export function isInteractiveClick(e) {
  var el = e.target;
  return !!(el && el.closest && el.closest('a,button,input,select,textarea,label,[role="menu"],[role="menuitem"]'));
}
export function DataTable(props) {
  var cols = props.columns || [];
  var rows = props.rows || [];
  var td = cx(TD, props.roomy ? 'py-5' : 'py-3');
  return h('div', { className: 'overflow-x-auto rounded-md border border-border bg-surface shadow-card' },
    h('table', { className: 'w-full border-collapse text-sm/5.5' },
      h('thead', null, h('tr', null, cols.map(function (c) {
        return h('th', { key: c.key, scope: 'col', className: cx(TH, c.align === 'end' ? 'text-end' : 'text-start') }, c.label);
      }))),
      h('tbody', { className: rows.length > 0 ? 'rl-stagger-rows' : undefined }, rows.length === 0
        ? h('tr', null, h('td', { colSpan: cols.length, className: td + ' text-center text-text-muted' }, props.emptyText || 'لا توجد بيانات بعد.'))
        : rows.map(function (r, i) {
          var key = r.id != null ? r.id : i;
          return h('tr', {
            key: key,
            className: cx('transition-colors duration-(--duration-fast) hover:bg-row-hover', i % 2 === 1 && 'bg-row-stripe', props.onRowClick && 'cursor-pointer', props.selectedId != null && props.selectedId === r.id && 'bg-primary-soft'),
            onClick: props.onRowClick ? function (e) { if (!isInteractiveClick(e)) props.onRowClick(r); } : undefined
          },
            cols.map(function (c) {
              return h('td', { key: c.key, className: cx(td, c.align === 'end' && 'text-end') }, c.render ? c.render(r) : r[c.key]);
            }));
        }))));
}
