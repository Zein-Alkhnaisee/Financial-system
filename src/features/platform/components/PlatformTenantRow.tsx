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

/** أعمدة الجدول، مشتركة بين الترويسة والصف. تعمل داخل حاوية @container */
export const TENANT_GRID = '@min-[700px]:grid-cols-[minmax(0,2fr)_minmax(0,1.5fr)_80px_56px_96px_104px_84px] @min-[700px]:gap-2.5';

const CENTER = '@min-[700px]:order-none @min-[700px]:text-center';
/** تسمية القيمة داخل البطاقة، وتختفي في الجدول لأن الترويسة تغني عنها */
const Label = ({ children }: { children: string }) => <span className="block text-[11px] font-normal text-text-muted @min-[700px]:hidden">{children}</span>;

/** صف شركة (00: TenantRow). يُستخدم داخل جدول شاشة الشركات */
export function PlatformTenantRow({ name, slug, shareholders, admins, updated, active, onDetails }: PlatformTenantRowProps) {
  return (
    <div role="row" className={`grid grid-cols-3 items-center gap-x-3 gap-y-2 bg-surface p-4 text-sm font-medium @min-[700px]:min-h-16 @min-[700px]:py-2 ${TENANT_GRID}`}>
      <span role="cell" className="order-1 col-span-2 truncate font-semibold @min-[700px]:order-none @min-[700px]:col-span-1">{name}</span>
      <span role="cell" className="order-3 col-span-3 truncate text-start text-text-muted @min-[700px]:order-none @min-[700px]:col-span-1 @min-[700px]:text-text"><bdi dir="ltr">{slug}</bdi></span>
      <span role="cell" className={`order-4 tabular-nums ${CENTER}`}><Label>المساهمون</Label>{shareholders}</span>
      <span role="cell" className={`order-5 tabular-nums ${CENTER}`}><Label>الأدمن</Label>{admins}</span>
      <span role="cell" className={`order-6 text-text-muted ${CENTER}`}><Label>آخر تحديث</Label>{updated}</span>
      <span role="cell" className="order-2 flex justify-end @min-[700px]:order-none @min-[700px]:justify-center"><PlatformStatus kind={active ? 'active' : 'stopped'} /></span>
      <span role="cell" className="order-7 col-span-3 flex justify-center border-t border-border pt-2 @min-[700px]:order-none @min-[700px]:col-span-1 @min-[700px]:border-0 @min-[700px]:pt-0">
        <button type="button" onClick={onDetails} className="min-h-8 cursor-pointer border-0 bg-transparent p-0 text-[13px] font-medium text-primary-text hover:underline">
          عرض التفاصيل
        </button>
      </span>
    </div>
  );
}
