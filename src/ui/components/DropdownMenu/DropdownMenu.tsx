import React, { createElement as h } from 'react';
import { cx } from '../../lib/cx.ts';


var TRIGGER = 'size-8 cursor-pointer rounded-sm border border-transparent bg-transparent text-lg leading-none text-text-muted hover:bg-surface-2 hover:text-text aria-expanded:bg-surface-2 aria-expanded:text-text';
export function DropdownMenu(props) {
  var st = React.useState(!!props.defaultOpen);
  var open = st[0], setOpen = st[1];
  var ref = React.useRef(null);
  var menuRef = React.useRef(null);
  var up = React.useState(false);
  var openUp = up[0], setOpenUp = up[1];
  // يفتح للأعلى إذا لم تكفِ المساحة أسفل الزر (مثل آخر صفوف الجدول)
  React.useLayoutEffect(function () {
    if (!open) { setOpenUp(false); return; }
    var trigger = ref.current, menu = menuRef.current;
    if (!trigger || !menu) return;
    var t = trigger.getBoundingClientRect();
    var needed = menu.offsetHeight + 12;
    var below = window.innerHeight - t.bottom;
    setOpenUp(below < needed && t.top > below);
  }, [open]);
  React.useEffect(function () {
    if (!open) return undefined;
    function onDoc(e) { if (ref.current && !ref.current.contains(e.target)) setOpen(false); }
    function onEsc(e) { if (e.key === 'Escape') setOpen(false); }
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onEsc);
    return function () { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onEsc); };
  }, [open]);
  var items = props.items || [];
  return h('div', { className: 'relative inline-block', ref: ref },
    h('button', {
      type: 'button', className: props.triggerClassName || TRIGGER, 'aria-haspopup': 'menu', 'aria-expanded': open ? 'true' : 'false',
      'aria-label': props.label || 'إجراءات', onClick: function () { setOpen(!open); }
    }, props.trigger || '⋯'),
    open ? h('div', { ref: menuRef, className: cx('absolute end-0 z-(--z-dropdown) flex min-w-45 flex-col rounded-sm border border-border bg-surface p-1 shadow-overlay', openUp ? 'bottom-full mb-1' : 'top-full mt-1'), role: 'menu' },
      props.header ? h('div', { className: 'mb-1 flex flex-col gap-0.5 border-b border-border px-3 py-2' }, props.header) : null,
      items.map(function (it) {
        return h(React.Fragment, { key: it.key },
          it.separatorBefore ? h('div', { className: 'my-1 h-px bg-border', role: 'separator' }) : null,
          h('button', {
            type: 'button', role: 'menuitem', disabled: it.disabled,
            className: cx('cursor-pointer rounded-[6px] border-0 bg-transparent px-3 py-2 text-start text-sm/5.5 focus-visible:bg-surface-2 focus-visible:outline-none enabled:hover:bg-surface-2 disabled:cursor-not-allowed disabled:text-text-muted', it.tone === 'danger' ? 'text-danger enabled:hover:bg-danger-soft' : 'text-text'),
            onClick: function () { setOpen(false); if (it.onSelect) it.onSelect(); }
          }, it.label));
      })) : null);
}
