import { PlatformStatus } from './PlatformStatus.tsx';

export interface PlatformTenantRowProps {
  name: string;
  slug: string;
  shareholders: string;
  admins: string;
  updated: string;
  active: boolean;
  onDetails: () => void;
}

/** صف شركة (00: TenantRow). يُستخدم داخل جدول شاشة الشركات */
export function PlatformTenantRow({ name, slug, shareholders, admins, updated, active, onDetails }: PlatformTenantRowProps) {
  return (
    <div role="row" className="grid h-16 min-w-[820px] grid-cols-[2fr_1.66fr_0.94fr_0.94fr_1fr_1.16fr_1fr] items-center gap-2.5 bg-surface px-4 text-sm font-medium">
      <span role="cell" className="truncate font-semibold">{name}</span>
      <span role="cell" className="truncate text-start"><bdi dir="ltr">{slug}</bdi></span>
      <span role="cell" className="text-center tabular-nums">{shareholders}</span>
      <span role="cell" className="text-center tabular-nums">{admins}</span>
      <span role="cell" className="text-center text-text-muted">{updated}</span>
      <span role="cell" className="flex justify-center"><PlatformStatus kind={active ? 'active' : 'stopped'} /></span>
      <span role="cell" className="flex justify-center">
        <button type="button" onClick={onDetails} className="cursor-pointer border-0 bg-transparent p-0 text-[13px] font-medium text-primary-text hover:underline">
          عرض التفاصيل
        </button>
      </span>
    </div>
  );
}
