import { createElement as h } from 'react';

import { FIELD, FIELD_LABEL, fieldHint } from './_styles.ts';


export function fieldShell(props, control) {
  var message = props.error || props.hint;
  return h('div', { className: FIELD, 'data-rl-field': '' },
    h('label', { className: FIELD_LABEL, htmlFor: props.id }, props.label),
    control,
    message ? h('span', { id: props.id + '-hint', className: fieldHint(props.error) }, message) : null);
}
export function describe(props) {
  return {
    'aria-invalid': props.error ? 'true' : undefined,
    'aria-describedby': (props.error || props.hint) ? props.id + '-hint' : undefined
  };
}
