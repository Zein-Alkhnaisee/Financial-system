import { createElement as h } from 'react';
import { cx } from '../../utils.ts';


export function StatCard(props) {
  return h('div', { className: cx('rl-stat', props.className) },
    h('span', { className: 'rl-stat-label' }, props.label),
    h('span', { className: 'rl-stat-value' }, props.value),
    props.secondary && props.secondary.length ? h('ul', { className: 'rl-stat-secondary' }, props.secondary.map(function (node, i) { return h('li', { key: i }, node); })) : null,
    props.hint ? h('span', { className: 'rl-stat-hint' }, props.hint) : null);
}