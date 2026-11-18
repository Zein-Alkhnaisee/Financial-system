import { createElement as h } from 'react';
import { cx } from '../../utils.ts';


export function Tabs(props) {
  var tabs = props.tabs || [];
  var idx = 0, i;
  for (i = 0; i < tabs.length; i++) if (tabs[i].key === props.activeKey) idx = i;
  function onKey(e) {
    // RTL: the next tab sits to the left
    var d = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0;
    if (!d || !props.onChange) return;
    e.preventDefault();
    var n = (idx + d + tabs.length) % tabs.length;
    props.onChange(tabs[n].key);
    var el = document.getElementById((props.id || 'rl-tabs') + '-' + tabs[n].key);
    if (el) el.focus();
  }
  return h('div', { className: 'rl-tabs', role: 'tablist', 'aria-label': props.label, onKeyDown: onKey },
    tabs.map(function (t, i) {
      var active = i === idx;
      return h('button', {
        key: t.key, id: (props.id || 'rl-tabs') + '-' + t.key, type: 'button', role: 'tab', 'aria-selected': active ? 'true' : 'false',
        tabIndex: active ? 0 : -1, className: cx('rl-tab', active && 'rl-tab-active'),
        onClick: function () { if (props.onChange) props.onChange(t.key); }
      }, t.label, t.count != null ? h('span', { className: 'rl-tab-count rl-num' }, String(t.count)) : null);
    }));
}
