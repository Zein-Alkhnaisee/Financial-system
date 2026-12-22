import React, { createElement as h } from 'react';
import { cx } from '../../utils.ts';


var THEMES = [['light', 'فاتح'], ['dark', 'داكن'], ['system', 'حسب النظام']];
export function ThemeToggle(props) {
  var st = React.useState(props.defaultValue || 'system');
  var value = props.value || st[0];
  return h('div', { className: 'inline-flex gap-0.5 rounded-sm border border-border bg-surface-2 p-0.5', role: 'radiogroup', 'aria-label': 'وضع العرض' }, THEMES.map(function (t) {
    var on = t[0] === value;
    return h('button', {
      key: t[0], type: 'button', role: 'radio', 'aria-checked': on ? 'true' : 'false', className: cx('cursor-pointer rounded-[6px] border-0 px-2.5 py-1 text-xs/5.5 font-medium whitespace-nowrap focus-visible:outline-offset-1', on ? 'bg-surface text-primary-text shadow-card' : 'bg-transparent text-text-muted hover:text-text'),
      onClick: function () { if (!props.value) st[1](t[0]); if (props.onChange) props.onChange(t[0]); }
    }, t[1]);
  }));
}
