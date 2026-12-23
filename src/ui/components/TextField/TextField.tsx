import { createElement as h } from 'react';
import { FIELD, FIELD_LABEL, FIELD_SINGLE, fieldHint, fieldInput } from '../_styles.ts';


export function TextField(props) {
  var id = props.id;
  var hintId = id + '-hint';
  var message = props.error || props.hint;
  var input = h('input', {
      id: id, className: fieldInput(props.error, FIELD_SINGLE, props.inputClassName), type: props.type || 'text', dir: props.dir,
      value: props.value, defaultValue: props.defaultValue, placeholder: props.placeholder,
      onChange: props.onChange, required: props.required, inputMode: props.inputMode,
      name: props.name, autoComplete: props.autoComplete, onBlur: props.onBlur, autoFocus: props.autoFocus, disabled: props.disabled,
      'aria-invalid': props.error ? 'true' : undefined,
      'aria-describedby': message ? hintId : undefined
    });
  // adornment: عنصر داخل الحقل (مثل زر إظهار كلمة المرور)
  return h('div', { className: FIELD, 'data-rl-field': '' },
    h('label', { className: FIELD_LABEL, htmlFor: id }, props.label),
    props.adornment ? h('div', { className: 'relative flex flex-col' }, input, props.adornment) : input,
    message ? h('span', { id: hintId, className: fieldHint(props.error) }, message) : null
  );
}
