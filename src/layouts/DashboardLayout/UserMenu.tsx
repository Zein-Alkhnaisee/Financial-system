import { DropdownMenu } from '@/design-system';
import { USER_AVATAR, USER_NAME, USER_ROLE, USER_TEXT } from '@/design-system/components/_styles.ts';

const TRIGGER = 'inline-flex cursor-pointer items-center gap-2 rounded-sm border border-transparent bg-transparent px-2 py-1 text-start text-inherit hover:border-border hover:bg-surface-2 aria-expanded:border-border aria-expanded:bg-surface-2';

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
      triggerClassName={TRIGGER}
      trigger={
        <>
          <span className={USER_AVATAR} aria-hidden="true">{name.trim().charAt(0)}</span>
          <span className={USER_TEXT}>
            <span className={USER_NAME}>{name}</span>
            {roleLabel && <span className={USER_ROLE}>{roleLabel}</span>}
          </span>
          <span className="text-[10px] text-text-muted" aria-hidden="true">▾</span>
        </>
      }
      header={
        <>
          <span className="text-[13px] font-semibold text-text">{name}</span>
          {email && <bdi dir="ltr" className="text-xs/5.5 text-text-muted">{email}</bdi>}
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
