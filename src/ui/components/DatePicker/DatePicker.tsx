import { createElement as h, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fieldShell, describe } from '../_field.ts';
import { FIELD_SINGLE, fieldInput } from '../_styles.ts';
import { cx } from '../../lib/cx.ts';

const INDICATOR = 'pe-10 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0';
/** يخفي نص المتصفح وتظليل الجزء المحدد منه */
const NATIVE_HIDDEN = 'text-transparent [&::-webkit-datetime-edit-day-field:focus]:bg-transparent [&::-webkit-datetime-edit-month-field:focus]:bg-transparent [&::-webkit-datetime-edit-year-field:focus]:bg-transparent [&::-webkit-datetime-edit-day-field:focus]:text-transparent [&::-webkit-datetime-edit-month-field:focus]:text-transparent [&::-webkit-datetime-edit-year-field:focus]:text-transparent';

/** DD/MM/YYYY بأرقام لاتينية دائمًا (المتصفح يعرض الأرقام بلغة النظام، ونريدها LTR ثابتة) */
function display(value) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  return m ? m[3] + '/' + m[2] + '/' + m[1] : '';
}

/**
 * Chrome بالعربية يرسم «يوم/شهر/سنة» بحروف معكوسة ولا يصلحه CSS، فنعرض نصنا فوق الحقل.
 * نص المتصفح يظهر فقط أثناء الكتابة بلوحة المفاتيح، ليرى المستخدم ما يكتبه.
 */
export function DatePicker(props) {
  const { t, i18n } = useTranslation();
  const [typing, setTyping] = useState(false);
  var shown = display(props.value !== undefined ? props.value : props.defaultValue);
  return fieldShell(props, h('div', { className: 'relative' },
    h('input', Object.assign({
      id: props.id, type: 'date', dir: 'ltr', lang: 'en-US',
      className: cx(fieldInput(props.error, FIELD_SINGLE), INDICATOR, !typing && NATIVE_HIDDEN),
      value: props.value, defaultValue: props.defaultValue,
      min: props.min, max: props.max, onChange: props.onChange, required: props.required,
      onKeyDown: function (e) { if (/^\d$|^Arrow(Up|Down)$|^Backspace$/.test(e.key)) setTyping(true); },
      onBlur: function () { setTyping(false); }
    }, describe(props))),
    h('svg', { viewBox: '0 0 24 24', width: 16, height: 16, 'aria-hidden': 'true', className: 'pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-muted' },
      h('rect', { x: 3, y: 5, width: 18, height: 16, rx: 2, fill: 'none', stroke: 'currentColor', strokeWidth: 1.75 }),
      h('path', { d: 'M8 3v4M16 3v4M3 10h18', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round' })),
    typing ? null : h('span', {
      dir: shown ? 'ltr' : i18n.dir(), 'aria-hidden': 'true',
      className: cx('pointer-events-none absolute inset-y-0 left-3 flex items-center tabular-nums', shown ? 'text-base/6 text-text' : 'text-sm/6 text-text-muted')
    }, shown || t('common.datePlaceholder'))));
}
