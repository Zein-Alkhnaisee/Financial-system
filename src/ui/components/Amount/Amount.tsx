import { createElement as h } from 'react';
import { useAnimatedAmount } from '../../../hooks/useCountUp.ts';
import { cx } from '../../lib/cx.ts';


// Amounts arrive from the API as strings with 2 decimals. Format the string itself: never parse to a float, never round.
export function formatAmount(value) {
  var s = String(value == null ? '0' : value).trim();
  var neg = s.charAt(0) === '-';
  if (neg || s.charAt(0) === '+') s = s.slice(1);
  var parts = s.split('.');
  var intPart = (parts[0] || '0').replace(/^0+(?=\d)/, '');
  var dec = parts[1] || '';
  while (dec.length < 2) dec += '0';
  var grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  var isZero = /^0*$/.test(intPart + dec);
  return { negative: neg && !isZero, zero: isZero, text: grouped + '.' + dec };
}


var SIZE = {
  sm: 'text-[13px]',
  md: 'text-[14px] font-medium',
  lg: 'text-[18px] font-semibold',
  '2xl': 'text-2xl/8 font-semibold',
  xl: 'text-3xl/9.5 font-semibold'
};
var TONE = {
  positive: 'text-success',
  negative: 'text-danger',
  capital: 'text-capital',
  profit: 'text-success',
  warning: 'text-warning',
  heading: 'text-heading',
  'on-sidebar': 'text-on-sidebar',
  neutral: 'text-text'
};
export function Amount(props) {
  var size = props.size || 'md';
  var shouldAnimate = props.animate != null ? !!props.animate : (size === 'xl' || size === '2xl');
  var displayValue = useAnimatedAmount(String(props.value == null ? '0' : props.value), shouldAnimate);
  var f = formatAmount(displayValue);
  var tone = props.tone || 'auto';
  var cls;
  if (tone === 'auto') cls = f.zero ? 'neutral' : f.negative ? 'negative' : (props.showSign ? 'positive' : 'neutral');
  else cls = tone;
  var sign = f.negative ? '−' : (props.showSign && !f.zero ? '+' : '');
  return h('bdi', { dir: 'ltr', className: cx('whitespace-nowrap tabular-nums [unicode-bidi:isolate]', SIZE[size], TONE[cls], props.className) },
    sign + f.text,
    props.currency ? h('span', { className: cx('ms-1 text-[0.8em] font-normal', cls === 'on-sidebar' ? 'text-on-sidebar-muted' : 'text-text-muted') }, props.currency) : null);
}
