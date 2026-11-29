import { createElement as h, useLayoutEffect, useRef } from 'react';
import { cx } from '../../lib/cx.ts';


export function Tabs(props) {
  var tabs = props.tabs || [];
  var idx = 0, i;
  for (i = 0; i < tabs.length; i++) if (tabs[i].key === props.activeKey) idx = i;

  var listRef = useRef(null);
  var barRef = useRef(null);

  useLayoutEffect(function () {
    var list = listRef.current;
    var bar = barRef.current;
    if (!list || !bar) return undefined;
    function sync() {
      var activeBtn = list.querySelector('[aria-selected="true"]');
      if (!activeBtn) {
        bar.style.opacity = '0';
        return;
      }
      bar.style.opacity = '1';
      bar.style.width = activeBtn.offsetWidth + 'px';
      bar.style.transform = 'translateX(' + activeBtn.offsetLeft + 'px)';
    }
    sync();
    window.addEventListener('resize', sync);
    return function () { window.removeEventListener('resize', sync); };
  }, [idx, tabs.length]);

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
  return h('div', { ref: listRef, className: 'relative flex gap-1 overflow-x-auto overflow-y-hidden border-b border-border [scrollbar-width:none] [&::-webkit-scrollbar]:hidden', role: 'tablist', 'aria-label': props.label, onKeyDown: onKey },
    tabs.map(function (t, i) {
      var active = i === idx;
      return h('button', {
        key: t.key, id: (props.id || 'rl-tabs') + '-' + t.key, type: 'button', role: 'tab', 'aria-selected': active ? 'true' : 'false',
        tabIndex: active ? 0 : -1, className: cx('inline-flex cursor-pointer items-center gap-2 border-0 border-b-2 bg-transparent px-4 py-2 text-sm/5.5 whitespace-nowrap transition-colors duration-(--duration-fast) focus-visible:-outline-offset-2 focus-visible:rounded-sm', active ? 'border-transparent font-semibold text-primary-text' : 'border-transparent font-medium text-text-muted hover:text-text'),
        onClick: function () { if (props.onChange) props.onChange(t.key); }
      }, t.label, t.count != null ? h('span', { className: cx('rounded-full px-1.5 text-xs/4.5 tabular-nums transition-colors duration-(--duration-fast)', active ? 'bg-primary-soft text-primary-text' : 'bg-surface-2 text-text-muted') }, String(t.count)) : null);
    }),
    h('span', {
      ref: barRef,
      'aria-hidden': 'true',
      className: 'pointer-events-none absolute bottom-0 left-0 h-0.5 rounded-full bg-primary-text opacity-0 transition-[transform,width,opacity] duration-(--duration-base) ease-[cubic-bezier(0.22,1,0.36,1)]',
    }));
}
