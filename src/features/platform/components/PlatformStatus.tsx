import { StatusBadge } from '@/ui';

const STATES = {
  active: { status: 'active', label: 'نشطة' },
  stopped: { status: 'suspended', label: 'موقوفة' },
  pending: { status: 'pending', label: 'قيد المعالجة' },
  neutral: { status: 'closed', label: 'غير متاح' },
} as const;

export type PlatformStatusKind = keyof typeof STATES;

/** شارة الحالة (00): 98×28 */
export function PlatformStatus({ kind, label }: { kind: PlatformStatusKind; label?: string }) {
  return (
    <StatusBadge
      status={STATES[kind].status}
      label={label ?? STATES[kind].label}
      className="h-7 w-24.5 justify-center text-[13px]! font-bold! before:size-[7px]! before:animate-none!"
    />
  );
}
