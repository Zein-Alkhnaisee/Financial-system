import { createElement as h } from 'react';


export function EmptyState(props) {
  return h('div', { className: 'rl-empty' },
    h('div', { className: 'rl-empty-mark', 'aria-hidden': 'true' }),
    h('h3', { className: 'rl-empty-title' }, props.title),
    props.description ? h('p', { className: 'rl-empty-desc' }, props.description) : null,
    props.action || null);
}
