import type { ReactNode } from 'react';
import { cx } from '@/ui';
import { useTilt3D } from '@/hooks/useTilt3D.ts';

/** active: زرقاء. suspended: رمادية. blank: بإطار متقطع، لم تُنشأ بعد. night: كحلية، حساب مدير المنصة */
export type BankCardState = 'active' | 'suspended' | 'blank' | 'night';

/** حلقتا شعار ريملينك */
function Links({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" viewBox="7 4 22 26" fill="none" stroke="currentColor" strokeWidth="2.2" className={className}>
      <rect x="10.5" y="7.5" width="11.5" height="11.5" rx="3.2" transform="rotate(45 16.25 13.25)" />
      <rect x="14" y="14" width="11.5" height="11.5" rx="3.2" transform="rotate(45 19.75 19.75)" />
    </svg>
  );
}

/** بطاقة الشركة بشكل بطاقة مصرفية: الاسم والمعرّف والحالة */
export function BankCard({ title, code, state = 'active', label, footLabel, foot, live = false, className }: {
  title: ReactNode;
  code: ReactNode;
  state?: BankCardState;
  /** نص أعلى البطاقة بدل الشعار */
  label?: ReactNode;
  footLabel?: string;
  foot?: ReactNode;
  /** لمعة متحركة أثناء التجهيز */
  live?: boolean;
  className?: string;
}) {
  const tilt = useTilt3D<HTMLDivElement>({ maxTilt: 5, glareOpacity: 0.2 });
  return (
    <div {...tilt} data-state={state} data-live={live || undefined} className={cx('rl-bank-card rl-tilt-3d box-border flex aspect-[1.586] w-full flex-col justify-between rounded-md p-5 min-[1280px]:p-6', className)}>
      <Links className={cx('pointer-events-none absolute -bottom-[22%] end-[-6%] h-[112%]', state === 'blank' ? 'opacity-[0.05]' : 'opacity-10')} />
      <div className="relative flex items-start justify-between gap-3">
        <span className="min-w-0 truncate text-xl/8 font-bold min-[1280px]:text-[22px]/8">{title}</span>
        {label ? <span className="flex-none text-[13px]/8 font-semibold">{label}</span> : <Links className="h-8 flex-none text-accent" />}
      </div>
      <span aria-hidden="true" className="rl-chip h-8.5 w-11 self-end" />
      <div className="relative flex items-end justify-between gap-4 text-sm">
        <span className="min-w-0">
          {footLabel && <span className="block text-xs opacity-75">{footLabel}</span>}
          <span className="block truncate font-semibold">{foot}</span>
        </span>
        <bdi dir="ltr" className="max-w-[60%] flex-none truncate font-semibold tracking-wide">{code}</bdi>
      </div>
    </div>
  );
}

/** أول حرف من الاسم دون «شركة» و«ال» */
const initial = (name: string) => name.trim().replace(/^شركة\s+/, '').replace(/^ال(?=.)/, '').charAt(0).toUpperCase();

/** البطاقة مصغّرة بجانب اسم الشركة في القوائم */
export function BankCardMini({ name, state = 'active', className }: { name: string; state?: BankCardState; className?: string }) {
  return (
    <span aria-hidden="true" data-state={state} className={cx('rl-bank-card inline-flex h-8.5 w-13 flex-none items-center rounded-lg px-2 text-sm font-bold', className)}>
      {initial(name)}
      <span className="rl-chip absolute! end-2 top-2.5 h-2 w-2.5 rounded-[2px]! before:hidden after:hidden" />
    </span>
  );
}
