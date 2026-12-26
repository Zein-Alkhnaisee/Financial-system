import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowDownToLine, ArrowLeft, FileText, Landmark, Mail, Plus, TrendingUp, UserRound, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Amount, AnimatedNumber, Button, EmptyState, StatCard, StatusBadge } from '@/ui';
import { AsyncState } from '@/components';
import { env } from '@/configs/env';
import { PATHS } from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import { useAdminRequestsSummary } from '@/features/admin/requests';
import { useCan } from '@/hooks/useCan';
import { useAuthStore } from '@/store/authStore';
import { currencyLabel, hoursLabel, isoToDMY } from '@/utils';
import { isNewCompany, type DashboardData } from '../types/dashboard.types.ts';
import type { Money } from '@/types/money';
import { getDashboard, type DashboardScenario } from '../services/dashboardApi.ts';
import { DashboardSkeleton } from '../components/DashboardSkeleton.tsx';
import { OnboardingChecklist } from '../components/OnboardingChecklist.tsx';
import { PANEL, PANEL_HEAD, PANEL_LINK, PANEL_TITLE } from '../components/panelStyles.ts';

type Tone = 'capital' | 'profit';

// المبلغ الكبير يصغر مع عرض البطاقة نفسها ولا يُقطع. «!» ليغلب حجم الخط الثابت لـ Amount xl
const MONEY_CARD = '@container';
const FLUID_AMOUNT = 'text-[clamp(1.25rem,12.5cqi,1.875rem)]!';

/** مبلغ لكل عملة على حدة: الأولى كبيرة والباقي تحتها. لا جمع بين العملات أبدًا */
function moneyCard(label: string, items: Money[], tone: Tone, hint: string, icon: ReactNode) {
  const [first, ...rest] = items;
  return (
    <StatCard
      outlined
      label={label}
      icon={icon}
      accent={tone}
      value={first ? <Amount value={first.amount} currency={currencyLabel(first.currency)} tone={tone} size="xl" className={FLUID_AMOUNT} /> : <Amount value="0.00" tone="neutral" size="xl" className={FLUID_AMOUNT} />}
      secondary={rest.map((m) => <Amount key={m.currency} value={m.amount} currency={currencyLabel(m.currency)} tone={tone} size="sm" />)}
      hint={hint}
      className={MONEY_CARD}
    />
  );
}

function Panel({ title, linkLabel, linkTo, children }: { title: string; linkLabel: string; linkTo?: string; children: ReactNode }) {
  return (
    <section className={PANEL}>
      <header className={PANEL_HEAD}>
        <h2 className={PANEL_TITLE}>{title}</h2>
        {linkTo && (
          <Link to={linkTo} className={PANEL_LINK}>
            {linkLabel}
            <ArrowLeft size={14} aria-hidden="true" />
          </Link>
        )}
      </header>
      <ul className="m-0 list-none p-0">{children}</ul>
    </section>
  );
}

function Stats({ data }: { data: DashboardData }) {
  const { depositsThisMonth: dep } = data;
  return (
    <div className="rl-stagger grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      <StatCard
        outlined
        label="المساهمون النشطون"
        accent="primary"
        icon={<Users size={16} strokeWidth={1.75} />}
        value={data.activeShareholders}
        hint={<>{data.suspendedShareholders} موقوفون · <bdi dir="ltr">+{data.newShareholdersThisMonth}</bdi> هذا الشهر</>}
      />
      {moneyCard('إجمالي رأس المال', data.totalCapital, 'capital', 'لكل عملة على حدة', <Landmark size={16} strokeWidth={1.75} />)}
      {moneyCard('الأرباح المتاحة', data.availableProfit, 'profit', 'لم تُسحب بعد', <TrendingUp size={16} strokeWidth={1.75} />)}
      <StatCard
        outlined
        label="إيداعات نوفمبر"
        accent="warning"
        icon={<ArrowDownToLine size={16} strokeWidth={1.75} />}
        value={dep.count}
        hint={dep.lastDate ? <>آخرها <bdi dir="ltr">{isoToDMY(dep.lastDate)}</bdi></> : undefined}
      />
    </div>
  );
}

