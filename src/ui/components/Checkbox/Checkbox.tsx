import { createElement as h } from 'react';
import { cx } from '../../lib/cx.ts';
import { CHECK_DESC } from '../_styles.ts';


// ---- forms: Checkbox, Switch, Textarea, SearchInput, FilterBar ----
export function Checkbox(props) {
  return h('label', { className: cx('flex items-start gap-2 py-1', props.disabled ? 'cursor-not-allowed opacity-55' : 'cursor-pointer'), htmlFor: props.id },
    h('input', {
      id: props.id, type: 'checkbox', className: 'mt-0.5 size-4.5 flex-none cursor-pointer accent-primary', checked: props.checked, defaultChecked: props.defaultChecked,
      onChange: props.onChange, disabled: props.disabled, name: props.name, value: props.value
    }),
    h('span', { className: 'flex min-w-0 flex-col' },
      h('span', { className: 'text-sm/5.5 font-medium text-text' }, props.label),
      props.description ? h('span', { className: CHECK_DESC }, props.description) : null));
}
