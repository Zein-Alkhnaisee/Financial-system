import { useTranslation } from 'react-i18next';
import { TextField } from '@/ui';

interface OtpFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  label?: string;
}

/** حقل كود التطبيق (6 أرقام): اتجاه LTR دائمًا وتباعد بين الأرقام */
export function OtpField({ id, value, onChange, error, hint, label }: OtpFieldProps) {
  const { t } = useTranslation();
  return (
    <TextField
      id={id}
      name={id}
      label={label ?? t('twoFactor.field.codeLabel')}
      dir="ltr"
      inputMode="numeric"
      autoComplete="one-time-code"
      placeholder="0 0 0 0 0 0"
      inputClassName="tracking-[0.3em] placeholder:tracking-[0.3em]"
      hint={hint}
      error={error}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
