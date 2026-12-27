import { cx } from '@/ui';

const STATES = {
  active: { label: 'نشطة', text: 'text-success', soft: 'bg-success-soft' },
  stopped: { label: 'موقوفة', text: 'text-danger', soft: 'bg-danger-soft' },
  pending: { label: 'بانتظار', text: 'text-warning', soft: 'bg-warning-soft' },
  running: { label: 'قيد التنفيذ', text: 'text-primary-text', soft: 'bg-info-soft' },
  neutral: { label: 'غير متاح', text: 'text-text-muted', soft: 'bg-[#E3E8F1]' },
} as const;

export type PlatformStatusKind = keyof typeof STATES;

/** حالة بنقطة ونص. pill: بخلفية، بجانب العناوين. cell: في الجداول، بخلفية صغيرة بعرض موحّد، وتحتها note إن وُجدت */
export function PlatformStatus({ kind, label, pill = false, cell = false, note }: { kind: PlatformStatusKind; label?: string; pill?: boolean; cell?: boolean; note?: string }) {
  const state = STATES[kind];
  const status = (
    <span className={cx('inline-flex items-center gap-2 text-sm font-semibold whitespace-nowrap', state.text, pill && `h-8 rounded-full px-3.5 ${state.soft}`, cell && `h-7 min-w-22 justify-center rounded-lg px-2.5 ${state.soft}`)}>
      <span aria-hidden="true" className="size-2 flex-none rounded-full bg-current" />
      {label ?? state.label}
    </span>
  );
  if (!cell) return status;
  return (
    <span className="flex flex-col items-center gap-0.5">
      {status}
      {note && <span className="text-xs text-text-muted">{note}</span>}
    </span>
  );
}
