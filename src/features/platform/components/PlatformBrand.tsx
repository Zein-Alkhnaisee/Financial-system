import linkIcon from '../assets/link.svg';

/** شعار «ريملينك · إدارة المنصة» على الخلفية الكحلية */
export function PlatformBrand() {
  return (
    <div className="flex h-17.5 items-center gap-3">
      <span className="inline-flex size-9 flex-none items-center justify-center rounded-2xl border border-[#f7bc4680] bg-[#26539c99]">
        <img alt="" src={linkIcon} />
      </span>
      <span className="flex min-w-0 flex-col leading-[1.45]">
        <span className="text-[21px] font-bold text-white">ريملينك</span>
        <span className="text-xs font-medium text-[#c6d5f1]">إدارة المنصة</span>
      </span>
    </div>
  );
}
