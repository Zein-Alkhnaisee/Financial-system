import type { ReactNode } from 'react';

/** عنوان قسم داخل النوافذ: أيقونة صغيرة وعنوان ووصف، ومحتوى اختياري في الطرف */
export function SectionTitle({ icon, title, hint, aside }: { icon: ReactNode; title: string; hint: string; aside?: ReactNode }) {
  return (
    <div className="mb-4 flex items-start gap-2.5">
      <span
        className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary-text"
        aria-hidden="true"
      >
        {icon}
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="m-0 text-sm/6 font-semibold text-heading">{title}</h3>
          {aside}
        </div>
        <p className="m-0 text-xs/5 text-text-muted">{hint}</p>
      </div>
    </div>
  );
}
