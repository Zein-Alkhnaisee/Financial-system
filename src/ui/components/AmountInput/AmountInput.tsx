import type { ChangeEvent, FocusEvent } from 'react';
import { fieldShell } from '../_field.ts';
import { FIELD_SINGLE, fieldInput } from '../_styles.ts';
import { cx } from '../../lib/cx.ts';

export interface AmountInputProps {
  id: string;
  label: string;
  /** المبلغ كنص (مثل "10000.00") — لا يُحوَّل أبدًا إلى number */
  value: string;
  onValueChange: (value: string) => void;
  /** رمز العملة يظهر داخل الحقل (USD / EUR / …) */
  currency?: string;
  hint?: string;
  error?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  /** عدد الخانات العشرية المسموحة (الافتراضي 2) */
  decimals?: number;
  onBlur?: (e: FocusEvent<HTMLInputElement>) => void;
}

/**
 * ينظّف ما يكتبه المستخدم إلى صيغة مبلغ نصية: أرقام لاتينية، فاصلة عشرية واحدة،
 * وبحدّ أقصى `decimals` خانات بعدها. يحوّل الأرقام العربية/الفارسية ويحذف فواصل الآلاف.
 */
export function sanitizeAmountInput(raw: string, decimals = 2): string {
  const latin = raw
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٫]/g, '.')
    .replace(/[^\d.]/g, '');
  const [intPart, ...rest] = latin.split('.');
  if (rest.length === 0 || decimals === 0) return intPart;
  return `${intPart}.${rest.join('').slice(0, decimals)}`;
}

/** يكمل المبلغ إلى صيغة ثابتة ("1500" → "1500.00") عند مغادرة الحقل */
export function normalizeAmount(value: string, decimals = 2): string {
  if (!value || value === '.') return '';
  const [intPart = '', dec = ''] = value.split('.');
  const cleanInt = intPart.replace(/^0+(?=\d)/, '') || '0';
  return decimals === 0 ? cleanInt : `${cleanInt}.${dec.padEnd(decimals, '0')}`;
}

/** حقل إدخال مبلغ مالي: يحفظ القيمة نصًا، باتجاه LTR، مع رمز العملة داخله */
export function AmountInput(props: AmountInputProps) {
  const decimals = props.decimals ?? 2;

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    props.onValueChange(sanitizeAmountInput(e.target.value, decimals));
  }

  function handleBlur(e: FocusEvent<HTMLInputElement>) {
    const normalized = normalizeAmount(props.value, decimals);
    if (normalized !== props.value) props.onValueChange(normalized);
    props.onBlur?.(e);
  }

  return fieldShell(
    props,
    <div className="relative" dir="ltr">
      <input
        id={props.id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        dir="ltr"
        className={cx(fieldInput(props.error, FIELD_SINGLE), 'tabular-nums', props.currency && 'pe-14')}
        value={props.value}
        placeholder={props.placeholder ?? '0.00'}
        required={props.required}
        disabled={props.disabled}
        onChange={handleChange}
        onBlur={handleBlur}
        aria-invalid={props.error ? true : undefined}
        aria-describedby={props.error || props.hint ? `${props.id}-hint` : undefined}
      />
      {props.currency ? (
        <span className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-xs/4.5 font-medium text-text-muted">
          {props.currency}
        </span>
      ) : null}
    </div>,
  );
}
