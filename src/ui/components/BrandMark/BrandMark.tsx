import { cx } from '../../lib/cx.ts';
import { LOGO_SHAPES } from './logoShapes.ts';

export interface BrandMarkProps {
  /** حجم الشعار: sm (28px) | md (36px) | lg (44px) */
  size?: 'sm' | 'md' | 'lg';
  /** فوق خلفية فاتحة: أزرق الشعار الأصلي. الافتراضي أزرق أفتح يظهر فوق الكحلي */
  onLight?: boolean;
  className?: string;
}

const SIZE_CLASS = {
  sm: 'size-7',
  md: 'size-9',
  lg: 'size-11',
} as const;

/** شعار الشركة (حرف R) بلا خلفية */
export function BrandMark({ size = 'md', onLight = false, className }: BrandMarkProps) {
  return (
    <svg viewBox="15 22 268 272" aria-hidden="true" className={cx('flex-none', SIZE_CLASS[size], className)}>
      <path d={LOGO_SHAPES.top} fill={onLight ? '#4E8DF7' : '#7DB0FF'} />
      <path d={LOGO_SHAPES.leg} fill="#F6BC4A" />
    </svg>
  );
}
