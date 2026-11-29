import { createElement as h } from 'react';


var STEP = {
  done: 'border-primary-text text-text',
  current: 'border-primary text-heading',
  todo: 'border-border text-text-muted'
};
var NUM = {
  done: 'border-primary-soft bg-primary-soft text-primary-text',
  current: 'border-primary bg-primary text-on-primary shadow-2xs ring-4 ring-primary/15',
  todo: 'border-border-control bg-surface text-text-muted'
};
export function Stepper(props) {
  var steps = props.steps || [];
  var current = props.current || 0;
  return h('ol', { className: 'm-0 flex list-none items-stretch gap-1.5 p-0 sm:gap-2.5' }, steps.map(function (label, i) {
    var state = i < current ? 'done' : i === current ? 'current' : 'todo';
    return h('li', {
      key: i,
      className: 'flex min-w-0 flex-1 flex-col items-center gap-1.5 border-b-2 pb-2 text-center transition-colors duration-(--duration-base) sm:flex-row sm:items-center sm:gap-2 sm:pb-2.5 sm:text-start ' + STEP[state],
      'aria-current': state === 'current' ? 'step' : undefined
    },
      h('span', { className: 'inline-flex size-6 flex-none items-center justify-center rounded-full border text-xs font-semibold tabular-nums transition-[background-color,border-color,color,box-shadow,transform] duration-(--duration-base) sm:size-7 sm:text-[13px] ' + NUM[state] }, state === 'done' ? '✓' : String(i + 1)),
      h('span', { className: 'w-full truncate text-xs/4.5 font-semibold sm:w-auto sm:text-sm/5.5 sm:font-medium' }, label));
  }));
}
