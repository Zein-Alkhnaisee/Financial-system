import { createElement as h } from 'react';
import { cx } from '../../utils.ts';


export function Button(props) {
  var variant = props.variant || 'primary';
  var size = props.size || 'md';
  var rest = Object.assign({}, props);
  delete rest.variant; delete rest.size; delete rest.loading; delete rest.loadingText; delete rest.className;
  return h('button', Object.assign({ type: 'button' }, rest, {
    className: cx('rl-btn', 'rl-btn-' + variant, size === 'sm' && 'rl-btn-sm', props.className),
    disabled: props.disabled || props.loading,
    'aria-busy': props.loading ? 'true' : undefined
  }), props.loading ? (props.loadingText || 'جارٍ الحفظ…') : props.children);
}
