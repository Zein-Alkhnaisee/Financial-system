import { createElement as h } from 'react';
import { cx } from '../../utils.ts';


// ---- navigation: Pagination, Tabs, DropdownMenu ----
function pageList(page, last) {
  var out = [], i;
  if (last <= 7) { for (i = 1; i <= last; i++) out.push(i); return out; }
  out.push(1);
  var from = Math.max(2, page - 1), to = Math.min(last - 1, page + 1);
  if (from > 2) out.push('…');
  for (i = from; i <= to; i++) out.push(i);
  if (to < last - 1) out.push('…');
  out.push(last);
  return out;
}
var PAGER_BTN = 'h-8 min-w-8 cursor-pointer rounded-sm border px-2 text-[13px] disabled:cursor-not-allowed disabled:text-text-muted disabled:opacity-60';
var PAGER_IDLE = ' border-transparent bg-transparent text-text enabled:hover:bg-surface-2';
export function Pagination(props) {
  var page = props.page || 1, last = props.lastPage || 1, per = props.perPage || 20, total = props.total || 0;
  var from = total === 0 ? 0 : (page - 1) * per + 1, to = Math.min(page * per, total);
  function go(p) { if (p >= 1 && p <= last && p !== page && props.onChange) props.onChange(p); }
  return h('nav', { className: 'flex flex-wrap items-center justify-between gap-3', 'aria-label': 'الصفحات' },
    h('span', { className: 'text-[13px] text-text-muted' }, 'عرض ', h('bdi', { dir: 'ltr', className: 'tabular-nums' }, from + '–' + to), ' من ', h('bdi', { dir: 'ltr', className: 'tabular-nums' }, String(total))),
    h('div', { className: 'flex flex-wrap items-center gap-1' },
      h('button', { type: 'button', className: PAGER_BTN + PAGER_IDLE, disabled: page <= 1, onClick: function () { go(page - 1); } }, 'السابق'),
      pageList(page, last).map(function (p, i) {
        return p === '…' ? h('span', { key: 'g' + i, className: 'px-1 text-text-muted', 'aria-hidden': 'true' }, '…')
          : h('button', { key: p, type: 'button', className: cx(PAGER_BTN, 'tabular-nums', p === page ? 'border-primary-text bg-primary-soft font-semibold text-primary-text' : PAGER_IDLE), 'aria-current': p === page ? 'page' : undefined, 'aria-label': 'صفحة ' + p, onClick: function () { go(p); } }, String(p));
      }),
      h('button', { type: 'button', className: PAGER_BTN + PAGER_IDLE, disabled: page >= last, onClick: function () { go(page + 1); } }, 'التالي')));
}
