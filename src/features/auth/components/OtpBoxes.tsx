import { useRef, type ChangeEvent, type ClipboardEvent, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { toWesternDigits } from '@/utils';
import { cx } from '@/ui';
import { SHAREHOLDER_OTP_LENGTH } from '../utils/shareholderSession.ts';

interface Props {
  id: string;
  /** الأرقام المُدخلة بالترتيب (بلا فراغات) */
  value: string;
  onChange: (value: string) => void;
  /** يُستدعى عند اكتمال كل الخانات */
  onComplete?: (value: string) => void;
  invalid?: boolean;
  /** أثناء التحقق: القراءة فقط (يبقى التركيز في الحقل) */
  readOnly?: boolean;
  autoFocus?: boolean;
  length?: number;
  label: string;
  describedBy?: string;
  placeholder?: string;
  boxClassName?: string;
}

const digitsOnly = (raw: string) => toWesternDigits(raw).replace(/\D/g, '');

/** رمز التحقق في خانات منفصلة: اتجاه LTR دائمًا، ينتقل التركيز تلقائيًا، ويقبل اللصق والتعبئة التلقائية */
export function OtpBoxes({
  id,
  value,
  onChange,
  onComplete,
  invalid = false,
  readOnly = false,
  autoFocus = false,
  length = SHAREHOLDER_OTP_LENGTH,
  label,
  describedBy,
  placeholder,
  boxClassName,
}: Props) {
  const { t } = useTranslation();
  const refs = useRef<Array<HTMLInputElement | null>>([]);

  function commit(next: string, focusIndex: number) {
    const clipped = next.slice(0, length);
    onChange(clipped);
    refs.current[Math.min(Math.max(focusIndex, 0), length - 1)]?.focus();
    if (clipped.length === length) onComplete?.(clipped);
  }

  /** يضع الأرقام الواردة ابتداءً من الخانة i (استبدال لا إدراج) */
  function place(index: number, incoming: string) {
    const chars = value.split('');
    const at = Math.min(index, chars.length);
    chars.splice(at, incoming.length, ...incoming.split(''));
    commit(chars.join(''), at + incoming.length);
  }

  function handleChange(index: number, e: ChangeEvent<HTMLInputElement>) {
    if (readOnly) return;
    const incoming = digitsOnly(e.target.value);
    if (!incoming) {
      if (index < value.length) commit(value.slice(0, index) + value.slice(index + 1), index);
      return;
    }
    place(index, incoming);
  }

  function handlePaste(index: number, e: ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    if (readOnly) return;
    const incoming = digitsOnly(e.clipboardData.getData('text'));
    if (incoming) place(index, incoming);
  }

  function handleKeyDown(index: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !e.currentTarget.value && index > 0) {
      e.preventDefault();
      if (!readOnly) commit(value.slice(0, index - 1) + value.slice(index), index - 1);
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      refs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      e.preventDefault();
      refs.current[index + 1]?.focus();
    }
  }

  return (
    <div
      role="group"
      aria-label={label}
      aria-describedby={describedBy}
      dir="ltr"
      className={cx('flex justify-center gap-1.5 sm:gap-2', invalid && 'animate-otp-shake')}
    >
      {Array.from({ length }, (_, i) => {
        const digit = value[i] ?? '';
        return (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            id={i === 0 ? id : `${id}-${i + 1}`}
            type="text"
            inputMode="numeric"
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            maxLength={length - i}
            autoFocus={autoFocus && i === 0}
            readOnly={readOnly}
            value={digit}
            placeholder={placeholder}
            aria-label={t('shareholderAuth.otp.digitLabel', { index: i + 1, total: length })}
            aria-invalid={invalid ? true : undefined}
            onChange={(e) => handleChange(i, e)}
            onPaste={(e) => handlePaste(i, e)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onFocus={(e) => e.currentTarget.select()}
            className={cx(
              'box-border h-12 min-w-0 flex-1 max-w-12 rounded-sm border bg-surface text-center text-lg/7 font-semibold tabular-nums transition-[border-color,background-color,box-shadow,transform] duration-(--duration-fast) sm:h-14 sm:max-w-13 sm:text-xl/7',
              invalid
                ? 'border-danger bg-danger-soft text-danger'
                : cx(
                    'text-heading focus:border-primary focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--primary)_18%,transparent)]',
                    digit ? 'border-primary animate-otp-pop' : 'border-border-control',
                  ),
              boxClassName,
            )}
          />
        );
      })}
    </div>
  );
}
