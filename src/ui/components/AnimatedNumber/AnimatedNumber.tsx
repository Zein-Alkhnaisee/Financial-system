import { useAnimatedInteger } from '@/hooks/useCountUp';
import { cx } from '../../lib/cx.ts';

export interface AnimatedNumberProps {
  /** القيمة الرقمية الإحصائية (عدد صحيح أو نص نسبة مثل "28.5%" أو "14.2") */
  value: number | string;
  /** عدد الخانات العشرية للعرض (يُستنتج تلقائيًا للنصوص إن لم يُمرّر) */
  decimals?: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
  className?: string;
}

/**
 * عدّاد أرقام إحصائي ناعم للأعداد والنسب (عدد المساهمين، الطلبات، الأيام المتبقية، نسب الربح).
 * لا يُستخدم للمبالغ المالية (المبالغ تُعرض حصريًا عبر <Amount />).
 */
export function AnimatedNumber({
  value,
  decimals,
  prefix = '',
  suffix,
  durationMs = 560,
  className,
}: AnimatedNumberProps) {
  const rawStr = String(value).trim();
  const hasPercent = typeof value === 'string' && rawStr.endsWith('%');
  const cleaned = rawStr.replace(/[%٬,\s]/g, '');
  const numeric = typeof value === 'number' ? value : Number(cleaned);
  const isValid = Number.isFinite(numeric);

  const inferredDecimals =
    decimals ??
    (typeof value === 'string' && cleaned.includes('.') ? cleaned.split('.')[1].length : 0);
  const resolvedSuffix = suffix ?? (hasPercent ? '%' : '');

  const scale = inferredDecimals > 0 ? Math.pow(10, inferredDecimals) : 1;
  const targetScaled = isValid ? Math.round(numeric * scale) : 0;
  const animatedScaled = useAnimatedInteger(targetScaled, isValid, durationMs);

  const formatted = !isValid
    ? rawStr
    : animatedScaled === targetScaled && typeof value === 'string' && !suffix
      ? rawStr
      : inferredDecimals > 0
        ? `${(animatedScaled / scale).toFixed(inferredDecimals)}${resolvedSuffix}`
        : `${animatedScaled.toLocaleString('en-US')}${resolvedSuffix}`;

  return (
    <bdi dir="ltr" className={cx('tabular-nums', className)}>
      {prefix}
      {formatted}
    </bdi>
  );
}
