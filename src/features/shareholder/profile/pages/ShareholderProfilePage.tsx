import { useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  Copy,
  Globe,
  Info,
  LogOut,
  MessageSquare,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { PATHS } from '@/configs/paths';
import { useTilt3D } from '@/hooks/useTilt3D';
import { changeLanguage, getCurrentLanguage, LANGUAGES } from '@/i18n';
import { BRAND_PATTERN_STYLE } from '@/layouts/brandPattern';
import { useAuthStore } from '@/store/authStore';
import { SHAREHOLDER_SESSION_MINUTES } from '@/features/auth/utils/shareholderSession';
import { cx } from '@/ui';
import { ShareholderLogoutDialog } from '../components/ShareholderLogoutDialog.tsx';

function formatPhoneReadable(raw: string): string {
  const digits = raw.replace(/\s+/g, '');
  if (digits.startsWith('+963') && digits.length === 13) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7, 10)} ${digits.slice(10)}`;
  }
  return raw;
}

/** شاشة «حسابي» (/app/profile): بطاقة هوية المساهم، اللغة، تواصل مع الإدارة، أمان الجلسة، وتسجيل الخروج */
export function ShareholderProfilePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const [copied, setCopied] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const identityTilt = useTilt3D<HTMLElement>({ maxTilt: 4.5, glareOpacity: 0.16 });

  const currentLang = getCurrentLanguage();
  const nextLang = currentLang === 'ar' ? 'en' : 'ar';

  const name = user?.name || 'رنا الحسن';
  const accountNumber =
    typeof user?.accountNumber === 'string' && user.accountNumber ? user.accountNumber : '101000245';
  const phone =
    typeof user?.phone === 'string' && user.phone ? user.phone : '+963933765210';
  const memberSince =
    typeof user?.memberSince === 'string' && user.memberSince ? user.memberSince : '2024-06-01';

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(id);
  }, [copied]);

  async function handleCopyAccount() {
    try {
      await navigator.clipboard?.writeText(accountNumber);
    } catch {
      /* النسخ قد لا يتوفر في بعض البيئات */
    }
    setCopied(true);
  }

  function handleConfirmLogout() {
    setConfirmLogout(false);
    logout();
    navigate(PATHS.shareholder.login, { replace: true, state: { notice: 'logged-out' } });
  }

  return (
    <div className="flex flex-col gap-5">
      <h1 className="m-0 text-2xl/8 font-semibold text-heading">
        {t('shareholderProfile.title')}
      </h1>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:items-start">
        {/* بطاقة هوية المساهم (اليمين في العربية) */}
        <section
          {...identityTilt}
          aria-label={t('shareholderProfile.title')}
          style={BRAND_PATTERN_STYLE}
          className="rl-tilt-3d flex flex-col overflow-hidden rounded-md bg-sidebar p-4 text-on-sidebar shadow-card hover:shadow-overlay sm:p-6"
        >
          <div className="flex items-center gap-3.5 pb-5">
            <span
              aria-hidden="true"
              className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-accent text-lg font-bold text-on-accent"
            >
              {name.trim().charAt(0) || '؟'}
            </span>
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate text-lg/7 font-semibold text-on-sidebar">{name}</span>
              <bdi dir="ltr" className="w-fit text-sm/5 text-on-sidebar-muted tabular-nums">
                {formatPhoneReadable(phone)}
              </bdi>
            </div>
          </div>

          <dl className="m-0 flex flex-col divide-y divide-on-sidebar/12 border-t border-on-sidebar/12">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-3.5">
              <dt className="text-xs/4.5 text-on-sidebar-muted">
                {t('shareholderProfile.accountNumber')}
              </dt>
              <dd className="m-0 inline-flex items-center gap-2">
                <bdi dir="ltr" className="text-sm/5 font-semibold text-on-sidebar tabular-nums">
                  {accountNumber}
                </bdi>
                <button
                  type="button"
                  onClick={() => void handleCopyAccount()}
                  aria-label={
                    copied
                      ? t('shareholderProfile.copiedAccount')
                      : t('shareholderProfile.copyAccount')
                  }
                  className="inline-flex size-7 cursor-pointer items-center justify-center rounded-sm border-0 bg-on-sidebar/10 text-on-sidebar transition-colors hover:bg-on-sidebar/20"
                >
                  {copied ? (
                    <Check size={14} strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <Copy size={14} strokeWidth={1.5} aria-hidden="true" />
                  )}
                </button>
              </dd>
            </div>

            <div className="flex items-center justify-between gap-3 py-3.5">
              <dt className="text-xs/4.5 text-on-sidebar-muted">
                {t('shareholderProfile.currency')}
              </dt>
              <dd className="m-0 text-sm/5 font-semibold text-on-sidebar">
                {t('shareholderProfile.currencyValue')}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-3 py-3.5">
              <dt className="text-xs/4.5 text-on-sidebar-muted">
                {t('shareholderProfile.memberSince')}
              </dt>
              <dd className="m-0">
                <bdi dir="ltr" className="text-sm/5 font-semibold text-on-sidebar tabular-nums">
                  {memberSince}
                </bdi>
              </dd>
            </div>
          </dl>

          <p className="m-0 mt-1 flex items-center gap-2 border-t border-on-sidebar/12 pt-4 text-xs/4.5 text-on-sidebar-muted">
            <Info size={14} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
            <span>{t('shareholderProfile.editNote')}</span>
          </p>
        </section>

        {/* الإعدادات والتواصل والأمان وتسجيل الخروج (اليسار في العربية) */}
        <div className="flex flex-col gap-4">
          <div className="overflow-hidden rounded-md border border-border bg-surface shadow-card">
            <button
              type="button"
              onClick={() => void changeLanguage(nextLang)}
              className="flex w-full cursor-pointer items-center justify-between gap-3 border-0 bg-transparent px-5 py-4 text-start transition-colors hover:bg-surface-2"
            >
              <span className="flex min-w-0 items-center gap-3.5">
                <span
                  aria-hidden="true"
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-text"
                >
                  <Globe size={18} strokeWidth={1.5} />
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-sm/5 font-semibold text-heading">
                    {t('shareholderProfile.language')}
                  </span>
                  <span className="text-xs/4.5 text-text-muted">
                    {LANGUAGES[currentLang].label}
                  </span>
                </span>
              </span>
              <ChevronLeft
                size={16}
                strokeWidth={1.5}
                className="shrink-0 text-text-muted ltr:rotate-180"
                aria-hidden="true"
              />
            </button>

            <div className="border-t border-border">
              <button
                type="button"
                aria-expanded={contactOpen}
                onClick={() => setContactOpen((prev) => !prev)}
                className="flex w-full cursor-pointer items-center justify-between gap-3 border-0 bg-transparent px-5 py-4 text-start transition-colors hover:bg-surface-2"
              >
                <span className="flex min-w-0 items-center gap-3.5">
                  <span
                    aria-hidden="true"
                    className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-text-muted"
                  >
                    <MessageSquare size={18} strokeWidth={1.5} />
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-sm/5 font-semibold text-heading">
                      {t('shareholderProfile.contactTitle')}
                    </span>
                    <span className="text-xs/4.5 text-text-muted">
                      {t('shareholderProfile.contactSubtitle')}
                    </span>
                  </span>
                </span>
                <ChevronLeft
                  size={16}
                  strokeWidth={1.5}
                  className={cx(
                    'shrink-0 text-text-muted transition-transform',
                    contactOpen ? '-rotate-90' : 'ltr:rotate-180',
                  )}
                  aria-hidden="true"
                />
              </button>

              {contactOpen && (
                <div className="flex flex-col gap-2 border-t border-border bg-surface-2/60 px-5 py-4 text-sm/5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-text-muted">
                      <Phone size={15} strokeWidth={1.5} aria-hidden="true" />
                      {t('shareholderProfile.contactWhatsapp')}
                    </span>
                    <bdi dir="ltr" className="font-semibold text-heading tabular-nums">
                      +963 11 000 0000
                    </bdi>
                  </div>
                  <p className="m-0 text-xs/4.5 text-text-muted">
                    {t('shareholderProfile.contactHours')}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* أمان الجلسة على الويب */}
          <div className="flex items-start gap-3 rounded-md border border-border bg-primary-soft/60 px-5 py-4">
            <ShieldCheck
              size={18}
              strokeWidth={1.75}
              className="mt-0.5 shrink-0 text-primary-text"
              aria-hidden="true"
            />
            <div className="flex flex-col gap-1">
              <h2 className="m-0 text-sm/5 font-semibold text-heading">
                {t('shareholderProfile.securityTitle')}
              </h2>
              <p className="m-0 text-xs/4.5 text-text-muted">
                {t('shareholderProfile.securityBody', { minutes: SHAREHOLDER_SESSION_MINUTES })}
              </p>
            </div>
          </div>

          {/* زر تسجيل الخروج */}
          <button
            type="button"
            onClick={() => setConfirmLogout(true)}
            className="flex w-full cursor-pointer items-center gap-3.5 rounded-md border border-border bg-surface px-5 py-4 text-start shadow-card transition-colors hover:bg-danger-soft/40"
          >
            <span
              aria-hidden="true"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-sm bg-danger-soft text-danger"
            >
              <LogOut size={18} strokeWidth={1.5} />
            </span>
            <span className="text-sm/5 font-semibold text-danger">
              {t('shareholderProfile.logout')}
            </span>
          </button>
        </div>
      </div>

      <ShareholderLogoutDialog
        open={confirmLogout}
        onCancel={() => setConfirmLogout(false)}
        onConfirm={handleConfirmLogout}
      />
    </div>
  );
}
