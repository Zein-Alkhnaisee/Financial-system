import { createElement as h } from 'react';


export function Stepper(props) {
  var steps = props.steps || [];
  var current = props.current || 0;
  return h('ol', { className: 'rl-stepper' }, steps.map(function (label, i) {
    var state = i < current ? 'done' : i === current ? 'current' : 'todo';
    return h('li', { key: i, className: 'rl-step rl-step-' + state, 'aria-current': state === 'current' ? 'step' : undefined },
      h('span', { className: 'rl-step-num' }, state === 'done' ? '✓' : String(i + 1)),
      h('span', { className: 'rl-step-label' }, label));
  }));
}
