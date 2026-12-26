import { useNavigate } from 'react-router-dom';
import { PATHS } from '@/configs/paths';
import { useAuthStore } from '@/store/authStore';
import { BankCard } from '../components/BankCard.tsx';
import { PlatformButton } from '../components/PlatformButton.tsx';
import { Facts, PlatformPage, Tile } from '../components/PlatformPage.tsx';
import { PlatformStatus } from '../components/PlatformStatus.tsx';

/** PA01-L */
export function PlatformAccountPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  return (
    <PlatformPage
      crumbs={[{ label: 'الحساب الشخصي' }]}
      title="الحساب الشخصي"
      badge={<PlatformStatus pill kind="active" label="نشط" />}
      card={<BankCard state="night" title={user?.name} code="Platform Admin" footLabel="الدور الوظيفي" foot="مدير المنصة" />}
    >
      <Tile title="بيانات الحساب" text="بيانات حساب مدير المنصة.">
        <Facts rows={[
          ['الاسم', user?.name],
          ['البريد الإلكتروني', <bdi key="email" dir="ltr" className="break-all">{user?.email}</bdi>],
          ['الدور الوظيفي', 'مدير المنصة (Platform Admin)'],
        ]} />
      </Tile>
      <Tile title="أمان الحساب" text="يمكنك استعادة كلمة المرور بطريقة آمنة عبر البريد المسجل.">
        <PlatformButton variant="secondary" onClick={() => navigate(PATHS.admin.forgotPassword)}>استعادة كلمة المرور</PlatformButton>
      </Tile>
    </PlatformPage>
  );
}
