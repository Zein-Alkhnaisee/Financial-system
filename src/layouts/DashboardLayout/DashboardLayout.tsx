import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Button, Header, Sidebar, useTheme } from '@/design-system';
import { OfflineBanner } from '@/components';

/**
 * الإطار المشترك (قائمة جانبية + رأس + محتوى). لا يعرف أدمن ولا مساهم:
 * AdminLayout و ShareholderLayout يمرّران له القائمة والمستخدم.
 * تحت 1024px تختفي القائمة وتُفتح من زر (bp-md بالديزاين سيستم).
 */
export function DashboardLayout({ nav, brand = 'ريملينك', subtitle, user, onLogout }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);

  const active = nav.find((i) => pathname.startsWith(i.path));
  const items = nav.map(({ key, label, path }) => ({ key, label, href: `#${path}` }));

  const sidebar = (
    <Sidebar
      brand={brand}
      subtitle={subtitle}
      items={items}
      activeKey={active?.key}
      onSelect={(key) => {
        setOpen(false);
        navigate(nav.find((i) => i.key === key).path);
      }}
      footer={
        <button
          type="button"
          onClick={onLogout}
          className="w-full cursor-pointer rounded-[8px] border-0 bg-transparent px-3 py-2 text-start text-[14px] text-[var(--on-sidebar)] hover:bg-[var(--sidebar-hover)]"
        >
          تسجيل خروج
        </button>
      }
    />
  );

  return (
    <div className="flex min-h-full bg-bg">
      <div className="hidden lg:sticky lg:top-0 lg:block lg:h-screen">{sidebar}</div>
      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="h-full w-60 overflow-y-auto">{sidebar}</div>
          <button type="button" aria-label="إغلاق القائمة" className="flex-1 border-0 bg-black/50" onClick={() => setOpen(false)} />
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <OfflineBanner />
        <Header
          title={active?.title ?? brand}
          actions={<Button className="lg:hidden" variant="secondary" size="sm" onClick={() => setOpen(true)}>القائمة</Button>}
          userName={user?.name}
          userRole={user?.roleLabel}
          theme={theme}
          onThemeChange={setTheme}
        />
        <main className="mx-auto w-full max-w-[1200px] flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
