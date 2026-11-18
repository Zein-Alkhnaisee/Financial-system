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
export function Pagination(props) {
  var page = props.page || 1, last = props.lastPage || 1, per = props.perPage || 20, total = props.total || 0;
  var from = total === 0 ? 0 : (page - 1) * per + 1, to = Math.min(page * per, total);
  function go(p) { if (p >= 1 && p <= last && p !== page && props.onChange) props.onChange(p); }
  return h('nav', { className: 'rl-pager', 'aria-label': 'الصفحات' },
    h('span', { className: 'rl-pager-info' }, 'عرض ', h('bdi', { dir: 'ltr', className: 'rl-num' }, from + '–' + to), ' من ', h('bdi', { dir: 'ltr', className: 'rl-num' }, String(total))),
    h('div', { className: 'rl-pager-pages' },
      h('button', { type: 'button', className: 'rl-pager-btn', disabled: page <= 1, onClick: function () { go(page - 1); } }, 'السابق'),
      pageList(page, last).map(function (p, i) {
        return p === '…' ? h('span', { key: 'g' + i, className: 'rl-pager-gap', 'aria-hidden': 'true' }, '…')
          : h('button', { key: p, type: 'button', className: cx('rl-pager-btn', 'rl-num', p === page && 'rl-pager-current'), 'aria-current': p === page ? 'page' : undefined, 'aria-label': 'صفحة ' + p, onClick: function () { go(p); } }, String(p));
      }),
      h('button', { type: 'button', className: 'rl-pager-btn', disabled: page >= last, onClick: function () { go(page + 1); } }, 'التالي')));
}
