import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Button, ConfirmDialog, Header, LanguageToggle, Sidebar, ThemeToggle, useTheme } from '@/ui';
import { OfflineBanner } from '@/components';
import { HeaderActionsContext } from './HeaderActionsContext.tsx';
import { UserMenu } from './UserMenu.tsx';

/** يمرّره الإطار لكل صفحة داخله (useOutletContext) لتفتح نافذة تأكيد الخروج الموجودة فيه بدل تكرارها */
export interface DashboardOutletContext {
  requestLogout: () => void;
}

export function DashboardLayout({ nav, brand, subtitle, user, onLogout = undefined, accountMenu = null }) {
  const { t } = useTranslation();
  const resolvedBrand = brand ?? t('common.appName');
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [pageActions, setPageActions] = useState<ReactNode>(null);

  const active = nav.find((i) => pathname.startsWith(i.path));
  const items = nav.filter((i) => !i.hidden).map(({ key, label, path }) => ({ key, label, href: `#${path}` }));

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
      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="h-full w-60 overflow-y-auto">{sidebar}</div>
          <button type="button" aria-label={t('common.closeMenu')} className="flex-1 border-0 bg-black/50" onClick={() => setOpen(false)} />
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <OfflineBanner />
        <Header
          title={active?.title ?? resolvedBrand}
          breadcrumb={active?.breadcrumb}
          crumbSeparator={active?.crumbSeparator}
          actions={
            <div className="flex items-center gap-2">
              {pageActions}
              <span className="lg:hidden"><Button variant="secondary" size="sm" onClick={() => setOpen(true)}>{t('common.menu')}</Button></span>
            </div>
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
        <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col p-6">
          <HeaderActionsContext.Provider value={setPageActions}>
            <Outlet context={{ requestLogout: () => setConfirmLogout(true) } satisfies DashboardOutletContext} />
          </HeaderActionsContext.Provider>
        </main>
      </div>
      <ConfirmDialog
        open={confirmLogout}
        id="logout"
        title={t('userMenu.logoutConfirmTitle')}
        confirmLabel={t('userMenu.logout')}
        cancelLabel={t('common.cancel')}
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