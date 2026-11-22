import React, { createElement as h } from 'react';
import { cx } from '../../utils.ts';


export function DropdownMenu(props) {
  var st = React.useState(!!props.defaultOpen);
  var open = st[0], setOpen = st[1];
  var ref = React.useRef(null);
  React.useEffect(function () {
    if (!open) return undefined;
    function onDoc(e) { if (ref.current && !ref.current.contains(e.target)) setOpen(false); }
    function onEsc(e) { if (e.key === 'Escape') setOpen(false); }
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onEsc);
    return function () { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onEsc); };
  }, [open]);
  var items = props.items || [];
  return h('div', { className: 'rl-menu', ref: ref },
    h('button', {
      type: 'button', className: props.triggerClassName || 'rl-menu-trigger', 'aria-haspopup': 'menu', 'aria-expanded': open ? 'true' : 'false',
      'aria-label': props.label || 'إجراءات', onClick: function () { setOpen(!open); }
    }, props.trigger || '⋯'),
    open ? h('div', { className: 'rl-menu-list', role: 'menu' },
      props.header ? h('div', { className: 'rl-menu-head' }, props.header) : null,
      items.map(function (it) {
        return h(React.Fragment, { key: it.key },
          it.separatorBefore ? h('div', { className: 'rl-menu-sep', role: 'separator' }) : null,
          h('button', {
            type: 'button', role: 'menuitem', disabled: it.disabled,
            className: cx('rl-menu-item', it.tone === 'danger' && 'rl-menu-danger'),
            onClick: function () { setOpen(false); if (it.onSelect) it.onSelect(); }
          }, it.label));
      })) : null);
}
