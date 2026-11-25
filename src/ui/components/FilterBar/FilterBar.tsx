import { createElement as h } from 'react';
import { Button } from '../Button/Button.tsx';


export function FilterBar(props) {
  return h('div', { className: 'flex flex-wrap items-end gap-3', role: 'search' },
    h('div', { className: 'flex min-w-0 flex-auto flex-wrap items-end gap-3 max-sm:[&_[data-rl-field]]:w-full sm:[&_[data-rl-field]]:min-w-40' }, props.children),
    props.onClear ? h(Button, { variant: 'ghost', size: 'sm', onClick: props.onClear }, props.clearLabel || 'مسح الفلاتر') : null,
    props.resultText ? h('span', { className: 'text-xs/5.5 text-text-muted' }, props.resultText) : null);
}