function RequestsOverviewStrip() {
  const { t } = useTranslation();
  const summaryQuery = useAdminRequestsSummary(true);
  const summary = summaryQuery.data;
  if (!summary) return null;

  return (
    <div className="rl-stagger grid grid-cols-1 gap-4 md:grid-cols-2">
      <Link
        to={PATHS.admin.requests}
        className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-surface px-4 py-3.5 no-underline shadow-card transition-[transform,box-shadow,border-color] duration-(--duration-base) hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card-hover sm:px-6 sm:py-4"
      >
        <div className="flex flex-col gap-1">
          <span className="text-sm/5.5 text-text-muted">{t('adminRequests.summary.dashboardPending')}</span>
          <AnimatedNumber value={summary.pendingCount} className="w-fit text-2xl/8 font-semibold text-heading" />
        </div>
        <span className={PANEL_LINK}>
          {t('adminRequests.summary.openRequests')}
          <ArrowLeft size={14} className="ltr:rotate-180" aria-hidden="true" />
        </span>
      </Link>

      <Link
        to={`${PATHS.admin.requests}?type=capital_withdrawal`}
        className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-surface px-4 py-3.5 no-underline shadow-card transition-[transform,box-shadow,border-color] duration-(--duration-base) hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card-hover sm:px-6 sm:py-4"
      >
        <div className="flex flex-col gap-1">
          <span className="text-sm/5.5 text-text-muted">{t('adminRequests.summary.dashboardDue')}</span>
          {summary.dueWithin30Days.length > 0 ? (
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              {summary.dueWithin30Days.map((m) => (
                <Amount
                  key={m.currency}
                  value={m.amount}
                  currency={currencyLabel(m.currency)}
                  tone="capital"
                  size="lg"
                />
              ))}
            </div>
          ) : (
            <span className="text-sm/5.5 font-medium text-text-muted">
              {t('adminRequests.summary.noneDue')}
            </span>
          )}
        </div>
        <span className={PANEL_LINK}>
          {t('adminRequests.summary.openRequests')}
          <ArrowLeft size={14} className="ltr:rotate-180" aria-hidden="true" />
        </span>
      </Link>
    </div>
  );
}

function Content({ data }: { data: DashboardData }) {
  const can = useCan();
  const showInvites = can(PERM.invitesManage);
  const showOperations = can(PERM.auditView);
  const showRequests = can(PERM.requestsProcess);
  return (
    <>
      <Stats data={data} />
      {showRequests && <RequestsOverviewStrip />}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
        <Panel title="آخر الإيداعات" linkLabel="عرض الكل" linkTo={can(PERM.shareholdersView) ? PATHS.admin.shareholders : undefined}>
          {data.recentDeposits.map((d) => (
            <li key={d.id} className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border px-4 py-3 first:border-t-0 sm:flex-nowrap sm:px-6">
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate text-sm font-medium text-heading">{d.shareholderName}</span>
                <span className="text-xs text-text-muted"><bdi dir="ltr">{d.date}</bdi> · سجّله {d.recordedBy}</span>
              </div>
              <Amount value={d.money.amount} currency={currencyLabel(d.money.currency)} tone="capital" size="md" className="shrink-0" />
            </li>
          ))}
        </Panel>
        {(showInvites || showOperations) && (
          <div className="flex min-w-0 flex-col gap-4">
            {showInvites && (
              <Panel title="دعوات بانتظار القبول" linkLabel="الدعوات" linkTo={PATHS.admin.security}>
                {data.pendingInvites.map((inv) => (
                  <li key={inv.id} className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border px-4 py-3 first:border-t-0 sm:flex-nowrap sm:px-6">
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate text-sm font-medium text-heading">{inv.name}</span>
                      <bdi dir="ltr" className="w-fit max-w-full truncate text-xs text-text-muted">{inv.email}</bdi>
                    </div>
                    {inv.status === 'pending'
                      ? <StatusBadge status="pending" label={`تنتهي خلال ${hoursLabel(inv.expiresInHours ?? 0)}`} />
                      : <StatusBadge status="expired" label="منتهية · أعد الإرسال" />}
                  </li>
                ))}
              </Panel>
            )}
            {showOperations && (
              <Panel title="آخر العمليات" linkLabel="سجل التدقيق" linkTo={PATHS.admin.auditLogs}>
                {data.recentOperations.map((op) => (
                  <li key={op.id} className="flex min-h-16 items-center justify-between gap-4 border-t border-border px-4 py-3 first:border-t-0 sm:px-6">
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-sm font-medium text-heading"><b className="font-semibold">{op.action}</b> · <span className="text-xs text-text-muted">{op.target}</span></span>
                      <span className="text-xs text-text-muted">{op.actor} · <bdi dir="ltr">{op.at}</bdi></span>
                    </div>
                  </li>
                ))}
              </Panel>
            )}
          </div>
        )}
      </div>
    </>
  );
}

