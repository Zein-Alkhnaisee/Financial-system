import { DropdownMenu } from '@/design-system';

interface UserMenuProps {
  name: string;
  email?: string;
  roleLabel?: string;
  onProfile: () => void;
  onChangePassword: () => void;
  onLogout: () => void;
}

/** قائمة الحساب في الرأس: بيانات المستخدم، ثم الملف الشخصي وتغيير كلمة المرور، ثم الخروج (خطر، في الآخر) */
export function UserMenu({ name, email, roleLabel, onProfile, onChangePassword, onLogout }: UserMenuProps) {
  return (
    <DropdownMenu
      label="قائمة الحساب"
      triggerClassName="rl-user-trigger"
      trigger={
        <>
          <span className="rl-user-avatar" aria-hidden="true">{name.trim().charAt(0)}</span>
          <span className="rl-user-text">
            <span className="rl-user-name">{name}</span>
            {roleLabel && <span className="rl-user-role">{roleLabel}</span>}
          </span>
          <span className="rl-user-caret" aria-hidden="true">▾</span>
        </>
      }
      header={
        <>
          <span className="rl-menu-head-name">{name}</span>
          {email && <bdi dir="ltr" className="rl-menu-head-sub">{email}</bdi>}
        </>
      }
      items={[
        { key: 'profile', label: 'الملف الشخصي', onSelect: onProfile },
        { key: 'password', label: 'تغيير كلمة المرور', onSelect: onChangePassword },
        { key: 'logout', label: 'تسجيل الخروج', tone: 'danger', separatorBefore: true, onSelect: onLogout },
      ]}
    />
  );
}
