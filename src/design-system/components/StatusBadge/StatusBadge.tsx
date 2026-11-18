import { createElement as h } from 'react';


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
  return h('span', { className: 'rl-badge rl-badge-' + s[0] }, props.label || s[1]);
}
