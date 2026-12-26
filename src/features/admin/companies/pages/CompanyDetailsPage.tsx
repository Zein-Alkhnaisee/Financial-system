import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '@/ui';
import { AsyncState } from '@/components';
import { env } from '@/configs/env';
import { PATHS, platformCompanyHistoryPath, platformCompanyRecoveryPath } from '@/configs/paths';
import { useHeaderMeta } from '@/layouts/DashboardLayout/HeaderActionsContext.tsx';
import { PlatformAlert, PlatformButton, SectionHeading } from '@/features/platform';
import { CARD, CompanyStatus, METRICS, Metric } from '../components/CompanyUi.tsx';
import { ACTION_LABELS, clock, shortDate } from '../components/companyFormat.ts';
import { useCompany } from '../components/useCompany.ts';
import { CompanyStatusDialog, type CompanyStatusAction } from '../components/CompanyStatusDialog.tsx';
import { reportedDay } from '../services/companiesApi.ts';
import { getInvitee } from '../services/provisioningApi.ts';
import { AwaitingSuperAdmin } from '../components/AwaitingSuperAdmin.tsx';
import { InviteSuperAdminDialog, type InviteMode } from '../components/InviteSuperAdminDialog.tsx';
import type { PlatformCompany, SuperAdminInvitation, SuperAdminInvitee } from '../types/companies.types.ts';

/** PA03 / PA03-A تفاصيل شركة، وPA11 لشركة نشطة بلا سوبر أدمن مفعّل */
export function CompanyDetailsPage() {
  const navigate = useNavigate();
  const query = useCompany();
  const company = query.data;
  useHeaderMeta({ title: 'تفاصيل الشركة', breadcrumb: [{ label: 'الشركات', href: `#${PATHS.admin.companies}` }, { label: 'تفاصيل الشركة' }] });

  const back = <PlatformButton variant="secondary" className="w-45" onClick={() => navigate(PATHS.admin.companies)}>العودة إلى الشركات</PlatformButton>;

  return (
    <AsyncState isLoading={query.isLoading} isError={query.isError} onRetry={() => query.refetch()}>
      {!company ? (
        <div className={`${CARD} flex flex-col items-center gap-4 p-6`}>
          <EmptyState title="الشركة غير موجودة" description="تحقق من الرابط أو ارجع إلى القائمة." />
          {back}
        </div>
      ) : (
        <Details company={company} back={back} />
      )}
    </AsyncState>
  );
}

/** نتيجة الإجراء تظهر أعلى الصفحة، فننقل الشاشة إليها إن كان المستخدم قد نزل */
const reveal = (el: HTMLElement | null) => el?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });

