import { NavLink } from 'react-router-dom';
import { PATHS } from '@/configs/paths';
import { PlatformBrand } from '@/features/platform';

const ITEMS = [
  { label: 'الشركات', path: PATHS.admin.companies },
  { label: 'الأدمن والدعوات', path: PATHS.platform.admins },
  { label: 'الحساب الشخصي', path: PATHS.platform.account },
];

/** الشريط الجانبي للمنصة (00: Sidebar) */
export function PlatformSidebar({ onNavigate, onLogout }: { onNavigate?: () => void; onLogout: () => void }) {
  return (
    <nav aria-label="القائمة الرئيسية" className="flex h-full w-60 flex-col gap-3 overflow-y-auto bg-[#0a1f51] p-4">
      <PlatformBrand />
      <div className="mb-1 h-px flex-none bg-[#264373]" />
      {ITEMS.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex h-11.5 flex-none items-center gap-2 rounded-[14px] px-3 text-[15px] no-underline focus-visible:outline-white ${
              isActive ? 'bg-[#285196] font-bold text-white' : 'font-medium text-[#c8d6f1] hover:bg-[#285196]/50'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <span aria-hidden="true" className={`h-5.5 w-1 rounded-sm ${isActive ? 'bg-accent' : ''}`} />
              {item.label}
            </>
          )}
        </NavLink>
      ))}
      <div className="flex-1" />
      <button type="button" onClick={onLogout} className="flex h-11.5 flex-none cursor-pointer items-center rounded-[14px] border-0 bg-transparent px-3 text-[15px] font-semibold text-[#d9e4f9] hover:bg-[#285196]/50 focus-visible:outline-white">
        تسجيل الخروج
      </button>
    </nav>
  );
}
