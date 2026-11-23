import { useState, type ReactNode } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Button, ConfirmDialog, Header, Sidebar, useTheme } from '@/design-system';
import { OfflineBanner } from '@/components';
import { HeaderActionsContext } from './HeaderActionsContext.tsx';
import { UserMenu } from './UserMenu.tsx';

/**
 * الإطار المشترك (قائمة جانبية + رأس + محتوى). لا يعرف أدمن ولا مساهم:
 * AdminLayout و ShareholderLayout يمرّران له القائمة والمستخدم.
 * - accountMenu: إن وُجدت، يظهر الاسم والدور أسفل القائمة، وتصير بيانات المستخدم قائمة منسدلة فيها الخروج (بتأكيد).
 *   بدونها يبقى زر «تسجيل خروج» أسفل القائمة كما كان (واجهة المساهم).
 * - عنصر القائمة قد يحمل title وbreadcrumb خاصين بالصفحة (مثل ترحيب الرئيسية).
 * تحت 1024px تختفي القائمة وتُفتح من زر (bp-md بالديزاين سيستم).
 */
export function DashboardLayout({ nav, brand = 'ريملينك', subtitle, user, onLogout = undefined, accountMenu = null }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [pageActions, setPageActions] = useState<ReactNode>(null);

  const active = nav.find((i) => pathname.startsWith(i.path));
  const items = nav.map(({ key, label, path }) => ({ key, label, href: `#${path}` }));

  const legacyFooter = (
    <button
      type="button"
      onClick={onLogout}
      className="w-full cursor-pointer rounded-[8px] border-0 bg-transparent px-3 py-2 text-start text-[14px] text-[var(--on-sidebar)] hover:bg-[var(--sidebar-hover)]"
    >
      تسجيل خروج
    </button>
  );
  const identity = user ? [user.name, user.roleLabel].filter(Boolean).join(' · ') : '';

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
      footer={accountMenu ? identity : legacyFooter}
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
          breadcrumb={active?.breadcrumb}
          crumbSeparator={active?.crumbSeparator}
          actions={
            <div className="flex items-center gap-2">
              {pageActions}
              <span className="lg:hidden"><Button variant="secondary" size="sm" onClick={() => setOpen(true)}>القائمة</Button></span>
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
          theme={theme}
          onThemeChange={setTheme}
        />
        <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col p-6">
          <HeaderActionsContext.Provider value={setPageActions}>
            <Outlet />
          </HeaderActionsContext.Provider>
        </main>
      </div>
      <ConfirmDialog
        open={confirmLogout}
        id="logout"
        title="تسجيل الخروج؟"
        confirmLabel="تسجيل الخروج"
        cancelLabel="إلغاء"
        onCancel={() => setConfirmLogout(false)}
        onConfirm={() => {
          setConfirmLogout(false);
          (accountMenu?.onLogout ?? onLogout)();
        }}
      >
        تخرج من هذا الجهاز فقط. للدخول من جديد تحتاج بريدك وكلمة المرور.
      </ConfirmDialog>
    </div>
  );
}
