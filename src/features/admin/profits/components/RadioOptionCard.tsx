interface RadioOptionCardProps {
  name: string;
  value: string;
  checked: boolean;
  title: string;
  description: string;
  onSelect: () => void;
}

/** بطاقة خيار راديو قابلة للنقر بنفس هوية التصميم (إطار بنفسجي وخلفية ناعمة عند الاختيار) */
export function RadioOptionCard({ name, value, checked, title, description, onSelect }: RadioOptionCardProps) {
  return (
    <label
      className={`flex cursor-pointer items-start gap-2.5 rounded-sm px-4 py-3.5 text-start transition-colors ${
        checked
          ? 'border-[1.5px] border-primary bg-primary-soft'
          : 'border border-border bg-surface hover:border-border-control'
      }`}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onSelect}
        className="sr-only"
      />
      <span
        aria-hidden="true"
        className={`mt-1 inline-flex size-4 shrink-0 items-center justify-center rounded-full border ${
          checked ? 'border-primary bg-surface' : 'border-border-control bg-surface'
        }`}
      >
        {checked && <span className="size-2 rounded-full bg-primary" />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-sm/5.5 font-semibold text-heading">{title}</span>
        <span className="text-xs/5 text-text-muted">{description}</span>
      </span>
    </label>
  );
}
