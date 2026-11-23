import React, { createElement as h } from 'react';
import { cx } from '../../lib/cx.ts';
import { CHECK_DESC } from '../_styles.ts';


export function Switch(props) {
  var st = React.useState(!!props.defaultChecked);
  var on = props.checked != null ? props.checked : st[0];
  function toggle() {
    if (props.disabled) return;
    if (props.checked == null) st[1](!on);
    if (props.onChange) props.onChange(!on);
  }
  return h('div', { className: 'flex items-start gap-3' },
    h('button', {
      id: props.id, type: 'button', role: 'switch', 'aria-checked': on ? 'true' : 'false', 'aria-labelledby': props.id + '-label',
      className: cx('relative h-6 w-10 flex-none cursor-pointer rounded-full border p-0 transition-[background-color] duration-(--duration-fast) ease-[ease] motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-55', on ? 'border-primary bg-primary' : 'border-border-control bg-surface-2'),
      disabled: props.disabled, onClick: toggle
    }, h('span', { className: cx('absolute top-0.75 size-4 rounded-full transition-[inset-inline-start,background-color] duration-(--duration-fast) ease-[ease] motion-reduce:transition-none', on ? 'start-4.75 bg-on-primary' : 'start-0.75 bg-text-muted') })),
    h('span', { id: props.id + '-label', className: 'text-sm/5.5 font-medium text-text' }, props.label,
      props.description ? h('span', { className: CHECK_DESC }, props.description) : null));
}
