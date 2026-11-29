import { createElement as h } from 'react';


export function EmptyState(props) {
  return h('div', { className: 'flex flex-col items-center gap-2 px-4 py-12 text-center animate-page-in' },
    props.icon
      ? h('div', { className: 'mb-2 text-primary-text animate-float-slow', 'aria-hidden': 'true' }, props.icon)
      : h('div', { className: 'mb-2 size-12 rounded-md border border-dashed border-primary-text bg-primary-soft animate-float-slow', 'aria-hidden': 'true' }),
    h('h3', { className: 'm-0 text-lg/7 font-semibold text-heading' }, props.title),
    props.description ? h('p', { className: 'm-0 mb-2 max-w-90 text-text-muted' }, props.description) : null,
    props.action || null);
}
