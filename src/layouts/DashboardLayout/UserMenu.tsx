import { ChevronDown, KeyRound, LogOut, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DropdownMenu } from '@/ui';

const TRIGGER =
  'group inline-flex h-12 cursor-pointer items-center gap-3 rounded-xl border border-border bg-surface-2 ps-1.5 pe-2 text-start text-inherit transition duration-200 hover:border-primary-text/40 hover:shadow-card aria-expanded:border-primary-text/40 aria-expanded:shadow-card';

interface UserMenuProps {
  name: string;
  email?: string;
  roleLabel?: string;
  onProfile: () => void;
  onChangePassword: () => void;
  onLogout: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '؟';
  return parts[0].charAt(0);
}

/** قائمة الحساب في الرأس: بيانات المستخدم، ثم الملف الشخصي وتغيير كلمة المرور، ثم الخروج (خطر، في الآخر) */
export function UserMenu({ name, email, roleLabel, onProfile, onChangePassword, onLogout }: UserMenuProps) {
  const { t } = useTranslation();
  const initial = getInitials(name);

  return (
    <DropdownMenu
      label={t('userMenu.label')}
      triggerClassName={TRIGGER}
      trigger={
        <>
          <span
            className="relative inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary-hover text-sm font-semibold text-on-primary shadow-sm ring-2 ring-primary-soft"
            aria-hidden="true"
          >
            {initial}
            <span className="absolute -end-0.5 -bottom-0.5 size-3 rounded-full border-2 border-surface-2 bg-success" />
          </span>
          <span className="hidden min-w-0 flex-col gap-0.5 sm:flex">
            <span className="max-w-36 truncate text-sm/5 font-semibold text-heading">{name}</span>
            {roleLabel && <span className="max-w-36 truncate text-xs/4 text-text-muted">{roleLabel}</span>}
          </span>
          <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-text-muted transition-colors duration-200 group-hover:text-heading group-aria-expanded:bg-primary-soft group-aria-expanded:text-primary-text">
            <ChevronDown
              size={15}
              strokeWidth={2.2}
              className="transition-transform duration-200 group-aria-expanded:rotate-180"
              aria-hidden="true"
            />
          </span>
        </>
      }
      header={
        <div className="flex min-w-52 items-center gap-2.5 py-0.5">
          <span
            className="inline-flex size-9.5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary-hover text-[15px] font-semibold text-on-primary shadow-sm"
            aria-hidden="true"
          >
            {initial}
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[13px] font-semibold text-heading">{name}</span>
              {roleLabel && (
                <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[11px] leading-4 font-semibold text-primary-text">
                  {roleLabel}
                </span>
              )}
            </div>
            {email && <bdi dir="ltr" className="text-xs text-text-muted">{email}</bdi>}
          </div>
        </div>
      }
      items={[
        {
          key: 'profile',
          label: (
            <span className="inline-flex items-center gap-2">
              <UserRound size={15} strokeWidth={1.9} aria-hidden="true" />
              <span>{t('userMenu.profile')}</span>
            </span>
          ),
          onSelect: onProfile,
        },
        {
          key: 'password',
          label: (
            <span className="inline-flex items-center gap-2">
              <KeyRound size={15} strokeWidth={1.9} aria-hidden="true" />
              <span>{t('userMenu.changePassword')}</span>
            </span>
          ),
          onSelect: onChangePassword,
        },
        {
          key: 'logout',
          label: (
            <span className="inline-flex items-center gap-2">
              <LogOut size={15} strokeWidth={1.9} aria-hidden="true" />
              <span>{t('userMenu.logout')}</span>
            </span>
          ),
          tone: 'danger',
          separatorBefore: true,
          onSelect: onLogout,
        },
      ]}
    />
  );
}
