import type { ReactNode } from 'react';
import { Alert, cx } from '@/ui';

/** حقول المنصة (00): ارتفاع 50 */
export const platformInput = (invalid = false) =>
  cx('h-12.5! px-3.5! text-sm!', invalid && 'border-danger!');

export function PlatformAlert({ tone = 'danger', title = 'تنبيه', children }: { tone?: 'danger' | 'warning' | 'success' | 'info'; title?: string; children: ReactNode }) {
  return (
    <div className="[&>div]:p-4 [&_strong]:text-[15px] [&_strong]:font-bold [&_strong]:leading-6 [&_div]:text-[13px]/5">
      <Alert tone={tone} title={title}>{children}</Alert>
    </div>
  );
}

/** عنوان قسم داخل بطاقة، ووصفه ملاصق له */
export function SectionHeading({ title, text }: { title: string; text: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <h3 className="m-0 text-lg font-bold text-heading">{title}</h3>
      <p className="m-0 text-[13px] text-text-muted">{text}</p>
    </div>
  );
}
