import { createElement as h } from 'react';
import { cx } from '../../lib/cx.ts';


var VARIANT = {
  primary: 'border-transparent bg-gradient-to-b from-primary to-primary-hover font-medium text-on-primary shadow-[0_2px_6px_-2px_rgba(86,39,129,0.45),inset_0_1px_0_rgba(255,255,255,0.16)] enabled:hover:brightness-105 enabled:hover:shadow-card-hover',
  secondary: 'border-border-control/75 bg-surface font-medium text-text shadow-2xs enabled:hover:bg-surface-2 enabled:hover:border-primary/45',
  accent: 'border-transparent bg-gradient-to-b from-[#F9C646] to-accent font-semibold text-on-accent shadow-[0_3px_10px_-3px_rgba(243,179,41,0.55),inset_0_1px_0_rgba(255,255,255,0.4)] enabled:hover:brightness-105 enabled:hover:shadow-[0_8px_20px_-4px_rgba(243,179,41,0.55)]',
  ghost: 'border-transparent bg-transparent font-medium text-primary-text enabled:hover:bg-primary-soft',
  danger: 'border-danger/70 bg-surface font-medium text-danger enabled:hover:bg-danger-soft enabled:hover:border-danger'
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
    className: cx('inline-flex cursor-pointer items-center gap-1 rounded-sm border transition-[background-color,border-color,color,box-shadow,transform] duration-(--duration-fast) enabled:active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55', VARIANT[variant], size === 'sm' ? SIZE.sm : SIZE.md, props.className),
    disabled: props.disabled || props.loading,
    'aria-busy': props.loading ? 'true' : undefined
  }), props.loading ? (props.loadingText || 'جارٍ الحفظ…') : props.children);
}
