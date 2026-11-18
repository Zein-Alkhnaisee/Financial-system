import { createElement as h } from 'react';
import { fieldShell, describe } from '../_field.ts';


export function DatePicker(props) {
  return fieldShell(props, h('input', Object.assign({
    id: props.id, type: 'date', dir: 'ltr', className: 'rl-field-input', value: props.value, defaultValue: props.defaultValue,
    min: props.min, max: props.max, onChange: props.onChange, required: props.required
  }, describe(props))));
}
