import React, { createElement as h } from 'react';
import { cx } from '../../utils.ts';


var THEMES = [['light', 'فاتح'], ['dark', 'داكن'], ['system', 'حسب النظام']];
export function ThemeToggle(props) {
  var st = React.useState(props.defaultValue || 'system');
  var value = props.value || st[0];
  return h('div', { className: 'rl-seg', role: 'radiogroup', 'aria-label': 'وضع العرض' }, THEMES.map(function (t) {
    var on = t[0] === value;
    return h('button', {
      key: t[0], type: 'button', role: 'radio', 'aria-checked': on ? 'true' : 'false', className: cx('rl-seg-btn', on && 'rl-seg-on'),
      onClick: function () { if (!props.value) st[1](t[0]); if (props.onChange) props.onChange(t[0]); }
    }, t[1]);
  }));
}
