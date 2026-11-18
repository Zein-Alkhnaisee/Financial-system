import { createElement as h } from 'react';
import { Button } from '../Button/Button.tsx';


export function FilterBar(props) {
  return h('div', { className: 'rl-filterbar', role: 'search' },
    h('div', { className: 'rl-filterbar-fields' }, props.children),
    props.onClear ? h(Button, { variant: 'ghost', size: 'sm', onClick: props.onClear }, props.clearLabel || 'مسح الفلاتر') : null,
    props.resultText ? h('span', { className: 'rl-filterbar-result' }, props.resultText) : null);
}
