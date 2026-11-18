import { createElement as h } from 'react';
import { fieldShell, describe } from '../_field.ts';


export function Select(props) {
  var opts = props.options || [];
  return fieldShell(props, h('select', Object.assign({
    id: props.id, className: 'rl-field-input rl-select', value: props.value, defaultValue: props.defaultValue,
    onChange: props.onChange, required: props.required
  }, describe(props)),
    props.placeholder ? h('option', { value: '', disabled: true }, props.placeholder) : null,
    opts.map(function (o) { return h('option', { key: o.value, value: o.value }, o.label); })));
}
