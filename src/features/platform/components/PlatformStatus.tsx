import { cx } from '@/ui';

const STATES = {
  active: { label: 'نشطة', text: 'text-success', soft: 'bg-success-soft' },
  stopped: { label: 'موقوفة', text: 'text-danger', soft: 'bg-danger-soft' },
  pending: { label: 'بانتظار', text: 'text-warning', soft: 'bg-warning-soft' },
  running: { label: 'قيد التنفيذ', text: 'text-primary-text', soft: 'bg-info-soft' },
  neutral: { label: 'غير متاح', text: 'text-text-muted', soft: 'bg-surface-2' },
} as const;

export type PlatformStatusKind = keyof typeof STATES;

/** حالة بنقطة ونص. pill: بخلفية، بجانب العناوين */
export function PlatformStatus({ kind, label, pill = false }: { kind: PlatformStatusKind; label?: string; pill?: boolean }) {
  const state = STATES[kind];
  return (
    <span className={cx('inline-flex items-center gap-2 text-sm font-semibold whitespace-nowrap', state.text, pill && `h-8 rounded-full px-3.5 ${state.soft}`)}>
      <span aria-hidden="true" className="size-2 flex-none rounded-full bg-current" />
      {label ?? state.label}
    </span>
  );
}
