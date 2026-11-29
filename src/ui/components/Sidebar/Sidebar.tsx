import { createElement as h } from 'react';
import { cx } from '../../lib/cx.ts';


export function Sidebar(props) {
  var items = props.items || [];
  return h('nav', { className: 'rl-sidebar-surface box-border flex min-h-full w-60 flex-col gap-1 bg-sidebar px-3 py-6 text-on-sidebar', 'aria-label': 'القائمة الرئيسية' },
    h('div', { className: 'px-3 text-lg/5.5 font-semibold text-on-sidebar' }, props.brand || 'ريملينك'),
    props.subtitle ? h('div', { className: 'px-3 pb-4 text-xs/5.5 text-on-sidebar-muted' }, props.subtitle) : null,
    h('ul', { className: 'flex flex-col gap-0.5' }, items.map(function (it) {
      var active = it.key === props.activeKey;
      return h('li', { key: it.key },
        h('a', {
          href: it.href || '#', className: cx('group flex items-center gap-3 rounded-sm px-3 py-2 no-underline transition-[background-color,color,transform] duration-(--duration-fast) focus-visible:outline-on-sidebar', active ? 'bg-accent font-semibold text-on-accent shadow-card' : 'font-medium text-on-sidebar-muted hover:bg-sidebar-hover hover:text-on-sidebar'), 'aria-current': active ? 'page' : undefined,
          onClick: props.onSelect ? function (e) { e.preventDefault(); props.onSelect(it.key); } : undefined
        }, it.icon ? h('span', { className: 'inline-flex size-5 transition-transform duration-(--duration-fast) group-hover:scale-105', 'aria-hidden': 'true' }, it.icon) : null, h('span', null, it.label),
          it.count != null && it.count > 0 ? h('span', { className: cx('ms-auto rounded-full px-2 text-xs/5 font-semibold tabular-nums', active ? 'bg-on-accent text-accent' : 'animate-badge-pulse bg-accent text-on-accent') }, String(it.count)) : null));
    })),
    props.footer ? h('div', { className: 'mt-auto px-3 pt-4 text-xs/5.5 text-on-sidebar-muted' }, props.footer) : null);
}
