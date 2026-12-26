import { BrandMark } from '@/ui';

/** شعار «ريملينك · إدارة المنصة» على الخلفية الكحلية */
export function PlatformBrand() {
  return (
    <span className="flex items-center gap-3 text-white">
      <BrandMark size="lg" />
      <span className="flex flex-col leading-[1.35]">
        <span className="text-xl font-bold">ريملينك</span>
        <span className="text-xs font-medium text-(--on-royal)">إدارة المنصة</span>
      </span>
    </span>
  );
}
