import { useEffect, useState, type ReactNode } from 'react';
import { LogOut, Menu, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ConfirmDialog, Header, LanguageToggle, Sidebar, ThemeToggle, useTheme } from '@/ui';
import { OfflineBanner } from '@/components';
import { HeaderActionsContext, HeaderMetaContext, type HeaderMeta } from './HeaderActionsContext.tsx';
import { UserMenu } from './UserMenu.tsx';

/** يمرّره الإطار لكل صفحة داخله (useOutletContext) لتفتح نافذة تأكيد الخروج الموجودة فيه بدل تكرارها */
export interface DashboardOutletContext {
  requestLogout: () => void;
}

export function DashboardLayout({ nav, brand, subtitle, user, onLogout = undefined, accountMenu = null, banner = null }) {
  const { t } = useTranslation();
  const resolvedBrand = brand ?? t('common.appName');
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [pageActions, setPageActions] = useState<ReactNode>(null);
  const [pageMeta, setPageMeta] = useState<HeaderMeta | null>(null);

  // يغلق الدرج بزر Escape، ويوقف تمرير الصفحة خلفه أثناء فتحه (اختيار عنصر من القائمة يغلقه أيضًا)
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const root = document.getElementById('root');
    const prev = root?.style.overflowY ?? '';
    if (root) root.style.overflowY = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (root) root.style.overflowY = prev;
    };
  }, [open]);

  const active = nav.find((i) => pathname.startsWith(i.path));
  const items = nav.filter((i) => !i.hidden).map(({ key, label, path, count, Icon }) => ({ key, label, href: `#${path}`, count, icon: Icon && <Icon size={20} strokeWidth={1.75} /> }));

  const legacyFooter = (
    <button
      type="button"
      onClick={onLogout}
      className="w-full cursor-pointer rounded-sm border-0 bg-transparent px-3 py-2 text-start text-sm/5.5 text-on-sidebar hover:bg-sidebar-hover"
    >
      {t('userMenu.logoutShort')}
    </button>
  );
  const preferences = (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1 rounded-md border border-on-sidebar/10 bg-on-sidebar/5 p-1">
      <ThemeToggle tone="sidebar" className="w-full" value={theme} onChange={setTheme} />
      <span className="h-5 w-px bg-on-sidebar/15" aria-hidden="true" />
      <LanguageToggle tone="sidebar" className="w-full" />
    </div>
  );

  const sidebar = (
    <Sidebar
      brand={resolvedBrand}
      subtitle={subtitle}
      items={items}
      activeKey={active?.key}
      onSelect={(key) => {
        setOpen(false);
        navigate(nav.find((i) => i.key === key).path);
      }}
      footer={
        accountMenu ? preferences : (
          <div className="flex flex-col gap-2">
            {legacyFooter}
            {preferences}
          </div>
        )
      }
    />
  );

  return (
    <div className="flex min-h-full bg-bg">
      <div className="hidden lg:sticky lg:top-0 lg:block lg:h-screen">{sidebar}</div>
      <div
        className={`fixed inset-0 z-50 lg:hidden ${open ? 'visible' : 'invisible'} transition-[visibility] duration-300`}
        aria-hidden={!open}
      >
        <button
          type="button"
          tabIndex={-1}
          aria-label={t('common.closeMenu')}
          className={`absolute inset-0 border-0 bg-scrim transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`}
          onClick={() => setOpen(false)}
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('common.menu')}
          className={`absolute inset-y-0 start-0 flex w-64 max-w-[85vw] overflow-y-auto shadow-overlay transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] [&>nav]:w-full ${
            open ? 'translate-x-0' : 'ltr:-translate-x-full rtl:translate-x-full'
          }`}
        >
          {sidebar}
          <button
            type="button"
            aria-label={t('common.closeMenu')}
            onClick={() => setOpen(false)}
            className="absolute end-3 top-5 inline-flex size-8 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-on-sidebar-muted hover:bg-sidebar-hover hover:text-on-sidebar"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <OfflineBanner />
        <Header
          title={pageMeta?.title ?? active?.title ?? resolvedBrand}
          breadcrumb={pageMeta?.breadcrumb ?? active?.breadcrumb}
          crumbSeparator={active?.crumbSeparator}
          leading={
            <button
              type="button"
              aria-label={t('common.menu')}
              aria-expanded={open}
              onClick={() => setOpen(true)}
              className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border bg-surface-2 text-heading transition-colors hover:border-primary-text hover:text-primary-text lg:hidden"
            >
              <Menu size={20} strokeWidth={2} aria-hidden="true" />
            </button>
          }
          userName={user?.name}
          userRole={user?.roleLabel}
          userMenu={
            accountMenu && user ? (
              <UserMenu
                name={user.name}
                email={user.email}
                roleLabel={user.roleLabel}
                onProfile={accountMenu.onProfile}
                onChangePassword={accountMenu.onChangePassword}
                onLogout={() => setConfirmLogout(true)}
              />
            ) : undefined
          }
          showThemeToggle={false}
          showLanguageToggle={false}
        />
        <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col p-4 sm:p-6">
          {banner}
          {pageActions && (
            <div key={pathname} className="rl-page-actions mb-4 flex flex-wrap items-center justify-end gap-2 sm:mb-5 sm:gap-3">
              {pageActions}
            </div>
          )}
          <HeaderActionsContext.Provider value={setPageActions}>
            <HeaderMetaContext.Provider value={setPageMeta}>
              <div key={pathname} className="flex flex-1 flex-col animate-page-in">
                <Outlet context={{ requestLogout: () => setConfirmLogout(true) } satisfies DashboardOutletContext} />
              </div>
            </HeaderMetaContext.Provider>
          </HeaderActionsContext.Provider>
        </main>
      </div>
      <ConfirmDialog
        open={confirmLogout}
        id="logout"
        title={t('userMenu.logoutConfirmTitle')}
        tone="danger"
        icon={<LogOut size={20} />}
        confirmLabel={t('userMenu.logoutConfirmAction')}
        cancelLabel={t('userMenu.logoutStay')}
        onCancel={() => setConfirmLogout(false)}
        onConfirm={() => {
          setConfirmLogout(false);
          (accountMenu?.onLogout ?? onLogout)();
        }}
      >
        {t('userMenu.logoutConfirmBody')}
      </ConfirmDialog>
    </div>
  );
}