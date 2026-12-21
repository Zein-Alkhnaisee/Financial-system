import { createElement as h } from 'react';
import { useAnimatedInteger } from '../../../hooks/useCountUp.ts';
import { cx } from '../../lib/cx.ts';


var ACCENT_ICON = {
  primary: 'bg-primary-soft text-primary-text',
  capital: 'bg-capital-soft text-capital',
  profit: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning'
};

var ACCENT_BAR = {
  primary: 'before:bg-primary/65',
  capital: 'before:bg-capital',
  profit: 'before:bg-success',
  warning: 'before:bg-accent'
};

// outlined: إطار كامل بلون البطاقة بدل الشريط العلوي (02 الرئيسية)
var ACCENT_BORDER = {
  primary: 'border-primary/70!',
  capital: 'border-accent!',
  profit: 'border-success/70!',
  warning: 'border-accent!'
};

export function StatCard(props) {
  var isNum = typeof props.value === 'number';
  var animatedNum = useAnimatedInteger(isNum ? props.value : 0, isNum);
  var renderedValue = isNum ? animatedNum : props.value;
  var accent = props.accent;
  return h('div', {
    className: cx(
      'relative flex min-w-0 flex-col gap-1.5 overflow-hidden rounded-md border border-border bg-surface px-4 py-4 shadow-card transition-[transform,box-shadow,border-color] duration-(--duration-base) ease-out hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-card-hover sm:px-6 sm:py-5',
      accent && (props.outlined ? ACCENT_BORDER[accent] : 'before:absolute before:inset-x-0 before:top-0 before:h-0.5 ' + ACCENT_BAR[accent]),
      props.className
    )
  },
    h('header', { className: 'flex items-center justify-between gap-2' },
      h('span', { className: 'text-sm/5.5 font-medium text-text-muted' }, props.label),
      props.icon ? h('span', { className: cx('inline-flex size-8 flex-none items-center justify-center rounded-[10px]', ACCENT_ICON[accent || 'primary']), 'aria-hidden': 'true' }, props.icon) : null),
    h('span', { className: 'text-3xl/9.5 font-semibold text-heading tabular-nums' }, renderedValue),
    props.secondary && props.secondary.length ? h('ul', { className: 'mt-1 flex flex-col [&_bdi]:font-semibold' }, props.secondary.map(function (node, i) { return h('li', { key: i, className: 'flex border-t border-dotted border-border py-2.5 last:pb-0.5' }, node); })) : null,
    props.hint ? h('span', { className: 'text-xs/5.5 text-text-muted' }, props.hint) : null);
}