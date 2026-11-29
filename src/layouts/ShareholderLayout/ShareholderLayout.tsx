import { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, ChevronDown, ClipboardList, Eye, EyeOff, LogOut, ShieldCheck, UserRound, Wallet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { DropdownMenu } from '@/ui';
import { OfflineBanner } from '@/components';
import { PATHS } from '@/configs/paths';
import { useAuthStore } from '@/store/authStore';
import { useSeenStore } from '@/store/seenStore';
import { SHAREHOLDER_SESSION_MINUTES } from '@/features/auth/utils/shareholderSession';
import { ShareholderLogoutDialog } from '@/features/shareholder/profile';
import { NotificationsMenu } from '@/features/shareholder/wallet';
import { isActiveRequestStatus, useShareholderRequests } from '@/features/shareholder/requests';
import { SessionWarningDialog, useInactivitySession } from '@/features/shareholder/session';
import { BRAND_PATTERN_STYLE } from '../brandPattern.ts';

/** مدة تنبيه قرب الانتهاء قبل الخروج التلقائي */
export const SESSION_WARNING_SECONDS = 45;

const base = PATHS.shareholder.base;
const NAV = [
  { key: 'wallet', path: `${base}/wallet`, Icon: Wallet },
  { key: 'requests', path: `${base}/requests`, Icon: ClipboardList },
  { key: 'transactions', path: `${base}/transactions`, Icon: ArrowLeftRight },
] as const;

/** صفحات تملأ العرض بنفسها (لوحة داكنة متصلة بالشريط)؛ غيرها يوضع في حاوية */
const FULL_BLEED = [PATHS.shareholder.home];

/** إطار المساهم: شريط علوي داكن (الشعار، التبويبات، الجلسة، إخفاء الأرصدة، الإشعارات، الحساب) بدل الشريط الجانبي */
export function ShareholderLayout() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, logout } = useAuthStore();
  const seenRequests = useSeenStore((s) => s.seen['shareholder-requests']);
  const markSeen = useSeenStore((s) => s.markSeen);
  const resetSeen = useSeenStore((s) => s.reset);
  const [hidden, setHidden] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const requestsQuery = useShareholderRequests().query;
  const activeRequestKeys = useMemo(
    () =>
      (requestsQuery.data ?? [])
        .filter((r) => isActiveRequestStatus(r.status))
        .map((r) => `${r.id}:${r.status}`),
    [requestsQuery.data],
  );
  const isOnRequestsPage = pathname === PATHS.shareholder.requests;

  useEffect(() => {
    if (isOnRequestsPage && activeRequestKeys.length > 0) {
      markSeen('shareholder-requests', activeRequestKeys);
    }
  }, [isOnRequestsPage, activeRequestKeys, markSeen]);

  const unreadRequests = isOnRequestsPage
    ? 0
    : activeRequestKeys.filter((k) => !seenRequests.includes(k)).length;

  const leave = (notice: 'session-expired' | 'logged-out') => {
    resetSeen();
    logout();
    navigate(PATHS.shareholder.login, { replace: true, state: { notice } });
  };

  const session = useInactivitySession({
    sessionSeconds: SHAREHOLDER_SESSION_MINUTES * 60,
    warningSeconds: SESSION_WARNING_SECONDS,
    onExpire: () => leave('session-expired'),
  });

  const name = user?.name ?? '';
  const brand = t('common.appName');
  const fullBleed = FULL_BLEED.includes(pathname);

  return (
    <div className="flex min-h-full flex-col bg-bg">
      <OfflineBanner />
      <header style={BRAND_PATTERN_STYLE} className="sticky top-0 z-(--z-sticky) bg-sidebar/95 text-on-sidebar backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center gap-x-4 gap-y-2 border-b border-on-sidebar/10 px-4 py-3 sm:px-6">
          <div className="inline-flex shrink-0 items-center gap-2.5">
            <span aria-hidden="true" className="grid size-9 place-items-center rounded-sm bg-accent text-base font-bold text-on-accent">
              {brand.trim().charAt(0)}
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-base/5 font-semibold">{brand}</span>
              <span className="text-xs/4.5 text-on-sidebar-muted">{t('shareholderAuth.brandTagline')}</span>
            </span>
          </div>

          <nav aria-label={t('common.shareholderPortal')} className="order-3 flex w-full min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:order-none sm:w-auto sm:flex-1">
            {NAV.map(({ key, path, Icon }) => (
              <NavLink
                key={key}
                to={path}
                className={({ isActive }) =>
                  `inline-flex h-9 items-center gap-2 rounded-sm px-3 text-sm/5 no-underline whitespace-nowrap transition-colors focus-visible:outline-on-sidebar ${
                    isActive
                      ? 'bg-on-sidebar/12 font-semibold text-on-sidebar'
                      : 'font-medium text-on-sidebar-muted hover:bg-sidebar-hover hover:text-on-sidebar'
                  }`
                }
              >
                <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
                {t(`shareholderPortfolio.nav.${key}`)}
                {key === 'requests' && unreadRequests > 0 && (
                  <span className="inline-flex size-5 items-center justify-center rounded-full bg-accent text-xs/4.5 font-semibold text-on-accent tabular-nums animate-badge-pulse">
                    <bdi dir="ltr">{unreadRequests}</bdi>
                  </span>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="ms-auto flex shrink-0 items-center gap-2">
            <span className="hidden h-9 items-center gap-1.5 rounded-sm border border-on-sidebar/15 bg-on-sidebar/8 px-3 text-xs/4.5 text-on-sidebar-muted lg:inline-flex">
              <ShieldCheck size={16} strokeWidth={1.5} aria-hidden="true" />
              {t('shareholderPortfolio.session.chip', { minutes: SHAREHOLDER_SESSION_MINUTES })}
            </span>
            <button
              type="button"
              aria-pressed={hidden}
              aria-label={hidden ? t('shareholderPortfolio.hero.show') : t('shareholderPortfolio.hero.hide')}
              onClick={() => setHidden((h) => !h)}
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-sm border border-on-sidebar/15 bg-on-sidebar/8 text-on-sidebar transition-colors hover:bg-sidebar-hover focus-visible:outline-on-sidebar"
            >
              {hidden ? <EyeOff size={16} strokeWidth={1.5} aria-hidden="true" /> : <Eye size={16} strokeWidth={1.5} aria-hidden="true" />}
            </button>
            <NotificationsMenu />
            <DropdownMenu
              label={t('userMenu.label')}
              triggerClassName="inline-flex h-9 cursor-pointer items-center gap-2 rounded-sm border-0 bg-transparent px-1.5 text-start text-on-sidebar transition-colors hover:bg-sidebar-hover focus-visible:outline-on-sidebar"
              trigger={
                <>
                  <span aria-hidden="true" className="inline-flex size-8 items-center justify-center rounded-full bg-accent text-sm font-semibold text-on-accent">
                    {name.charAt(0) || '؟'}
                  </span>
                  <span className="hidden flex-col leading-tight sm:flex">
                    <span className="text-sm/5 font-semibold">{name}</span>
                    {typeof user?.accountNumber === 'string' && (
                      <bdi dir="ltr" className="text-xs/4.5 text-on-sidebar-muted tabular-nums">
                        {user.accountNumber}
                      </bdi>
                    )}
                  </span>
                  <ChevronDown size={16} strokeWidth={1.5} className="text-on-sidebar-muted" aria-hidden="true" />
                </>
              }
              items={[
                {
                  key: 'profile',
                  label: (
                    <span className="inline-flex items-center gap-2">
                      <UserRound size={16} strokeWidth={1.5} aria-hidden="true" />
                      {t('userMenu.profile')}
                    </span>
                  ),
                  onSelect: () => navigate(`${base}/profile`),
                },
                {
                  key: 'logout',
                  tone: 'danger',
                  separatorBefore: true,
                  label: (
                    <span className="inline-flex items-center gap-2">
                      <LogOut size={16} strokeWidth={1.5} aria-hidden="true" />
                      {t('userMenu.logoutShort')}
                    </span>
                  ),
                  onSelect: () => setConfirmLogout(true),
                },
              ]}
            />
          </div>
        </div>
      </header>
      <main className="flex-1">
        {fullBleed ? (
          <div key={pathname} className="animate-page-in">
            <Outlet context={{ hidden }} />
          </div>
        ) : (
          <div key={pathname} className="mx-auto w-full max-w-[1200px] p-4 animate-page-in sm:p-6">
            <Outlet context={{ hidden }} />
          </div>
        )}
      </main>
      {session.warning && (
        <SessionWarningDialog
          remaining={session.remaining}
          total={SESSION_WARNING_SECONDS}
          onContinue={session.extend}
          onLogout={() => leave('logged-out')}
        />
      )}
      <ShareholderLogoutDialog
        open={confirmLogout}
        onCancel={() => setConfirmLogout(false)}
        onConfirm={() => {
          setConfirmLogout(false);
          leave('logged-out');
        }}
      />
    </div>
  );
}
