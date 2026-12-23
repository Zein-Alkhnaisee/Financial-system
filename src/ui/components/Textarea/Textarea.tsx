import React, { createElement as h } from 'react';
import { describe } from '../_field.ts';
import { FIELD, FIELD_LABEL, fieldHint, fieldInput } from '../_styles.ts';


export function Textarea(props) {
  var st = React.useState(String(props.defaultValue || ''));
  var len = (props.value != null ? String(props.value) : st[0]).length;
  var message = props.error || props.hint;
  return h('div', { className: FIELD, 'data-rl-field': '' },
    h('label', { className: FIELD_LABEL, htmlFor: props.id }, props.label),
    h('textarea', Object.assign({
      id: props.id, className: fieldInput(props.error, 'w-full min-h-24 resize-y py-2'), rows: props.rows || 4, maxLength: props.maxLength,
      value: props.value, defaultValue: props.defaultValue, placeholder: props.placeholder, required: props.required, onBlur: props.onBlur,
      onChange: function (e) { if (props.value == null) st[1](e.target.value); if (props.onChange) props.onChange(e); }
    }, describe(props))),
    (message || props.maxLength) ? h('div', { className: 'flex justify-between gap-2' },
      message ? h('span', { id: props.id + '-hint', className: fieldHint(props.error) }, message) : h('span', null),
      props.maxLength ? h('span', { className: 'text-xs/4.5 text-text-muted tabular-nums', dir: 'ltr' }, len + ' / ' + props.maxLength) : null) : null);
}
