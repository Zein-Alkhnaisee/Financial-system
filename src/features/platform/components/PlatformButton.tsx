import type { ButtonHTMLAttributes } from 'react';
import { cx } from '@/ui';

const VARIANT = {
  primary: 'border-transparent bg-[#ffd66b] text-heading',
  secondary: 'border-border-control bg-surface text-heading',
  danger: 'border-transparent bg-danger text-white',
  blue: 'border-transparent bg-primary text-white',
} as const;

export type PlatformButtonVariant = keyof typeof VARIANT;

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: PlatformButtonVariant;
  loading?: boolean;
}

/** أزرار المنصة (00): ارتفاع 44 وزوايا 16، مع حالة معطّلة موحّدة */
export function PlatformButton({ variant = 'blue', loading = false, disabled, className, children, ...rest }: Props) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(
        'inline-flex h-11 flex-none cursor-pointer items-center justify-center rounded-2xl border px-3 text-sm font-semibold transition-[filter] enabled:hover:brightness-95 disabled:cursor-not-allowed disabled:border-transparent disabled:bg-[#e3e7ef] disabled:text-[#8791a2]',
        VARIANT[variant],
        className,
      )}
    >
      {loading ? 'جارٍ التنفيذ…' : children}
    </button>
  );
}
