import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { Link, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { ConfirmDialog, DropdownMenu } from '@/ui';
import { OfflineBanner } from '@/components';
import { PATHS } from '@/configs/paths';
import { PERM, can } from '@/configs/permissions';
import { useAuthStore } from '@/store/authStore';
import { revokeAdminSession } from '@/features/auth/services/adminAuthService.ts';
import { PlatformBrand } from '@/features/platform';
import { PlatformNav } from './PlatformNav.tsx';

/** إطار لوحة مدير المنصة: لوح كحلي للتنقل. تحت 1024px شريط علوي للحساب وشريط سفلي للتنقل */
export function PlatformLayout() {
  const navigate = useNavigate();
  const { user, permissions, logout } = useAuthStore();
  const [confirmLogout, setConfirmLogout] = useState(false);

  if (!can(permissions, PERM.platformCompaniesView)) return <Navigate to={PATHS.admin.home} replace />;

  const askLogout = () => setConfirmLogout(true);
  const avatar = <span aria-hidden="true" className="inline-flex size-10 flex-none items-center justify-center rounded-full bg-white text-base font-bold text-primary">{user?.name?.trim().charAt(0)}</span>;

  return (
    <div className="rl-platform flex min-h-full flex-col bg-bg min-[1024px]:flex-row min-[1024px]:gap-5 min-[1024px]:p-4 min-[1280px]:gap-6">
      <aside className="rl-night sticky top-4 hidden h-[calc(100dvh-2rem)] w-61 flex-none flex-col overflow-y-auto rounded-[26px] p-4 min-[1024px]:flex">
        <Link to={PATHS.admin.companies} className="mb-7 rounded-2xl p-2 no-underline"><PlatformBrand /></Link>
        <PlatformNav />
        <div className="mt-auto flex flex-col gap-1 pt-6">
          <div className="flex items-center gap-3 px-2 pb-3">
            {avatar}
            <span className="flex min-w-0 flex-col leading-[1.45]">
              <span className="truncate text-[15px] font-bold">{user?.name}</span>
              <span className="truncate text-xs text-(--on-royal)">{user?.roleLabel}</span>
            </span>
          </div>
          <button type="button" onClick={askLogout} className="flex h-12 cursor-pointer items-center gap-3 rounded-[14px] border-0 bg-white/8 px-4 text-[15px] font-semibold text-(--on-royal) transition-colors duration-200 hover:bg-white/16 hover:text-white">
            <LogOut size={20} aria-hidden="true" className="flex-none" />
            تسجيل الخروج
          </button>
        </div>
      </aside>

      <header className="rl-night flex items-center justify-between rounded-b-[24px] px-4 py-3 min-[1024px]:hidden">
        <PlatformBrand />
        <DropdownMenu
          label="قائمة الحساب"
          triggerClassName="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0"
          trigger={avatar}
          items={[
            { key: 'account', label: 'الحساب الشخصي', onSelect: () => navigate(PATHS.platform.account) },
            { key: 'logout', label: 'تسجيل الخروج', tone: 'danger', onSelect: askLogout },
          ]}
        />
      </header>

      <main className="mx-auto w-full max-w-[1520px] min-w-0 flex-1 px-4 pt-4 pb-28 min-[1024px]:px-0 min-[1024px]:pt-0 min-[1024px]:pb-6">
        <OfflineBanner />
        <Outlet />
      </main>

      <PlatformNav bar className="rl-night fixed inset-x-3 bottom-3 z-20 rounded-[22px] p-1.5 shadow-overlay min-[1024px]:hidden" />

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
