import { cx } from '@/ui';
import logo from '@/assets/reemlink-logo.png';

/** شعار ريملينك الكامل بلا خلفية، بأزرق فاتح يظهر فوق الكحلي. في السايد بار والشريط العلوي على الجوال */
export function PlatformBrand({ className }: { className?: string }) {
  return <img src={logo} alt="ريملينك" width={895} height={271} className={cx('block h-auto', className)} />;
}
