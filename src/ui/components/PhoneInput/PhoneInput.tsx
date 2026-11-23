import { useState, type ChangeEvent, type FocusEvent } from 'react';
import { AsYouType } from 'libphonenumber-js';
import { fieldShell } from '../_field.ts';
import { FIELD_SINGLE, fieldInput } from '../_styles.ts';
import { cx } from '../../lib/cx.ts';
import { CountrySelect } from '../CountrySelect/CountrySelect.tsx';
import { COUNTRIES, findByDial, findByIso, type CountryOption } from '../CountrySelect/countries.ts';

export interface PhoneInputProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  /** الرقم المحلي (بدون رمز الدولة) */
  value?: string;
  defaultValue?: string;
  onChange?: (e: ChangeEvent<HTMLInputElement>) => void;
  onBlur?: (e: FocusEvent<HTMLInputElement>) => void;
  /** رمز الاتصال المختار، مثل ‎+963 (للتحكم من الخارج) */
  countryCode?: string;
  defaultCountryCode?: string;
  onCountryChange?: (e: { target: { value: string } }) => void;
  countries?: readonly CountryOption[];
}

/**
 * يكشف الدولة من بداية الرقم إذا كُتب أو لُصق بصيغة دولية (+961… أو 00961…)،
 * ويعيد الرقم المحلي بعد حذف رمز الدولة.
 */
function detectCountry(raw: string, countries: readonly CountryOption[]): { country: CountryOption; national: string } | null {
  const trimmed = raw.trim();
  if (!/^(\+|00)/.test(trimmed)) return null;
  const international = trimmed.replace(/^00/, '+');
  const typer = new AsYouType();
  typer.input(international);
  const iso = typer.getCountry();
  const calling = typer.getCallingCode();
  const country = (iso && countries.find((c) => c.iso === iso)) || (calling && countries.find((c) => c.dial === `+${calling}`));
  if (!country) return null;
  const national = typer.getNationalNumber() || international.replace(/\D/g, '').slice(country.dial.length - 1);
  return { country, national };
}

/** نسخة من حدث التغيير بقيمة مختلفة؛ المستهلكون يقرؤون e.target.value فقط */
function withValue(e: ChangeEvent<HTMLInputElement>, value: string): ChangeEvent<HTMLInputElement> {
  const target = Object.create(e.target, { value: { value, enumerable: true } }) as HTMLInputElement;
  return { ...e, target, currentTarget: target };
}

export function PhoneInput(props: PhoneInputProps) {
  const countries = props.countries ?? COUNTRIES;
  const [internalIso, setInternalIso] = useState(
    () => findByDial(props.countryCode ?? props.defaultCountryCode ?? '+963')?.iso ?? countries[0].iso,
  );
  const controlledIso = props.countryCode ? findByDial(props.countryCode)?.iso : undefined;
  const iso = controlledIso ?? internalIso;

  function selectCountry(nextIso: string) {
    setInternalIso(nextIso);
    const dial = findByIso(nextIso)?.dial;
    if (dial) props.onCountryChange?.({ target: { value: dial } });
  }

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const detected = detectCountry(e.target.value, countries);
    if (detected) {
      selectCountry(detected.country.iso);
      props.onChange?.(withValue(e, detected.national));
      return;
    }
    props.onChange?.(e);
  }

  return fieldShell(
    props,
    <div className="flex gap-2" dir="ltr">
      <CountrySelect value={iso} onChange={selectCountry} countries={countries} disabled={props.disabled} error={Boolean(props.error)} />
      <input
        id={props.id}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        dir="ltr"
        className={cx(fieldInput(props.error, FIELD_SINGLE), 'min-w-0 flex-auto text-left tabular-nums')}
        value={props.value}
        defaultValue={props.defaultValue}
        placeholder={props.placeholder}
        required={props.required}
        disabled={props.disabled}
        onChange={handleChange}
        onBlur={props.onBlur}
        aria-invalid={props.error ? true : undefined}
        aria-describedby={props.error || props.hint ? `${props.id}-hint` : undefined}
      />
    </div>,
  );
}
