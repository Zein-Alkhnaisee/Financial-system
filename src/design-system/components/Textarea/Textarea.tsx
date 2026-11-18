import React, { createElement as h } from 'react';
import { cx } from '../../utils.ts';
import { describe } from '../_field.ts';


export function Textarea(props) {
  var st = React.useState(String(props.defaultValue || ''));
  var len = (props.value != null ? String(props.value) : st[0]).length;
  var message = props.error || props.hint;
  return h('div', { className: cx('rl-field', props.error && 'rl-field-error') },
    h('label', { className: 'rl-field-label', htmlFor: props.id }, props.label),
    h('textarea', Object.assign({
      id: props.id, className: 'rl-field-input rl-textarea', rows: props.rows || 4, maxLength: props.maxLength,
      value: props.value, defaultValue: props.defaultValue, placeholder: props.placeholder, required: props.required,
      onChange: function (e) { if (props.value == null) st[1](e.target.value); if (props.onChange) props.onChange(e); }
    }, describe(props))),
    (message || props.maxLength) ? h('div', { className: 'rl-field-foot' },
      message ? h('span', { id: props.id + '-hint', className: 'rl-field-hint' }, message) : h('span', null),
      props.maxLength ? h('span', { className: 'rl-field-count', dir: 'ltr' }, len + ' / ' + props.maxLength) : null) : null);
}
