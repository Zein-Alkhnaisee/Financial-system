import { createElement as h } from 'react';
import { fieldShell, describe } from '../_field.ts';


var COUNTRIES = [
  { code: '+963', label: 'سوريا' }, { code: '+961', label: 'لبنان' }, { code: '+962', label: 'الأردن' },
  { code: '+971', label: 'الإمارات' }, { code: '+966', label: 'السعودية' }, { code: '+90', label: 'تركيا' }, { code: '+49', label: 'ألمانيا' }
];
export function PhoneInput(props) {
  var countries = props.countries || COUNTRIES;
  return fieldShell(props, h('div', { className: 'rl-phone', dir: 'ltr' },
    h('select', {
      className: 'rl-field-input rl-select rl-phone-code', 'aria-label': 'رمز الدولة',
      value: props.countryCode, defaultValue: props.countryCode ? undefined : (props.defaultCountryCode || '+963'),
      onChange: props.onCountryChange
    }, countries.map(function (c) { return h('option', { key: c.code, value: c.code }, c.code + ' ' + c.label); })),
    h('input', Object.assign({
      id: props.id, type: 'tel', inputMode: 'tel', autoComplete: 'tel-national', className: 'rl-field-input',
      value: props.value, defaultValue: props.defaultValue, placeholder: props.placeholder, onChange: props.onChange, required: props.required
    }, describe(props)))));
}
