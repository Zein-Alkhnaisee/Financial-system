import { createElement as h } from 'react';


var TONE = {
  success: 'before:bg-success',
  danger: 'before:bg-danger',
  info: 'before:bg-info',
  warning: 'before:bg-warning'
};
export function Toast(props) {
  var tone = props.tone || 'success';
  return h('div', { className: 'box-border flex max-w-105 items-center gap-3 rounded-sm border border-border bg-surface px-4 py-3 text-text shadow-overlay animate-toast-in before:size-2 before:flex-none before:rounded-full ' + TONE[tone], role: tone === 'danger' ? 'alert' : 'status' },
    h('span', { className: 'min-w-0 flex-auto' }, props.message),
    props.onClose ? h('button', { type: 'button', className: 'cursor-pointer rounded-sm border-0 bg-transparent px-1.5 py-0.5 text-lg leading-none text-text-muted transition-colors duration-(--duration-fast) hover:bg-surface-2 hover:text-text', 'aria-label': 'إغلاق', onClick: props.onClose }, '×') : null);
}
