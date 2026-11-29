import React, { createElement as h } from 'react';
import { createPortal } from 'react-dom';
import { cx } from '../../lib/cx.ts';


var TRIGGER = 'size-8 cursor-pointer rounded-sm border border-transparent bg-transparent text-lg leading-none text-text-muted transition-colors hover:bg-surface-2 hover:text-text aria-expanded:bg-surface-2 aria-expanded:text-text';
var GAP = 6;
var EDGE = 8;

function positionMenu(trigger, menu) {
  var t = trigger.getBoundingClientRect();
  var vw = window.innerWidth || document.documentElement.clientWidth || 1024;
  var vh = window.innerHeight || document.documentElement.clientHeight || 768;

  var maxH = Math.max(120, vh - EDGE * 2);
  menu.style.maxHeight = maxH + 'px';

  var mRect = menu.getBoundingClientRect();
  var menuW = mRect.width || menu.offsetWidth || 180;
  var menuH = Math.min(mRect.height || menu.offsetHeight || 0, maxH);

  var spaceBelow = vh - t.bottom - EDGE;
  var spaceAbove = t.top - EDGE;
  var needed = menuH + GAP;
  var openUp = spaceBelow < needed && spaceAbove > spaceBelow;

  var rawTop = openUp ? t.top - menuH - GAP : t.bottom + GAP;
  var top = Math.max(EDGE, Math.min(rawTop, vh - menuH - EDGE));

  var dir = (window.getComputedStyle && window.getComputedStyle(trigger).direction) || document.documentElement.dir || 'rtl';
  var isRtl = dir === 'rtl';
  // محاذاة حافة النهاية (end-0): يسار الزر في RTL ويمينه في LTR
  var rawLeft = isRtl ? t.left : t.right - menuW;
  var left = Math.max(EDGE, Math.min(rawLeft, vw - menuW - EDGE));

  menu.style.top = Math.round(top) + 'px';
  menu.style.left = Math.round(left) + 'px';
  menu.style.visibility = 'visible';
  menu.dataset.placement = openUp ? 'top' : 'bottom';
}

export function DropdownMenu(props) {
  var st = React.useState(!!props.defaultOpen);
  var open = st[0], setOpen = st[1];
  var ref = React.useRef(null);
  var triggerRef = React.useRef(null);
  var menuRef = React.useRef(null);

  // تموضع القائمة خارج حاويات الجداول (Portal + fixed) لتجنّب القص مع التمرير
  React.useLayoutEffect(function () {
    if (!open) return undefined;
    var trigger = triggerRef.current || ref.current;
    var menu = menuRef.current;
    if (!trigger || !menu) return undefined;

    positionMenu(trigger, menu);

    function onReposition(e) {
      var tr = triggerRef.current || ref.current;
      var mn = menuRef.current;
      if (!tr || !mn) return;
      if (e && e.type === 'scroll') {
        if (mn.contains(e.target)) return;
        var r = tr.getBoundingClientRect();
        var hasBox = r.width > 0 || r.height > 0;
        var outOfView = r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth;
        if (hasBox && outOfView) {
          setOpen(false);
          return;
        }
      }
      positionMenu(tr, mn);
    }

    window.addEventListener('resize', onReposition);
    window.addEventListener('scroll', onReposition, true);
    return function () {
      window.removeEventListener('resize', onReposition);
      window.removeEventListener('scroll', onReposition, true);
    };
  }, [open]);

  React.useEffect(function () {
    if (!open) return undefined;
    function onDoc(e) {
      var insideTrigger = ref.current && ref.current.contains(e.target);
      var insideMenu = menuRef.current && menuRef.current.contains(e.target);
      if (!insideTrigger && !insideMenu) setOpen(false);
    }
    function onKey(e) {
      if (e.key === 'Escape') {
        setOpen(false);
        if (triggerRef.current) triggerRef.current.focus();
        return;
      }
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && menuRef.current) {
        var nodes = Array.from(
          menuRef.current.querySelectorAll('[role="menuitem"]:not(:disabled)'),
        ) as HTMLElement[];
        if (!nodes.length) return;
        e.preventDefault();
        var idx = nodes.indexOf(document.activeElement as HTMLElement);
        var next = e.key === 'ArrowDown'
          ? (idx + 1) % nodes.length
          : (idx <= 0 ? nodes.length - 1 : idx - 1);
        nodes[next].focus();
      }
    }
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return function () {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  var items = props.items || [];
  var menuNode = open
    ? h('div', {
        ref: menuRef,
        role: 'menu',
        style: { position: 'fixed', top: 0, left: 0, visibility: 'hidden' },
        onClick: function (e) { e.stopPropagation(); },
        className: 'z-40 flex min-w-45 flex-col overflow-y-auto rounded-sm border border-border bg-surface p-1 shadow-overlay animate-dropdown-in origin-top data-[placement=top]:origin-bottom',
      },
      props.header ? h('div', { className: 'mb-1 flex flex-col gap-0.5 border-b border-border px-3 py-2' }, props.header) : null,
      items.map(function (it) {
        return h(React.Fragment, { key: it.key },
          it.separatorBefore ? h('div', { className: 'my-1 h-px bg-border', role: 'separator' }) : null,
          h('button', {
            type: 'button', role: 'menuitem', disabled: it.disabled,
            className: cx('cursor-pointer rounded-[6px] border-0 bg-transparent px-3 py-2 text-start text-sm/5.5 transition-colors focus-visible:bg-surface-2 focus-visible:outline-none enabled:hover:bg-surface-2 disabled:cursor-not-allowed disabled:text-text-muted', it.tone === 'danger' ? 'text-danger enabled:hover:bg-danger-soft' : 'text-text'),
            onClick: function () { setOpen(false); if (it.onSelect) it.onSelect(); }
          }, it.label));
      }))
    : null;

  return h('div', { className: 'relative inline-block', ref: ref },
    h('button', {
      ref: triggerRef,
      type: 'button', className: props.triggerClassName || TRIGGER, 'aria-haspopup': 'menu', 'aria-expanded': open ? 'true' : 'false',
      'aria-label': props.label || 'إجراءات', onClick: function () { setOpen(!open); }
    }, props.trigger || '⋯'),
    menuNode && typeof document !== 'undefined' ? createPortal(menuNode, document.body) : menuNode);
}