/**
 * الرئيسية. الإجراءات والأقسام تظهر بحسب صلاحيات الأدمن.
 * معاينة الحالات في وضع المحاكاة فقط: ‎#/admin/home?preview=loading أو ‎?preview=empty
 * (أو الدخول ببريد يبدأ بـ empty).
 */
export function DashboardPage() {
  const navigate = useNavigate();
  const can = useCan();
  const email = useAuthStore((s) => s.user?.email);
  const [params] = useSearchParams();
  const preview = env.useMocks ? params.get('preview') : null;
  const scenario: DashboardScenario | undefined = preview === 'empty' || (env.useMocks && email?.startsWith('empty')) ? 'empty' : undefined;

  const query = useQuery({
    queryKey: ['admin', 'dashboard', scenario ?? 'default'],
    queryFn: () => getDashboard(scenario),
    // لا يوجد endpoint للوحة الرئيسية بعد: في الوضع الفعلي لا نطلب شيئًا ونعرض رسالة بدل خطأ
    enabled: preview !== 'loading' && env.useMocks,
  });
  const notConnected = !env.useMocks;
  const isLoading = preview === 'loading' || (env.useMocks && query.isLoading);
  const data = query.data;
  const showOnboarding = !!data && isNewCompany(data);

  return (
    <div className="flex flex-col gap-6">
      {!showOnboarding && (
        <div className="flex flex-wrap justify-center gap-2">
          {can(PERM.shareholdersCreate) && (
            <Button variant="accent" onClick={() => navigate(PATHS.admin.newShareholder)}>
              <Plus size={16} aria-hidden="true" /> إضافة مساهم
            </Button>
          )}
          {can(PERM.reportsView) && (
            <Button variant="secondary" onClick={() => navigate(PATHS.admin.statements)}>
              <FileText size={16} aria-hidden="true" /> كشف حساب
            </Button>
          )}
          {can(PERM.shareholdersView) && (
            <Button variant="secondary" onClick={() => navigate(PATHS.admin.shareholders)}>
              <UserRound size={16} aria-hidden="true" /> المساهمون
            </Button>
          )}
          {can(PERM.invitesManage) && (
            <Button variant="secondary" onClick={() => navigate(PATHS.admin.security)}>
              <Mail size={16} aria-hidden="true" /> دعوة أدمن
            </Button>
          )}
        </div>
      )}
      {notConnected ? (
        <section className="rounded-md border border-border bg-surface p-6 shadow-card">
          <EmptyState title="مؤشرات الرئيسية غير متاحة بعد" description="ستظهر هنا الأرقام والملخصات عند ربط هذه الشاشة بالخادم. بقية الأقسام متاحة من القائمة." />
        </section>
      ) : isLoading ? (
        <DashboardSkeleton />
      ) : (
        <AsyncState isLoading={false} isError={query.isError} isEmpty={false} empty={undefined} onRetry={() => query.refetch()}>
          {data && (showOnboarding ? <OnboardingChecklist /> : <Content data={data} />)}
        </AsyncState>
      )}
    </div>
  );
}