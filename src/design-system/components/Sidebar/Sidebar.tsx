import { createElement as h } from 'react';
import { cx } from '../../utils.ts';


export function Sidebar(props) {
  var items = props.items || [];
  return h('nav', { className: 'rl-sidebar', 'aria-label': 'القائمة الرئيسية' },
    h('div', { className: 'rl-sidebar-brand' }, props.brand || 'ريملينك'),
    props.subtitle ? h('div', { className: 'rl-sidebar-sub' }, props.subtitle) : null,
    h('ul', { className: 'rl-sidebar-list' }, items.map(function (it) {
      var active = it.key === props.activeKey;
      return h('li', { key: it.key },
        h('a', {
          href: it.href || '#', className: cx('rl-sidebar-item', active && 'rl-sidebar-active'), 'aria-current': active ? 'page' : undefined,
          onClick: props.onSelect ? function (e) { e.preventDefault(); props.onSelect(it.key); } : undefined
        }, it.icon ? h('span', { className: 'rl-sidebar-icon', 'aria-hidden': 'true' }, it.icon) : null, h('span', null, it.label),
          it.count != null ? h('span', { className: 'rl-sidebar-count' }, String(it.count)) : null));
    })),
    props.footer ? h('div', { className: 'rl-sidebar-foot' }, props.footer) : null);
}
