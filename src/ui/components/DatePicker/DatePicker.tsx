import { createElement as h } from 'react';
import { fieldShell, describe } from '../_field.ts';
import { FIELD_SINGLE, fieldInput } from '../_styles.ts';
import { cx } from '../../lib/cx.ts';

/** YYYY-MM-DD ← MM/DD/YYYY بأرقام لاتينية دائمًا (المتصفح يعرض الأرقام بلغة النظام، ونريدها LTR ثابتة) */
function display(value) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  return m ? m[2] + '/' + m[3] + '/' + m[1] : '';
}

export function DatePicker(props) {
  var shown = display(props.value !== undefined ? props.value : props.defaultValue);
  return fieldShell(props, h('div', { className: 'relative' },
    h('input', Object.assign({
      id: props.id, type: 'date', dir: 'ltr', lang: 'en-US',
      className: cx(fieldInput(props.error, FIELD_SINGLE), 'pe-10 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0', shown && 'text-transparent'),
      value: props.value, defaultValue: props.defaultValue,
      min: props.min, max: props.max, onChange: props.onChange, required: props.required
    }, describe(props))),
    h('svg', { viewBox: '0 0 24 24', width: 16, height: 16, 'aria-hidden': 'true', className: 'pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-muted' },
      h('rect', { x: 3, y: 5, width: 18, height: 16, rx: 2, fill: 'none', stroke: 'currentColor', strokeWidth: 1.75 }),
      h('path', { d: 'M8 3v4M16 3v4M3 10h18', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round' })),
    shown ? h('span', { dir: 'ltr', 'aria-hidden': 'true', className: 'pointer-events-none absolute inset-y-0 left-3 flex items-center text-base/6 text-text tabular-nums' }, shown) : null));
}
