import { useId } from 'react';
import { cx } from '../../lib/cx.ts';

export interface BrandMarkProps {
  /** حجم الشعار: sm (28px) | md (36px) | lg (44px) */
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASS = {
  sm: 'size-7 rounded-[8px]',
  md: 'size-9 rounded-[10px]',
  lg: 'size-11 rounded-[12px]',
} as const;

/**
 * شعار ريملينك الهندسي (Interlocking Link Prism):
 * حلقتان هندسيتان مترابطتان بتدرّج ذهبي معدني داخل إطار بنفسجي ملكي، يعكس معنى الترابط والثروة.
 */
export function BrandMark({ size = 'md', className }: BrandMarkProps) {
  const uid = useId();
  const bgId = `${uid}-bg`;
  const goldA = `${uid}-ga`;
  const goldB = `${uid}-gb`;

  return (
    <span
      aria-hidden="true"
      className={cx(
        'relative inline-flex flex-none items-center justify-center overflow-hidden border border-accent/45 shadow-[0_6px_16px_-4px_rgba(243,179,41,0.38),inset_0_1px_0_rgba(255,255,255,0.28)]',
        SIZE_CLASS[size],
        className,
      )}
    >
      <svg viewBox="0 0 36 36" className="size-full" fill="none">
        <defs>
          <linearGradient id={bgId} x1="4" y1="2" x2="32" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#431A75" />
            <stop offset="55%" stopColor="#2B104B" />
            <stop offset="100%" stopColor="#19082E" />
          </linearGradient>
          <linearGradient id={goldA} x1="7" y1="7" x2="29" y2="29" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="50%" stopColor="#F3B329" />
            <stop offset="100%" stopColor="#C8860D" />
          </linearGradient>
          <linearGradient id={goldB} x1="29" y1="7" x2="7" y2="29" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="60%" stopColor="#F3B329" />
            <stop offset="100%" stopColor="#B4760A" />
          </linearGradient>
        </defs>

        <rect width="36" height="36" fill={`url(#${bgId})`} />

        {/* الحلقة الماسية الخلفية (الربط العلوي) */}
        <rect
          x="10.5"
          y="7.5"
          width="11.5"
          height="11.5"
          rx="3.2"
          transform="rotate(45 16.25 13.25)"
          stroke={`url(#${goldA})`}
          strokeWidth="2.4"
        />

        {/* الحلقة الماسية الأمامية المتداخلة (الربط السفلي) */}
        <rect
          x="14"
          y="14"
          width="11.5"
          height="11.5"
          rx="3.2"
          transform="rotate(45 19.75 19.75)"
          stroke={`url(#${goldB})`}
          strokeWidth="2.4"
        />

        {/* نواة ماسية مضيئة في نقطة الترابط */}
        <path
          d="M18 14.4 L20.1 16.5 L18 18.6 L15.9 16.5 Z"
          fill="#FDE68A"
        />
      </svg>
    </span>
  );
}
