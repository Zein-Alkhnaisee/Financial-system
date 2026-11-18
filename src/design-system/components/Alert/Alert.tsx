import { createElement as h } from 'react';


// ---- feedback & frame: Alert, FormDialog, ThemeToggle, Header ----
export function Alert(props) {
  var tone = props.tone || 'info';
  return h('div', { className: 'rl-alert rl-alert-' + tone, role: tone === 'danger' ? 'alert' : 'status' },
    h('div', { className: 'rl-alert-text' },
      props.title ? h('strong', { className: 'rl-alert-title' }, props.title) : null,
      props.children ? h('div', { className: 'rl-alert-body' }, props.children) : null),
    props.action || null);
}
