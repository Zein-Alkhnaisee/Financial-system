import React, { createElement as h } from 'react';
import { cx } from '../../utils.ts';


export function Switch(props) {
  var st = React.useState(!!props.defaultChecked);
  var on = props.checked != null ? props.checked : st[0];
  function toggle() {
    if (props.disabled) return;
    if (props.checked == null) st[1](!on);
    if (props.onChange) props.onChange(!on);
  }
  return h('div', { className: 'rl-switch-row' },
    h('button', {
      id: props.id, type: 'button', role: 'switch', 'aria-checked': on ? 'true' : 'false', 'aria-labelledby': props.id + '-label',
      className: cx('rl-switch', on && 'rl-switch-on'), disabled: props.disabled, onClick: toggle
    }, h('span', { className: 'rl-switch-thumb' })),
    h('span', { id: props.id + '-label', className: 'rl-switch-label' }, props.label,
      props.description ? h('span', { className: 'rl-check-desc' }, props.description) : null));
}
