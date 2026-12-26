import type { ChangeEvent, ReactNode } from 'react';
import { sanitizeAmountInput } from '@/ui';

interface SplitFieldProps {
  id: string;
  label: ReactNode;
  value: string;
  onChange: (value: string) => void;
  /** محتوى الخانة المنفصلة: وحدة ثابتة (USD) أو القيمة نفسها منسّقة (40%) */
  aside: string;
  hint?: string;
  decimals?: number;
}

/** حقل من خانتين: الإدخال في بداية السطر، وخانة عرض منفصلة في نهايته */
export function SplitField({ id, label, value, onChange, aside, hint, decimals = 2 }: SplitFieldProps) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-sm/5 font-medium text-text">{label}</label>
      <div className="flex gap-1.5">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          dir="ltr"
          value={value}
          aria-describedby={hint ? `${id}-hint` : undefined}
          onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(sanitizeAmountInput(e.target.value, decimals))}
          className="h-12 min-w-0 flex-1 rounded-sm border border-border bg-surface-2 px-3.5 text-base/6 font-semibold text-heading tabular-nums transition-colors hover:border-primary/40 focus:border-primary focus:bg-surface focus:outline-none rtl:text-right"
        />
        <bdi dir="ltr" className="inline-flex h-12 min-w-16 shrink-0 items-center justify-center rounded-sm bg-primary-soft px-3 text-sm/5 font-semibold text-primary-text tabular-nums">
          {aside}
        </bdi>
      </div>
      {hint && <span id={`${id}-hint`} className="text-xs/4.5 text-text-muted">{hint}</span>}
    </div>
  );
}
