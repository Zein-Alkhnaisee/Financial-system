import { createElement as h } from 'react';

import { cx } from '../utils.ts';


export function fieldShell(props, control) {
  var message = props.error || props.hint;
  return h('div', { className: cx('rl-field', props.error && 'rl-field-error') },
    h('label', { className: 'rl-field-label', htmlFor: props.id }, props.label),
    control,
    message ? h('span', { id: props.id + '-hint', className: 'rl-field-hint' }, message) : null);
}
export function describe(props) {
  return {
    'aria-invalid': props.error ? 'true' : undefined,
    'aria-describedby': (props.error || props.hint) ? props.id + '-hint' : undefined
  };
}
