import { createElement as h } from 'react';
import { cx } from '../../utils.ts';


// ---- forms: Checkbox, Switch, Textarea, SearchInput, FilterBar ----
export function Checkbox(props) {
  return h('label', { className: cx('rl-check', props.disabled && 'rl-check-disabled'), htmlFor: props.id },
    h('input', {
      id: props.id, type: 'checkbox', className: 'rl-check-input', checked: props.checked, defaultChecked: props.defaultChecked,
      onChange: props.onChange, disabled: props.disabled, name: props.name, value: props.value
    }),
    h('span', { className: 'rl-check-text' },
      h('span', { className: 'rl-check-label' }, props.label),
      props.description ? h('span', { className: 'rl-check-desc' }, props.description) : null));
}
