import { createElement as h } from 'react';
import { FIELD_SINGLE, fieldInput } from '../_styles.ts';


function SearchIcon() {
  return h('svg', { className: 'pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-text-muted', viewBox: '0 0 24 24', width: 16, height: 16, 'aria-hidden': 'true' },
    h('circle', { cx: 11, cy: 11, r: 7, fill: 'none', stroke: 'currentColor', strokeWidth: 1.75 }),
    h('path', { d: 'M20 20l-3.5-3.5', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round' }));
}
export function SearchInput(props) {
  return h('div', { className: 'relative max-w-90 min-w-0 flex-[1_1_240px]' },
    h('label', { className: 'sr-only', htmlFor: props.id }, props.label || 'بحث'),
    h(SearchIcon),
    h('input', {
      id: props.id, type: 'search', className: fieldInput(false, FIELD_SINGLE, 'ps-9'), value: props.value, defaultValue: props.defaultValue,
      placeholder: props.placeholder || 'بحث بالاسم أو رقم الهاتف', onChange: props.onChange
    }));
}
