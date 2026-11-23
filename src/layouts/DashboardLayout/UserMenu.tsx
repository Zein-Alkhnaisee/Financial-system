import { ChevronDown, KeyRound, LogOut, UserRound } from 'lucide-react';
import { DropdownMenu } from '@/design-system';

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
  const initial = getInitials(name);

  return (
    <DropdownMenu
      label="قائمة الحساب"
      triggerClassName="rl-user-trigger"
      trigger={
        <>
          <span className="rl-user-avatar rl-user-avatar-brand" aria-hidden="true">
            {initial}
            <span className="rl-user-status" />
          </span>
          <span className="rl-user-text">
            <span className="rl-user-name">{name}</span>
            {roleLabel && <span className="rl-user-role">{roleLabel}</span>}
          </span>
          <ChevronDown size={15} strokeWidth={2} className="rl-user-caret" aria-hidden="true" />
        </>
      }
      header={
        <div className="rl-menu-profile">
          <span className="rl-user-avatar rl-user-avatar-brand rl-user-avatar-lg" aria-hidden="true">
            {initial}
          </span>
          <div className="rl-menu-profile-info">
            <div className="rl-menu-profile-top">
              <span className="rl-menu-head-name">{name}</span>
              {roleLabel && <span className="rl-menu-role-pill">{roleLabel}</span>}
            </div>
            {email && <bdi dir="ltr" className="rl-menu-head-sub">{email}</bdi>}
          </div>
        </div>
      }
      items={[
        {
          key: 'profile',
          label: (
            <span className="rl-menu-item-row">
              <UserRound size={15} strokeWidth={1.9} aria-hidden="true" />
              <span>الملف الشخصي</span>
            </span>
          ),
          onSelect: onProfile,
        },
        {
          key: 'password',
          label: (
            <span className="rl-menu-item-row">
              <KeyRound size={15} strokeWidth={1.9} aria-hidden="true" />
              <span>تغيير كلمة المرور</span>
            </span>
          ),
          onSelect: onChangePassword,
        },
        {
          key: 'logout',
          label: (
            <span className="rl-menu-item-row">
              <LogOut size={15} strokeWidth={1.9} aria-hidden="true" />
              <span>تسجيل الخروج</span>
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
