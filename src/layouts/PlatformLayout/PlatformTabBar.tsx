import { Link } from 'react-router-dom';
import { cx } from '@/ui';
import { PLATFORM_NAV } from '@/configs/navigation';

/** شريط التنقل السفلي تحت 1024px */
export function PlatformTabBar({ activeKey }: { activeKey?: string }) {
  return (
    <nav aria-label="القائمة الرئيسية" className="rl-night fixed inset-x-3 bottom-3 z-20 flex gap-1 rounded-[22px] p-1.5 shadow-overlay min-[1024px]:hidden">
      {PLATFORM_NAV.map(({ key, label, path, Icon }) => (
        <Link
          key={key}
          to={path}
          aria-current={key === activeKey ? 'page' : undefined}
          className={cx(
            'flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl px-1 py-2 text-center text-[11px]/4 font-semibold no-underline transition-colors duration-200',
            key === activeKey ? 'bg-primary text-white' : 'text-white/80 hover:bg-white/8 hover:text-white',
          )}
        >
          <Icon size={20} aria-hidden="true" className="flex-none" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
