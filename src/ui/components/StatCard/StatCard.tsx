import { createElement as h } from 'react';
import { cx } from '../../lib/cx.ts';


export function StatCard(props) {
  return h('div', { className: cx('flex min-w-0 flex-col gap-1 rounded-md border border-border bg-surface px-4 py-3.5 shadow-card sm:px-6 sm:py-4', props.className) },
    h('span', { className: 'text-sm/5.5 text-text-muted' }, props.label),
    h('span', { className: 'text-3xl/9.5 font-semibold text-heading tabular-nums' }, props.value),
    props.secondary && props.secondary.length ? h('ul', { className: 'mt-1 flex flex-col [&_bdi]:font-semibold' }, props.secondary.map(function (node, i) { return h('li', { key: i, className: 'flex border-t border-dotted border-border py-3 last:pb-1' }, node); })) : null,
    props.hint ? h('span', { className: 'text-xs/5.5 text-text-muted' }, props.hint) : null);
}