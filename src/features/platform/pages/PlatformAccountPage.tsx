import type { ReactNode } from 'react';
import { BadgeCheck, CircleUserRound, KeyRound, LogOut, Mail, ShieldCheck, Timer, type LucideIcon } from 'lucide-react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { PATHS } from '@/configs/paths';
import { PLATFORM_SESSION_SECONDS } from '@/features/auth/utils/adminSession.ts';
import type { DashboardOutletContext } from '@/layouts/DashboardLayout';
import { useAuthStore } from '@/store/authStore';
import { BankCard } from '../components/BankCard.tsx';
import { PlatformButton } from '../components/PlatformButton.tsx';
import { PlatformPage, Tile } from '../components/PlatformPage.tsx';
import { PlatformStatus } from '../components/PlatformStatus.tsx';

/** PA01-L: بيانات الحساب مع بطاقته، ثم الأمان */
export function PlatformAccountPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { requestLogout } = useOutletContext<DashboardOutletContext>();

  return (
    <PlatformPage crumbs={[{ label: 'الحساب الشخصي' }]} title="الحساب الشخصي" subtitle="بياناتك وأمان حسابك في إدارة المنصة.">
      <div className="rl-tile grid overflow-hidden min-[720px]:grid-cols-[minmax(0,1fr)_320px] min-[1280px]:grid-cols-[minmax(0,1fr)_420px]">
        <Tile className="rounded-none! shadow-none!" title="بيانات الحساب" text="بيانات حساب مدير المنصة.">
          <div className="@container">
            <dl className="m-0 grid gap-x-8 @min-[460px]:grid-cols-2">
              <Field icon={CircleUserRound} label="الاسم">{user?.name}</Field>
              <Field icon={Mail} label="البريد الإلكتروني"><bdi dir="ltr" className="break-all">{user?.email}</bdi></Field>
              <Field icon={BadgeCheck} label="الدور الوظيفي">مدير المنصة (Platform Admin)</Field>
              <Field icon={ShieldCheck} label="حالة الحساب"><PlatformStatus kind="active" label="نشط" /></Field>
            </dl>
          </div>
        </Tile>
        <div className="flex items-center justify-center bg-linear-to-bl from-primary-soft to-[#CFE0FD] p-5 max-[719px]:order-first min-[1280px]:p-8">
          <BankCard state="night" title={user?.name} code="Platform Admin" footLabel="الدور الوظيفي" foot="مدير المنصة" className="max-w-[360px]" />
        </div>
      </div>

      <Tile title="أمان الحساب" className="@container">
        <ul className="m-0 flex list-none flex-col p-0 @min-[760px]:grid @min-[760px]:grid-cols-3">
          <SecurityItem icon={KeyRound} title="كلمة المرور" text="تُستعاد بطريقة آمنة عبر البريد المسجل.">
            <PlatformButton variant="secondary" onClick={() => navigate(PATHS.admin.forgotPassword)}>استعادة كلمة المرور</PlatformButton>
          </SecurityItem>
          <SecurityItem icon={Timer} title="الخروج التلقائي" text="تنتهي جلستك بعد هذه المدة دون نشاط.">
            <span className="text-sm text-text-muted"><strong className="text-2xl font-bold text-heading @min-[760px]:text-[34px]/11.5">{PLATFORM_SESSION_SECONDS / 60}</strong> دقيقة</span>
          </SecurityItem>
          <SecurityItem icon={LogOut} title="الجلسة الحالية" text="أنهِ الجلسة إذا كنت على جهاز مشترك.">
            <PlatformButton variant="danger" onClick={requestLogout}>تسجيل الخروج</PlatformButton>
          </SecurityItem>
        </ul>
      </Tile>
    </PlatformPage>
  );
}

function Field({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: ReactNode }) {
  return (
    <div className="py-3">
      <dt className="flex items-center gap-2 text-[13px] text-text-muted"><Icon size={16} aria-hidden="true" className="flex-none text-primary-text" />{label}</dt>
      <dd className="m-0 mt-1 text-base font-semibold break-words text-heading">{children}</dd>
    </div>
  );
}

/** سطر على الشاشات الضيقة، وعمود من ثلاثة على العريضة */
function SecurityItem({ icon: Icon, title, text, children }: { icon: LucideIcon; title: string; text: string; children: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 border-border py-4.5 not-first:border-t first:pt-0 last:pb-0 @min-[760px]:flex-col @min-[760px]:items-start @min-[760px]:gap-y-4 @min-[760px]:px-7 @min-[760px]:py-0 @min-[760px]:not-first:border-s @min-[760px]:not-first:border-t-0 @min-[760px]:first:ps-0 @min-[760px]:last:pe-0">
      <span aria-hidden="true" className="inline-flex size-11 flex-none items-center justify-center rounded-sm bg-primary-soft text-primary-text"><Icon size={20} /></span>
      <div className="min-w-0 flex-[1_1_140px] @min-[760px]:flex-auto">
        <h3 className="m-0 text-[15px] font-bold text-heading">{title}</h3>
        <p className="m-0 text-sm/6 text-text-muted">{text}</p>
      </div>
      {children}
    </li>
  );
}
