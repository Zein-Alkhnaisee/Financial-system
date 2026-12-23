import { useState } from 'react';
import { ChevronLeft, Menu } from 'lucide-react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ConfirmDialog, DropdownMenu } from '@/ui';
import { OfflineBanner } from '@/components';
import { PATHS } from '@/configs/paths';
import { PERM, can } from '@/configs/permissions';
import { useAuthStore } from '@/store/authStore';
import { HeaderMetaContext, type HeaderMeta } from '@/layouts/DashboardLayout/HeaderActionsContext.tsx';
import { revokeAdminSession } from '@/features/auth/services/adminAuthService.ts';
import { PlatformSidebar } from './PlatformSidebar.tsx';

/** إطار لوحة مدير المنصة (PA01-L / PA01-M) */
export function PlatformLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, permissions, logout } = useAuthStore();
  const [drawer, setDrawer] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  /** الصفحات الفرعية تغيّر العنوان والمسار عبر useHeaderMeta */
  const [meta, setMeta] = useState<HeaderMeta | null>(null);

  if (!can(permissions, PERM.platformCompaniesView)) return <Navigate to={PATHS.admin.home} replace />;

  const section =
    pathname === PATHS.platform.account ? 'الحساب الشخصي' : pathname.startsWith(PATHS.platform.admins) ? 'الأدمن والدعوات' : 'الشركات';
  const title = meta?.title ?? section;
  const crumbs = ['إدارة المنصة', ...(meta?.breadcrumb?.map((c) => c.label) ?? [section])].join('  /  ');
  const askLogout = () => {
    setDrawer(false);
    setConfirmLogout(true);
  };

  return (
    <div className="rl-platform flex min-h-full bg-bg">
      <div className="hidden lg:sticky lg:top-0 lg:block lg:h-screen">
        <PlatformSidebar onLogout={askLogout} />
      </div>
      {drawer && (
        <div className="fixed inset-0 z-(--z-overlay) flex lg:hidden" onKeyDown={(e) => e.key === 'Escape' && setDrawer(false)}>
          <div role="dialog" aria-modal="true" aria-label="القائمة">
            <PlatformSidebar onNavigate={() => setDrawer(false)} onLogout={askLogout} />
          </div>
          <button type="button" autoFocus aria-label="إغلاق القائمة" className="flex-1 border-0 bg-scrim" onClick={() => setDrawer(false)} />
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <OfflineBanner />
        {/* الحشوة تبقي العنوان على محاذاة المحتوى المتوسّط في الشاشات العريضة */}
        <header className="flex min-h-22 items-center gap-3 bg-surface px-4 sm:px-[max(2rem,calc((100%-1040px)/2+2rem))]">
          <button type="button" aria-label="القائمة" onClick={() => setDrawer(true)} className="inline-flex size-10 flex-none cursor-pointer items-center justify-center rounded-xl border border-border bg-surface lg:hidden">
            <Menu size={20} aria-hidden="true" />
          </button>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="overflow-hidden text-ellipsis text-xs font-medium text-text-muted" style={{ whiteSpace: 'pre' }}>{crumbs}</span>
            <h1 className="m-0 truncate text-[27px] font-bold leading-[1.45] text-heading">{title}</h1>
          </div>
          <DropdownMenu
            label="قائمة الحساب"
            triggerClassName="inline-flex h-12.5 cursor-pointer items-center gap-3 rounded-2xl border border-border bg-surface p-2.5 text-start text-inherit"
            trigger={
              <>
                <span aria-hidden="true" className="inline-flex size-9 flex-none items-center justify-center rounded-full bg-primary font-bold text-white">
                  {user?.roleLabel?.trim().charAt(0)}
                </span>
                <span className="hidden w-32 flex-col leading-[1.35] sm:flex">
                  <span className="truncate text-sm font-bold">{user?.roleLabel}</span>
                  <span className="text-[11px] font-medium text-text-muted">Platform Admin</span>
                </span>
                <ChevronLeft size={15} className="text-text-muted" aria-hidden="true" />
              </>
            }
            items={[
              { key: 'account', label: 'الحساب الشخصي', onSelect: () => navigate(PATHS.platform.account) },
              { key: 'logout', label: 'تسجيل الخروج', tone: 'danger', onSelect: askLogout },
            ]}
          />
        </header>
        <main className="mx-auto flex w-full max-w-[1040px] flex-1 flex-col gap-5 p-4 sm:p-8">
          <HeaderMetaContext.Provider value={setMeta}>
            <Outlet />
          </HeaderMetaContext.Provider>
        </main>
      </div>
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
          navigate(PATHS.platform.login, { replace: true });
        }}
      >
        هل أنت متأكد من تسجيل الخروج من إدارة المنصة؟
      </ConfirmDialog>
    </div>
  );
}
