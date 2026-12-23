import { createElement as h } from 'react';


var TONE = {
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-info-soft text-info',
  neutral: 'bg-surface-2 text-text-muted'
};
var STATUS = {
  pending: ['warning', 'معلّق'],
  approved: ['success', 'معتمد'],
  completed: ['success', 'مكتمل'],
  processing: ['info', 'قيد المعالجة'],
  rejected: ['danger', 'مرفوض'],
  active: ['success', 'نشط'],
  suspended: ['danger', 'موقوف'],
  invited: ['info', 'تمت الدعوة'],
  expired: ['neutral', 'منتهية'],
  closed: ['neutral', 'مغلق']
};
export function StatusBadge(props) {
  var s = STATUS[props.status] || ['neutral', props.status];
  var live = props.status === 'pending' || props.status === 'processing';
  return h('span', { className: 'inline-flex items-center gap-1.5 rounded-full px-2.5 text-xs/5 font-medium whitespace-nowrap before:size-1.5 before:rounded-full before:bg-current ' + (live ? 'before:animate-status-pulse ' : '') + TONE[s[0]] + (props.className ? ' ' + props.className : '') }, props.label || s[1]);
}
