import { createElement as h } from 'react';


var STEP = {
  done: 'border-primary-text text-text',
  current: 'border-primary text-text',
  todo: 'border-border text-text-muted'
};
var NUM = {
  done: 'border-primary-soft bg-primary-soft text-primary-text',
  current: 'border-primary bg-primary text-on-primary',
  todo: 'border-border-control bg-surface'
};
export function Stepper(props) {
  var steps = props.steps || [];
  var current = props.current || 0;
  return h('ol', { className: 'flex flex-wrap gap-2' }, steps.map(function (label, i) {
    var state = i < current ? 'done' : i === current ? 'current' : 'todo';
    return h('li', { key: i, className: 'flex min-w-0 flex-[1_1_140px] items-center gap-2 border-b-2 pb-2 ' + STEP[state], 'aria-current': state === 'current' ? 'step' : undefined },
      h('span', { className: 'inline-flex size-7 flex-none items-center justify-center rounded-full border text-[13px] font-semibold tabular-nums ' + NUM[state] }, state === 'done' ? '✓' : String(i + 1)),
      h('span', { className: 'text-sm/5.5 font-medium' }, label));
  }));
}
