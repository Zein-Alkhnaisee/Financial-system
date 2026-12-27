import type { ButtonHTMLAttributes } from 'react';
import { cx } from '@/ui';

const VARIANT = {
  /** الإجراء الأهم في الصفحة، مرة واحدة */
  primary: 'rl-btn-navy rl-sheen [--sheen:0.22] border-transparent text-white',
  blue: 'border-transparent bg-primary text-white enabled:hover:bg-primary-hover',
  secondary: 'rl-btn-white border-border-control bg-surface text-heading',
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
        'inline-flex h-11.5 cursor-pointer items-center justify-center gap-2 rounded-sm border px-5 text-[15px] font-semibold whitespace-nowrap rl-press disabled:cursor-not-allowed disabled:border-transparent disabled:bg-[#E4E9F2] disabled:text-[#6B7890]',
        VARIANT[variant],
        className,
      )}
    >
      {loading ? 'جارٍ التنفيذ…' : children}
    </button>
  );
}
