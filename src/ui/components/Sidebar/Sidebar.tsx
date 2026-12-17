import { createElement as h } from 'react';
import { BrandMark } from '../BrandMark/BrandMark.tsx';
import { cx } from '../../lib/cx.ts';


export function Sidebar(props) {
  var items = props.items || [];
  var brand = props.brand || 'ريملينك';
  return h('nav', { className: 'rl-sidebar-surface box-border flex min-h-full w-64 flex-col gap-1.5 px-3.5 py-6 text-on-sidebar', 'aria-label': 'القائمة الرئيسية' },
    h('div', { className: 'flex items-center gap-3 px-2.5 pb-4' },
      h(BrandMark, { size: 'md' }),
      h('div', { className: 'flex min-w-0 flex-col' },
        h('div', { className: 'truncate text-base/5.5 font-semibold text-on-sidebar' }, brand),
        props.subtitle ? h('div', { className: 'truncate text-[11px]/4.5 text-on-sidebar-muted' }, props.subtitle) : null)),
    h('ul', { className: 'flex flex-col gap-1' }, items.map(function (it) {
      var active = it.key === props.activeKey;
      return h('li', { key: it.key },
        h('a', {
          href: it.href || '#',
          className: cx(
            'group relative flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm/5 no-underline transition-[background-color,color,box-shadow] duration-(--duration-fast) focus-visible:outline-on-sidebar',
            active
              ? 'bg-[var(--nav-active-bg)] font-semibold text-[color:var(--nav-hover-text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] before:absolute before:inset-y-2 before:start-0 before:w-1 before:rounded-full before:bg-accent before:shadow-[0_0_10px_rgba(247,188,70,0.75)]'
              : 'font-medium text-on-sidebar-muted hover:bg-[var(--nav-hover-bg)] hover:text-[color:var(--nav-hover-text)]'
          ),
          'aria-current': active ? 'page' : undefined,
          onClick: props.onSelect ? function (e) { e.preventDefault(); props.onSelect(it.key); } : undefined
        }, it.icon ? h('span', { className: cx('inline-flex size-5 transition-transform duration-(--duration-fast) group-hover:scale-105', active ? 'text-accent' : 'text-on-sidebar-muted group-hover:text-[color:var(--nav-hover-text)]'), 'aria-hidden': 'true' }, it.icon) : null, h('span', null, it.label),
          it.count != null && it.count > 0 ? h('span', { className: cx('ms-auto rounded-full px-2 text-xs/5 font-semibold tabular-nums', active ? 'bg-accent text-on-accent' : 'animate-badge-pulse bg-accent text-on-accent') }, String(it.count)) : null));
    })),
    props.footer ? h('div', { className: 'mt-auto px-1 pt-4 text-xs/5.5 text-on-sidebar-muted' }, props.footer) : null);
}
