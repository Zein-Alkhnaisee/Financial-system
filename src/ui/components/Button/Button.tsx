import { createElement as h } from 'react';
import { cx } from '../../lib/cx.ts';


var VARIANT = {
  primary: 'border-transparent bg-primary font-medium text-on-primary enabled:hover:bg-primary-hover',
  secondary: 'border-border-control bg-surface font-medium text-text enabled:hover:bg-surface-2',
  accent: 'border-transparent bg-accent font-semibold text-on-accent enabled:hover:bg-accent-hover',
  ghost: 'border-transparent bg-transparent font-medium text-primary-text enabled:hover:bg-primary-soft',
  danger: 'border-danger bg-surface font-medium text-danger enabled:hover:bg-danger-soft'
};
var SIZE = {
  md: 'h-9 px-4 text-sm/5',
  sm: 'h-7.5 px-3 text-[13px]/5'
};
export function Button(props) {
  var variant = props.variant || 'primary';
  var size = props.size || 'md';
  var rest = Object.assign({}, props);
  delete rest.variant; delete rest.size; delete rest.loading; delete rest.loadingText; delete rest.className;
  return h('button', Object.assign({ type: 'button' }, rest, {
    className: cx('inline-flex cursor-pointer items-center gap-1 rounded-sm border disabled:cursor-not-allowed disabled:opacity-55', VARIANT[variant], size === 'sm' ? SIZE.sm : SIZE.md, props.className),
    disabled: props.disabled || props.loading,
    'aria-busy': props.loading ? 'true' : undefined
  }), props.loading ? (props.loadingText || 'جارٍ الحفظ…') : props.children);
}
