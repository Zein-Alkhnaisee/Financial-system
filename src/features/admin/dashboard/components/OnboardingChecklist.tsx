import { useNavigate } from 'react-router-dom';
import { Button, EmptyState } from '@/ui';
import { PATHS } from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import { useCan } from '@/hooks/useCan';

const STEPS = [
  { key: 'shareholder', title: 'أضف أول مساهم', desc: 'باسمه ورقم هاتفه ورأس ماله الأول.', cta: 'إضافة مساهم', variant: 'accent', to: PATHS.admin.newShareholder, permission: PERM.shareholdersCreate },
  { key: 'team', title: 'ادعُ فريقك', desc: 'أرسل دعوات للأدمن، واختر صلاحيات كل واحد.', cta: 'دعوة أدمن', variant: 'secondary', to: PATHS.admin.security, permission: PERM.invitesManage },
  { key: 'statement', title: 'أصدر أول كشف حساب', desc: 'بعد أول إيداع، اطبع الكشف أو احفظه PDF.', cta: 'كشف حساب', variant: 'secondary', to: PATHS.admin.statements, permission: PERM.statementsView },
];

/** شركة جديدة بلا مساهمين: ثلاث خطوات للبدء. لا تظهر إلا الخطوات التي يملك الأدمن صلاحيتها */
export function OnboardingChecklist() {
  const navigate = useNavigate();
  const can = useCan();
  const steps = STEPS.filter((s) => can(s.permission));

  if (!steps.length) {
    return <EmptyState title="لا توجد بيانات بعد" description="شركتك جديدة. ستظهر هنا الأرقام بعد إضافة أول مساهم." />;
  }
  return (
    <div className="flex flex-col gap-3">
      <p className="m-0 text-[13px] text-text-muted">شركتك جاهزة. ثلاث خطوات لتبدأ:</p>
      <ol className="m-0 list-none overflow-hidden rounded-md border border-border bg-surface p-0 shadow-card">
        {steps.map((s, i) => (
          <li key={s.key} className="flex flex-wrap items-center gap-3 border-t border-border px-4 py-3.5 first:border-t-0 sm:flex-nowrap sm:gap-4 sm:px-6 sm:py-3">
            <span className="inline-flex size-8 flex-none items-center justify-center rounded-full bg-primary-soft font-semibold text-primary-text tabular-nums" aria-hidden="true">{i + 1}</span>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-sm font-semibold text-heading">{s.title}</span>
              <span className="text-xs text-text-muted">{s.desc}</span>
            </div>
            <Button variant={s.variant} size="sm" onClick={() => navigate(s.to)} className="shrink-0 max-sm:ms-11">{s.cta}</Button>
          </li>
        ))}
      </ol>
    </div>
  );
}