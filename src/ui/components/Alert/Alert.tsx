import { createElement as h } from 'react';


// ---- feedback & frame: Alert, FormDialog, ThemeToggle, Header ----
var TONE = {
  info: 'bg-info-soft text-info',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger'
};
export function Alert(props) {
  var tone = props.tone || 'info';
  return h('div', { className: 'flex flex-wrap items-start justify-between gap-3 rounded-sm px-4 py-3 animate-page-in ' + TONE[tone], role: tone === 'danger' ? 'alert' : 'status' },
    h('div', { className: 'flex min-w-0 flex-[1_1_240px] flex-col gap-0.5' },
      props.title ? h('strong', { className: 'font-semibold' }, props.title) : null,
      props.children ? h('div', { className: 'text-text' }, props.children) : null),
    props.action || null);
}
