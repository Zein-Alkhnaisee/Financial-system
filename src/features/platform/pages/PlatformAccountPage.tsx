import { useNavigate } from 'react-router-dom';
import { TextField } from '@/ui';
import { PATHS } from '@/configs/paths';
import { useAuthStore } from '@/store/authStore';
import { SectionHeading, platformInput } from '../components/PlatformForm.tsx';
import { PlatformButton } from '../components/PlatformButton.tsx';
import { PlatformStatus } from '../components/PlatformStatus.tsx';

const CARD = 'flex flex-col gap-4 rounded-md border border-border bg-surface p-4 min-[640px]:p-6';

/** PA01-L */
export function PlatformAccountPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  return (
    <>
      <section className={CARD}>
        <SectionHeading title="الحساب الشخصي" text="بيانات حساب مدير المنصة." />
        <div className="flex flex-wrap items-center justify-between gap-3 py-1">
          <div className="flex min-w-0 flex-col">
            <span className="text-xl font-bold">{user?.name}</span>
            <bdi dir="ltr" className="self-start text-sm font-medium text-text-muted">{user?.email}</bdi>
          </div>
          <PlatformStatus kind="active" label="نشط" />
        </div>
        <div className="border-t border-border pt-4">
          <TextField id="platform-role" label="الدور الوظيفي" value="مدير المنصة (Platform Admin)" disabled inputClassName={platformInput()} />
        </div>
      </section>
      <section className={CARD}>
        <SectionHeading title="أمان الحساب" text="يمكنك استعادة كلمة المرور بطريقة آمنة عبر البريد المسجل." />
        <PlatformButton variant="secondary" className="w-50 self-start" onClick={() => navigate(PATHS.admin.forgotPassword)}>
          استعادة كلمة المرور
        </PlatformButton>
      </section>
    </>
  );
}
