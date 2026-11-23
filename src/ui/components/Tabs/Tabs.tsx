import { createElement as h } from 'react';
import { cx } from '../../lib/cx.ts';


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
  return h('div', { className: 'flex gap-1 overflow-x-auto overflow-y-hidden border-b border-border [scrollbar-width:none] [&::-webkit-scrollbar]:hidden', role: 'tablist', 'aria-label': props.label, onKeyDown: onKey },
    tabs.map(function (t, i) {
      var active = i === idx;
      return h('button', {
        key: t.key, id: (props.id || 'rl-tabs') + '-' + t.key, type: 'button', role: 'tab', 'aria-selected': active ? 'true' : 'false',
        tabIndex: active ? 0 : -1, className: cx('inline-flex cursor-pointer items-center gap-2 border-0 border-b-2 bg-transparent px-4 py-2 text-sm/5.5 whitespace-nowrap focus-visible:-outline-offset-2 focus-visible:rounded-sm', active ? 'border-primary-text font-semibold text-primary-text' : 'border-transparent font-medium text-text-muted hover:text-text'),
        onClick: function () { if (props.onChange) props.onChange(t.key); }
      }, t.label, t.count != null ? h('span', { className: cx('rounded-full px-1.5 text-xs/4.5 tabular-nums', active ? 'bg-primary-soft text-primary-text' : 'bg-surface-2 text-text-muted') }, String(t.count)) : null);
    }));
}
