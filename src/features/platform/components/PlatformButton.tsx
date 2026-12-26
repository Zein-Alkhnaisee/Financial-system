import type { ButtonHTMLAttributes } from 'react';
import { cx } from '@/ui';

const VARIANT = {
  /** الإجراء الأهم في الصفحة، مرة واحدة */
  primary: 'border-transparent bg-accent text-heading enabled:hover:bg-[#FFCB61]',
  blue: 'border-transparent bg-primary text-white enabled:hover:bg-primary-hover',
  secondary: 'border-border-control bg-surface text-heading enabled:hover:border-primary enabled:hover:text-primary-text',
  danger: 'border-danger/35 bg-surface text-danger enabled:hover:border-danger enabled:hover:bg-danger enabled:hover:text-white',
} as const;

export type PlatformButtonVariant = keyof typeof VARIANT;

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: PlatformButtonVariant;
  loading?: boolean;
}

export function PlatformButton({ variant = 'blue', loading = false, disabled, className, children, ...rest }: Props) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(
        'inline-flex h-11.5 cursor-pointer items-center justify-center gap-2 rounded-sm border px-5 text-[15px] font-semibold whitespace-nowrap transition-colors duration-200 disabled:cursor-not-allowed disabled:border-transparent disabled:bg-[#E4E9F2] disabled:text-[#6B7890]',
        VARIANT[variant],
        className,
      )}
    >
      {loading ? 'جارٍ التنفيذ…' : children}
    </button>
  );
}
