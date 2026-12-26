import type { ReactNode } from 'react';
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import { cx } from '@/ui';

/** حقول المنصة: ارتفاع 50 */
export const platformInput = (invalid = false) => cx('h-12.5! px-4! text-[15px]!', invalid && 'border-danger!');

const TONE = {
  info: [Info, 'bg-info-soft text-info'],
  success: [CircleCheck, 'bg-success-soft text-success'],
  warning: [TriangleAlert, 'bg-warning-soft text-warning'],
  danger: [CircleAlert, 'bg-danger-soft text-danger'],
} as const;

export function PlatformAlert({ tone = 'danger', title = 'تنبيه', children }: { tone?: keyof typeof TONE; title?: string; children: ReactNode }) {
  const [Icon, colors] = TONE[tone];
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={cx('flex animate-page-in gap-3 rounded-2xl p-4', colors)}>
      <Icon size={20} aria-hidden="true" className="mt-0.5 flex-none" />
      <div className="min-w-0">
        <strong className="block text-[15px]/6 font-bold">{title}</strong>
        <div className="text-sm/6 text-text">{children}</div>
      </div>
    </div>
  );
}
