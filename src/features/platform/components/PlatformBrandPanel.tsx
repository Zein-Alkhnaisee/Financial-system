import { PlatformBrand } from './PlatformBrand.tsx';

/** أرقام توضيحية ثابتة كما في التصميم، وليست بيانات حقيقية */
const STATS = [
  { label: 'إجمالي الشركات', value: '64' },
  { label: 'نشطة', value: '60' },
  { label: 'موقوفة', value: '4', highlight: true },
];
const COMPANIES = [
  { name: 'شركة الأمان', state: 'نشطة' },
  { name: 'شركة النور', state: 'نشطة' },
  { name: 'شركة الأفق', state: 'موقوفة', highlight: true },
];

export function PlatformBrandPanel() {
  return (
    <aside
      className="hidden flex-col gap-6 p-11 text-white lg:flex"
      style={{ backgroundImage: 'linear-gradient(98deg, #1855A9 0%, #0A1F51 105%)' }}
    >
      <PlatformBrand />
      <div className="min-h-0 flex-1" />
      <div aria-hidden="true" className="flex flex-col gap-3.5 rounded-[20px] border border-[#365a91] bg-[#1a4178] p-6">
        <p className="m-0 text-[19px] font-bold">نظرة توضيحية على إدارة الشركات</p>
        <div className="grid grid-cols-3 gap-3">
          {STATS.map((s) => (
            <div key={s.label} className="flex h-24.5 flex-col gap-1.5 rounded-2xl bg-[#244e87] p-3">
              <span className="text-[11px] font-medium text-[#c8d6f1]">{s.label}</span>
              <span className={`text-[26px] font-bold ${s.highlight ? 'text-accent' : ''}`}>{s.value}</span>
            </div>
          ))}
        </div>
        {COMPANIES.map((c) => (
          <div key={c.name} className="flex h-11.5 items-center justify-between rounded-xl bg-[#254b81] px-3">
            <span className="text-sm font-semibold">{c.name}</span>
            <span className={`w-21 text-xs font-medium ${c.highlight ? 'text-accent' : 'text-[#d6e8e1]'}`}>{c.state}</span>
          </div>
        ))}
      </div>
      <div className="min-h-0 flex-1" />
      <p className="m-0 text-[32px] font-bold leading-[1.45]">إدارة المنصة،</p>
      <p className="m-0 text-[32px] font-bold leading-[1.45] text-accent">بوضوح وثقة.</p>
      <p className="m-0 text-[15px] text-[#dbe6f9]">متابعة الشركات وإدارة الوصول ضمن نطاق إداري آمن.</p>
    </aside>
  );
}
