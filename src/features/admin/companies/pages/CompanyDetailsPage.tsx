import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Skeleton } from '@/ui';
import { AsyncState } from '@/components';
import { env } from '@/configs/env';
import { PATHS, platformCompanyHistoryPath, platformCompanyRecoveryPath } from '@/configs/paths';
import { Figure, PlatformAlert, PlatformButton, PlatformPage, Tile } from '@/features/platform';
import { CompanyCard } from '../components/CompanyCard.tsx';
import { CompanyStatus, MissingPage, awaitsSuperAdmin } from '../components/CompanyUi.tsx';
import { clock, shortDate } from '../components/companyFormat.ts';
import { useCompany } from '../components/useCompany.ts';
import { CompanyStatusDialog, type CompanyStatusAction } from '../components/CompanyStatusDialog.tsx';
import { StatusStrip, StatusTimeline } from '../components/StatusHistory.tsx';
import { reportedDay } from '../services/companiesApi.ts';
import { getInvitee } from '../services/provisioningApi.ts';
import { AwaitingSuperAdmin } from '../components/AwaitingSuperAdmin.tsx';
import { InviteSuperAdminDialog, type InviteMode } from '../components/InviteSuperAdminDialog.tsx';
import type { PlatformCompany, SuperAdminInvitation, SuperAdminInvitee } from '../types/companies.types.ts';

const CRUMBS = [{ label: 'الشركات', href: `#${PATHS.admin.companies}` }, { label: 'تفاصيل الشركة' }];

/** PA03 / PA03-A تفاصيل شركة، وPA11 لشركة نشطة بلا سوبر أدمن مفعّل */
export function CompanyDetailsPage() {
  const navigate = useNavigate();
  const query = useCompany({ fromList: true });
  const toList = () => navigate(PATHS.admin.companies);

  if (query.data) return <Details company={query.data} historyLoading={query.isPlaceholderData} onBack={toList} />;
  if (query.data === null) return <MissingPage crumb="الشركات" title="الشركة غير موجودة" description="تحقق من الرابط أو ارجع إلى القائمة." backLabel="العودة إلى الشركات" onBack={toList} />;
  return (
    <PlatformPage crumbs={CRUMBS} title="تفاصيل الشركة">
      <AsyncState isLoading={query.isLoading} isError={query.isError} onRetry={() => query.refetch()} />
    </PlatformPage>
  );
}

/** نتيجة الإجراء تظهر أعلى الصفحة، فننقل الشاشة إليها إن كان المستخدم قد نزل */
const reveal = (el: HTMLElement | null) => el?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });

function Details({ company, historyLoading, onBack }: { company: PlatformCompany; historyLoading: boolean; onBack: () => void }) {
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<CompanyStatusAction | null>(null);
  const [done, setDone] = useState<CompanyStatusAction | null>(null);
  const [inviting, setInviting] = useState<InviteMode | null>(null);
  const [invitation, setInvitation] = useState<SuperAdminInvitation | null>(null);
  const active = company.status === 'active';
  const awaiting = awaitsSuperAdmin(company);
  const queryClient = useQueryClient();
  const inviteeKey = ['platform', 'invitee', company.id];
  // بعد إرسال دعوة نحفظ ما ردّ به الخادم، فهو أحدث من طلب الإنشاء
  const invitee = useQuery({ queryKey: inviteeKey, queryFn: () => getInvitee(company.id), enabled: awaiting, staleTime: Infinity });
  const countHint = company.updatedAt ? 'وفق آخر تحديث' : 'لم يُحسب بعد';
  const today = reportedDay();

  return (
    <PlatformPage
      crumbs={CRUMBS}
      title={company.name}
      badge={<CompanyStatus pill status={company.status} />}
      actions={<PlatformButton variant="secondary" onClick={onBack}>العودة إلى الشركات</PlatformButton>}
      card={<CompanyCard company={company} />}
      aside={
        <Tile title="إدارة حالة الشركة" text="يُسجَّل كل إجراء مع سببه في التدقيق المركزي، ولا يحذف الإيقاف الشركة.">
          <PlatformButton variant={active ? 'danger' : 'blue'} className="w-full" onClick={() => { setDone(null); setInvitation(null); setDialog(active ? 'suspended' : 'reactivated'); }}>
            {active ? 'إيقاف الشركة' : 'إعادة تفعيل الشركة'}
          </PlatformButton>
          {!active && !company.adminsCount && (
            <p className="m-0 mt-4 text-sm/6 text-text-muted">لم يُفعّل السوبر أدمن حسابه بعد. أعد تفعيل الشركة أولًا لتتمكن من إرسال الدعوة.</p>
          )}
          {/* استعادة الوصول لا endpoint لها بعد */}
          {env.useMocks && !awaiting && (
            <div className="mt-6 border-t border-border pt-5">
              <h3 className="m-0 text-[15px] font-bold text-heading">استعادة حساب السوبر أدمن</h3>
              <p className="m-0 mb-4 text-sm/6 text-text-muted">مساعدة استثنائية بعد التحقق الموثوق من ممثل الشركة المخول.</p>
              <PlatformButton variant="secondary" className="w-full" onClick={() => navigate(platformCompanyRecoveryPath(company.id))}>مساعدة في استعادة الوصول</PlatformButton>
            </div>
          )}
        </Tile>
      }
    >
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
      {!active && (
        <PlatformAlert tone="warning" title="هذه الشركة موقوفة">الوصول متوقف لهذه الشركة فقط. الطلبات والحجوزات محفوظة، والمهل مستمرة.</PlatformAlert>
      )}

      {awaiting && <AwaitingSuperAdmin invitee={invitee.data ?? null} loading={invitee.isLoading} onInvite={(mode) => { setDone(null); setInvitation(null); setInviting(mode); }} />}

      <Tile>
        <dl className="m-0 mb-6 grid grid-cols-3 gap-4">
          <Figure label="عدد المساهمين" value={company.shareholdersCount ?? '—'} hint={countHint} />
          <Figure label="عدد الأدمن" value={company.adminsCount ?? '—'} hint={countHint} />
          <Figure
            label="آخر تحديث"
            value={company.updatedAt ? <bdi dir="ltr">{clock(company.updatedAt)}</bdi> : '—'}
            hint={company.updatedAt ? `${company.updatedAt.slice(0, 10) === today ? 'اليوم' : shortDate(company.updatedAt)}، آخر قيمة موثوقة` : 'لم يُحسب بعد'}
          />
        </dl>
        {historyLoading ? <Skeleton height={38} radius={8} /> : <StatusStrip company={company} today={today} />}
      </Tile>

      <Tile
        title="سجل حالة الشركة"
        text="التاريخ والسبب وحالة الشركة بعد الإجراء."
        action={<PlatformButton variant="secondary" onClick={() => navigate(platformCompanyHistoryPath(company.id))}>عرض السجل الكامل</PlatformButton>}
      >
        {historyLoading
          ? <Skeleton height={120} radius={12} />
          : company.history.length > 0
            ? <StatusTimeline events={company.history.slice(0, 2)} />
            : <p className="m-0 text-sm text-text-muted">لم تُوقف هذه الشركة من قبل.</p>}
      </Tile>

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
    </PlatformPage>
  );
}
