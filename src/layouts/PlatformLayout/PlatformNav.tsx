import { Building2, FilePlus2, UserRound } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { cx } from '@/ui';
import { PATHS } from '@/configs/paths';

const ITEMS = [
  { label: 'الشركات', path: PATHS.admin.companies, icon: Building2 },
  { label: 'طلبات إنشاء الشركات', path: PATHS.platform.companyRequests, icon: FilePlus2 },
  { label: 'الحساب الشخصي', path: PATHS.platform.account, icon: UserRound },
];

/** روابط المنصة: عمود في الشريط الجانبي، أو شريط سفلي على الجوال (bar) */
export function PlatformNav({ bar = false, className }: { bar?: boolean; className?: string }) {
  const { pathname } = useLocation();
  // مسار الطلبات داخل مسار الشركات، فالبند النشط هو الأطول تطابقًا
  const activePath = ITEMS.map((i) => i.path).filter((p) => pathname === p || pathname.startsWith(`${p}/`)).sort((a, b) => b.length - a.length)[0];

  return (
    <nav aria-label="القائمة الرئيسية" className={cx('flex', bar ? 'gap-1' : 'flex-col gap-1.5', className)}>
      {ITEMS.map(({ label, path, icon: Icon }) => {
        const active = path === activePath;
        return (
          <Link
            key={path}
            to={path}
            aria-current={active ? 'page' : undefined}
            className={cx(
              'flex items-center no-underline transition-colors duration-200',
              bar ? 'min-w-0 flex-1 flex-col gap-1 rounded-2xl px-1 py-2 text-center text-[11px]/4 font-semibold' : 'h-12 gap-3 rounded-[14px] px-4 text-[15px] font-semibold',
              active ? 'bg-white text-primary' : 'text-(--on-royal) hover:bg-white/10 hover:text-white',
            )}
          >
            <Icon size={20} aria-hidden="true" className="flex-none" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
