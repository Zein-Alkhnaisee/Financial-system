import { createElement as h } from 'react';


export function Toast(props) {
  var tone = props.tone || 'success';
  return h('div', { className: 'rl-toast rl-toast-' + tone, role: tone === 'danger' ? 'alert' : 'status' },
    h('span', { className: 'rl-toast-msg' }, props.message),
    props.onClose ? h('button', { type: 'button', className: 'rl-toast-close', 'aria-label': 'إغلاق', onClick: props.onClose }, '×') : null);
}
