import { createElement as h } from 'react';
import { cx } from '../../utils.ts';


export function TextField(props) {
  var id = props.id;
  var hintId = id + '-hint';
  var message = props.error || props.hint;
  return h('div', { className: cx('rl-field', props.error && 'rl-field-error') },
    h('label', { className: 'rl-field-label', htmlFor: id }, props.label),
    h('input', {
      id: id, className: 'rl-field-input', type: props.type || 'text', dir: props.dir,
      value: props.value, defaultValue: props.defaultValue, placeholder: props.placeholder,
      onChange: props.onChange, required: props.required, inputMode: props.inputMode,
      name: props.name, autoComplete: props.autoComplete,
      'aria-invalid': props.error ? 'true' : undefined,
      'aria-describedby': message ? hintId : undefined
    }),
    message ? h('span', { id: hintId, className: 'rl-field-hint' }, message) : null
  );
}
