import type { ReactNode } from 'react';

export function StepLabel({ step, children }: { step: number; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm/5 font-semibold text-heading">{children}</span>
      <span
        aria-hidden="true"
        className="inline-flex size-5 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-primary-text"
      >
        {step}
      </span>
    </div>
  );
}