function Details({ company, back }: { company: PlatformCompany; back: React.ReactNode }) {
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<CompanyStatusAction | null>(null);
  const [done, setDone] = useState<CompanyStatusAction | null>(null);
  const [inviting, setInviting] = useState<InviteMode | null>(null);
  const [invitation, setInvitation] = useState<SuperAdminInvitation | null>(null);
  const active = company.status === 'active';
  // السوبر أدمن المفعّل محسوب ضمن العدّاد، فصفر (أو قبل أول عدّ) يعني أنه لم يقبل دعوته بعد
  const awaitingSuperAdmin = !company.adminsCount;
  const queryClient = useQueryClient();
  const inviteeKey = ['platform', 'invitee', company.id];
  // بعد إرسال دعوة نحفظ ما ردّ به الخادم، فهو أحدث من طلب الإنشاء
  const invitee = useQuery({ queryKey: inviteeKey, queryFn: () => getInvitee(company.id), enabled: active && awaitingSuperAdmin, staleTime: Infinity });
  const openHistory = () => navigate(platformCompanyHistoryPath(company.id));
  const openStatus = () => { setDone(null); setInvitation(null); setDialog(active ? 'suspended' : 'reactivated'); };

  return (
    <>
      {(done || invitation) && (
        <div key={done ?? invitation?.expiresAt} ref={reveal} className="scroll-mt-4">
          {done === 'suspended' && (
            <PlatformAlert tone="success" title="تم إيقاف الشركة بنجاح">تم إبطال سياقات جلسات الشركة. تم حفظ السبب في سجل حالة الشركة.</PlatformAlert>
          )}
          {done === 'reactivated' && (
            <PlatformAlert tone="success" title="تمت إعادة تفعيل الشركة بنجاح">يمكن لمستخدمي الشركة تسجيل الدخول من جديد. لا يتم استعادة الجلسات القديمة.</PlatformAlert>
          )}
          {invitation && (
            <PlatformAlert tone="success" title="أُرسلت دعوة السوبر أدمن">
              إلى <bdi dir="ltr">{invitation.email}</bdi>، صالحة حتى <bdi dir="ltr">{shortDate(invitation.expiresAt)} {clock(invitation.expiresAt)}</bdi>.
            </PlatformAlert>
          )}
        </div>
      )}
      {active && awaitingSuperAdmin ? (
        <AwaitingSuperAdmin
          company={company}
          invitee={invitee.data ?? null}
          inviteeLoading={invitee.isLoading}
          back={back}
          onInvite={(mode) => { setDone(null); setInvitation(null); setInviting(mode); }}
          onSuspend={openStatus}
          onHistory={openHistory}
        />
      ) : (
        <>
          <div className={`${CARD} flex min-h-24 flex-wrap items-center justify-between gap-3 px-5 py-4`}>
            <div className="min-w-0">
              <h2 className="m-0 text-[22px] font-bold leading-[1.45] text-heading min-[480px]:text-[26px]">{company.name}</h2>
              <p className="m-0 text-sm text-text-muted">أنشئت <bdi dir="ltr">{shortDate(company.createdAt)}</bdi>&nbsp;&nbsp; • &nbsp;&nbsp;<bdi dir="ltr">{company.slug}</bdi></p>
            </div>
            <div className="flex items-center gap-3">
              <CompanyStatus status={company.status} />
              {back}
            </div>
          </div>

          {!active && (
            <PlatformAlert tone="warning" title="هذه الشركة موقوفة">الوصول متوقف لهذه الشركة فقط. الطلبات والحجوزات محفوظة، والمهل مستمرة.</PlatformAlert>
          )}

          <div className={METRICS}>
            <Metric label="عدد المساهمين" value={company.shareholdersCount ?? '—'} hint={company.updatedAt ? 'وفق آخر تحديث' : 'لم يُحسب بعد'} />
            <Metric label="عدد الأدمن" value={company.adminsCount ?? '—'} hint={company.updatedAt ? 'وفق آخر تحديث' : 'لم يُحسب بعد'} />
            <Metric
              label="آخر تحديث"
              value={company.updatedAt ? clock(company.updatedAt) : '—'}
              hint={company.updatedAt ? `${company.updatedAt.slice(0, 10) === reportedDay() ? 'اليوم' : shortDate(company.updatedAt)} · آخر قيمة موثوقة` : 'لم يُحسب بعد'}
            />
          </div>

          <div className="grid items-start gap-5 min-[1180px]:grid-cols-[minmax(0,576fr)_minmax(0,380fr)]">
            <section className={`${CARD} flex flex-col gap-3 p-5`}>
              <SectionHeading title="سجل حالة الشركة" text="التاريخ والسبب وحالة الشركة بعد الإجراء." />
              {company.history.length === 0 && <p className="m-0 text-[13px] text-text-muted">لم تُوقف هذه الشركة من قبل.</p>}
              {company.history.slice(0, 2).map((event, i) => (
                <div key={`${event.at}-${i}`} className="flex flex-col gap-1 rounded-[14px] bg-surface-2 p-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-bold">{ACTION_LABELS[event.action]}</span>
                    <CompanyStatus status={event.statusAfter} />
                  </div>
                  <bdi dir="ltr" className="self-start text-xs text-text-muted">{shortDate(event.at)} · {clock(event.at)}</bdi>
                  <span className="text-[13px]">{event.reason}</span>
                </div>
              ))}
              <PlatformButton variant="secondary" className="w-42.5 self-end" onClick={openHistory}>
                عرض السجل الكامل
              </PlatformButton>
            </section>

            <section className={`${CARD} flex flex-col gap-3 p-5`}>
              <SectionHeading title="إدارة حالة الشركة" text="يُسجل كل إجراء مع سببه في التدقيق المركزي." />
              <PlatformButton variant={active ? 'danger' : 'blue'} onClick={openStatus}>
                {active ? 'إيقاف الشركة' : 'إعادة تفعيل الشركة'}
              </PlatformButton>
              {awaitingSuperAdmin && (
                <>
                  <div className="my-1 border-t border-border" />
                  <SectionHeading title="دعوة السوبر أدمن" text="لم يُفعّل السوبر أدمن حسابه بعد. أعد تفعيل الشركة أولًا لتتمكن من إرسال الدعوة." />
                </>
              )}
              {/* استعادة الوصول لا endpoint لها بعد */}
              {env.useMocks && (
                <>
                  <div className="my-1 border-t border-border" />
                  <SectionHeading title="استعادة حساب السوبر أدمن" text="مساعدة استثنائية بعد التحقق الموثوق من ممثل الشركة المخول." />
                  <PlatformButton variant="secondary" onClick={() => navigate(platformCompanyRecoveryPath(company.id))}>مساعدة في استعادة الوصول</PlatformButton>
                </>
              )}
            </section>
          </div>
        </>
      )}

      {inviting && (
        <InviteSuperAdminDialog
          company={company}
          mode={inviting}
          invitee={invitee.data ?? null}
          onClose={() => setInviting(null)}
          // قد يكون السوبر أدمن فعّل حسابه في الأثناء
          onFailed={() => void queryClient.invalidateQueries({ queryKey: ['platform', 'company', company.id] })}
          onSent={(sent) => {
            queryClient.setQueryData<SuperAdminInvitee>(inviteeKey, { name: sent.name, email: sent.email, fromRequest: false });
            setInvitation(sent);
            setInviting(null);
          }}
        />
      )}
      {dialog && (
        <CompanyStatusDialog company={company} action={dialog} onClose={() => setDialog(null)} onDone={() => { setDone(dialog); setDialog(null); }} />
      )}
    </>
  );
}
