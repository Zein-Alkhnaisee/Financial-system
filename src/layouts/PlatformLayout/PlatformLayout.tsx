import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ConfirmDialog, DropdownMenu, Sidebar } from '@/ui';
import { OfflineBanner } from '@/components';
import { PLATFORM_NAV } from '@/configs/navigation';
import { PATHS } from '@/configs/paths';
import { PERM, can } from '@/configs/permissions';
import { useAuthStore } from '@/store/authStore';
import { revokeAdminSession } from '@/features/auth/services/adminAuthService.ts';
import { PlatformBrand } from '@/features/platform';
import type { DashboardOutletContext } from '@/layouts/DashboardLayout';
import { PlatformTabBar } from './PlatformTabBar.tsx';

/** إطار لوحة مدير المنصة: السايد بار نفسه في لوحة الشركة. تحت 1024px شريط علوي للحساب وشريط سفلي للتنقل */
export function PlatformLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, permissions, logout } = useAuthStore();
  const [confirmLogout, setConfirmLogout] = useState(false);

  if (!can(permissions, PERM.platformCompaniesView)) return <Navigate to={PATHS.admin.home} replace />;

  // مسار الطلبات داخل مسار الشركات، فالبند النشط هو الأطول تطابقًا
  const activeKey = PLATFORM_NAV.filter(({ path }) => pathname === path || pathname.startsWith(`${path}/`)).sort((a, b) => b.path.length - a.path.length)[0]?.key;
  const requestLogout = () => setConfirmLogout(true);
  const avatar = <span aria-hidden="true" className="inline-flex size-10 flex-none items-center justify-center rounded-full bg-white text-base font-bold text-primary">{user?.name?.trim().charAt(0)}</span>;

  return (
    <div className="rl-platform flex min-h-full flex-col bg-bg min-[1024px]:flex-row">
      <div className="sticky top-0 hidden h-dvh flex-none overflow-y-auto min-[1024px]:block">
        <Sidebar
          logo={<PlatformBrand className="w-[140px]" />}
          items={PLATFORM_NAV.map(({ key, label, path, Icon }) => ({ key, label, href: `#${path}`, icon: <Icon size={20} strokeWidth={1.75} /> }))}
          activeKey={activeKey}
          onSelect={(key: string) => navigate(PLATFORM_NAV.find((item) => item.key === key)!.path)}
          footer={
            <div className="-mx-1 flex flex-col gap-1 border-t border-on-sidebar/10 pt-4">
              <div className="flex items-center gap-3 px-2 pb-1.5">
                {avatar}
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-[15px]/5.5 font-semibold text-on-sidebar">{user?.name}</span>
                  <span className="truncate text-xs/4.5">{user?.roleLabel}</span>
                </span>
              </div>
              <button type="button" onClick={requestLogout} className="flex cursor-pointer items-center gap-3 rounded-sm border-0 bg-transparent px-3 py-2.5 text-[15px]/5.5 font-medium text-on-sidebar/80 transition-colors hover:bg-white/8 hover:text-on-sidebar focus-visible:outline-on-sidebar">
                <LogOut size={20} strokeWidth={1.75} aria-hidden="true" className="flex-none" />
                تسجيل الخروج
              </button>
            </div>
          }
        />
      </div>

      <header className="rl-night flex items-center justify-between rounded-b-[24px] px-4 py-3 min-[1024px]:hidden">
        <PlatformBrand className="w-[116px]" />
        <DropdownMenu
          label="قائمة الحساب"
          triggerClassName="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0"
          trigger={avatar}
          items={[
            { key: 'account', label: 'الحساب الشخصي', onSelect: () => navigate(PATHS.platform.account) },
            { key: 'logout', label: 'تسجيل الخروج', tone: 'danger', onSelect: requestLogout },
          ]}
        />
      </header>

      <main className="mx-auto w-full max-w-[1520px] min-w-0 flex-1 px-4 pt-4 pb-28 min-[1024px]:px-6 min-[1024px]:pb-8 min-[1280px]:px-8">
        <OfflineBanner />
        <Outlet context={{ requestLogout } satisfies DashboardOutletContext} />
      </main>

      <PlatformTabBar activeKey={activeKey} />

      <ConfirmDialog
        open={confirmLogout}
        id="platform-logout"
        title="تسجيل الخروج"
        confirmLabel="تسجيل الخروج"
        cancelLabel="إلغاء"
        onCancel={() => setConfirmLogout(false)}
        onConfirm={() => {
          void revokeAdminSession(); // يقرأ التوكن قبل مسحه محليًا
          logout();
          navigate(PATHS.admin.login, { replace: true, state: { notice: 'logged-out' } });
        }}
      >
        هل أنت متأكد من تسجيل الخروج من إدارة المنصة؟
      </ConfirmDialog>
    </div>
  );
}
