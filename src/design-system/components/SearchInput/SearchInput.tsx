import { createElement as h } from 'react';


function SearchIcon() {
  return h('svg', { className: 'rl-search-icon', viewBox: '0 0 24 24', width: 16, height: 16, 'aria-hidden': 'true' },
    h('circle', { cx: 11, cy: 11, r: 7, fill: 'none', stroke: 'currentColor', strokeWidth: 1.75 }),
    h('path', { d: 'M20 20l-3.5-3.5', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round' }));
}
export function SearchInput(props) {
  return h('div', { className: 'rl-search' },
    h('label', { className: 'rl-sr-only', htmlFor: props.id }, props.label || 'بحث'),
    h(SearchIcon),
    h('input', {
      id: props.id, type: 'search', className: 'rl-field-input rl-search-input', value: props.value, defaultValue: props.defaultValue,
      placeholder: props.placeholder || 'بحث بالاسم أو رقم الهاتف', onChange: props.onChange
    }));
}
