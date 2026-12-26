import { Fragment, useState } from 'react';
import { ChevronLeft, Menu } from 'lucide-react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ConfirmDialog, DropdownMenu } from '@/ui';
import { OfflineBanner } from '@/components';
import { PATHS } from '@/configs/paths';
import { PERM, can } from '@/configs/permissions';
import { useAuthStore } from '@/store/authStore';
import { HeaderMetaContext, type HeaderCrumb, type HeaderMeta } from '@/layouts/DashboardLayout/HeaderActionsContext.tsx';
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

  const section = pathname === PATHS.platform.account ? 'الحساب الشخصي' : 'الشركات';
  const title = meta?.title ?? section;
  const crumbs: HeaderCrumb[] = [{ label: 'إدارة المنصة', href: `#${PATHS.admin.companies}` }, ...(meta?.breadcrumb ?? [{ label: section }])];
  const askLogout = () => {
    setDrawer(false);
    setConfirmLogout(true);
  };

  return (
    <div className="rl-platform flex min-h-full bg-bg">
      <div className="hidden min-[1024px]:sticky min-[1024px]:top-0 min-[1024px]:block min-[1024px]:h-screen">
        <PlatformSidebar onLogout={askLogout} />
      </div>
      {drawer && (
        <div className="fixed inset-0 z-(--z-overlay) flex min-[1024px]:hidden" onKeyDown={(e) => e.key === 'Escape' && setDrawer(false)}>
          <div role="dialog" aria-modal="true" aria-label="القائمة">
            <PlatformSidebar onNavigate={() => setDrawer(false)} onLogout={askLogout} />
          </div>
          <button type="button" autoFocus aria-label="إغلاق القائمة" className="flex-1 border-0 bg-scrim" onClick={() => setDrawer(false)} />
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <OfflineBanner />
        {/* الحشوة تبقي العنوان على محاذاة المحتوى المتوسّط في الشاشات العريضة */}
        <header className="flex min-h-18 items-center gap-2 bg-surface px-3 py-2 min-[640px]:min-h-22 min-[640px]:gap-3 min-[640px]:px-[max(2rem,calc((100%-1040px)/2+2rem))]">
          <button type="button" aria-label="القائمة" onClick={() => setDrawer(true)} className="inline-flex size-10 flex-none cursor-pointer items-center justify-center rounded-xl border border-border bg-surface min-[1024px]:hidden">
            <Menu size={20} aria-hidden="true" />
          </button>
          <div className="flex min-w-0 flex-1 flex-col">
            <nav aria-label="مسار الصفحة" className="hidden truncate text-xs font-medium text-text-muted min-[480px]:block">
              {crumbs.map((crumb, i) => (
                <Fragment key={i}>
                  {i > 0 && <span aria-hidden="true" className="mx-1.5">/</span>}
                  {crumb.href
                    ? <a href={crumb.href} className="text-inherit no-underline hover:text-primary hover:underline focus-visible:-outline-offset-2">{crumb.label}</a>
                    : <span aria-current={i === crumbs.length - 1 ? 'page' : undefined}>{crumb.label}</span>}
                </Fragment>
              ))}
            </nav>
            <h1 className="m-0 text-[18px] font-bold leading-snug min-[480px]:truncate min-[480px]:text-[27px] min-[480px]:leading-[1.45] text-heading">{title}</h1>
          </div>
          <DropdownMenu
            label="قائمة الحساب"
            triggerClassName="inline-flex h-11 flex-none cursor-pointer items-center gap-3 rounded-2xl border border-border bg-surface p-1 min-[640px]:h-12.5 min-[640px]:p-2.5 text-start text-inherit"
            trigger={
              <>
                <span aria-hidden="true" className="inline-flex size-9 flex-none items-center justify-center rounded-full bg-primary font-bold text-white">
                  {user?.roleLabel?.trim().charAt(0)}
                </span>
                <span className="hidden w-32 flex-col leading-[1.35] min-[640px]:flex">
                  <span className="truncate text-sm font-bold">{user?.roleLabel}</span>
                  <span className="text-[11px] font-medium text-text-muted">Platform Admin</span>
                </span>
                <ChevronLeft size={15} className="hidden text-text-muted min-[640px]:block" aria-hidden="true" />
              </>
            }
            items={[
              { key: 'account', label: 'الحساب الشخصي', onSelect: () => navigate(PATHS.platform.account) },
              { key: 'logout', label: 'تسجيل الخروج', tone: 'danger', onSelect: askLogout },
            ]}
          />
        </header>
        <main className="mx-auto flex w-full max-w-[1040px] flex-1 flex-col gap-4 p-4 min-[640px]:gap-5 min-[640px]:p-8">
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
          navigate(PATHS.admin.login, { replace: true, state: { notice: 'logged-out' } });
        }}
      >
        هل أنت متأكد من تسجيل الخروج من إدارة المنصة؟
      </ConfirmDialog>
    </div>
  );
}
