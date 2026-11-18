import { createElement as h } from 'react';


export function StatCard(props) {
  return h('div', { className: 'rl-stat' },
    h('span', { className: 'rl-stat-label' }, props.label),
    h('span', { className: 'rl-stat-value' }, props.value),
    props.hint ? h('span', { className: 'rl-stat-hint' }, props.hint) : null);
}
