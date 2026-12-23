import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { EmptyState, TextField } from '@/ui';
import { AsyncState } from '@/components';
import { PATHS, platformCompanyHistoryPath, platformCompanyRecoveryPath } from '@/configs/paths';
import { useHeaderMeta } from '@/layouts/DashboardLayout/HeaderActionsContext.tsx';
import { PlatformAlert, PlatformButton, platformInput } from '@/features/platform';
import { CARD, CompanyStatus, Metric, PageHeading } from '../components/CompanyUi.tsx';
import { ACTION_LABELS, clock, shortDate } from '../components/companyFormat.ts';
import { useCompany } from '../components/useCompany.ts';
import { CompanyStatusDialog, type CompanyStatusAction } from '../components/CompanyStatusDialog.tsx';
import { REPORTED_AT } from '../services/companiesApi.ts';
import type { PlatformCompany } from '../types/companies.types.ts';

const SECTION_TITLE = 'm-0 text-lg font-bold text-heading';
const SECTION_TEXT = 'm-0 text-[13px] text-text-muted';

/** PA03 / PA03-A تفاصيل شركة، و PA09-G بعد الإنشاء مباشرة */
export function CompanyDetailsPage() {
  const navigate = useNavigate();
  const justCreated = (useLocation().state as { created?: boolean } | null)?.created === true;
  const query = useCompany();
  const company = query.data;
  useHeaderMeta({ title: 'تفاصيل الشركة', breadcrumb: [{ label: 'الشركات' }, { label: 'تفاصيل الشركة' }] });

  const back = <PlatformButton variant="secondary" className="w-45" onClick={() => navigate(PATHS.admin.companies)}>العودة إلى الشركات</PlatformButton>;

  return (
    <AsyncState isLoading={query.isLoading} isError={query.isError} onRetry={() => query.refetch()}>
      {!company ? (
        <div className={`${CARD} flex flex-col items-center gap-4 p-6`}>
          <EmptyState title="الشركة غير موجودة" description="تحقق من الرابط أو ارجع إلى القائمة." />
          {back}
        </div>
      ) : justCreated ? (
        <NewCompany company={company} back={back} />
      ) : (
        <Details company={company} back={back} />
      )}
    </AsyncState>
  );
}

function Details({ company, back }: { company: PlatformCompany; back: React.ReactNode }) {
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<CompanyStatusAction | null>(null);
  const [done, setDone] = useState<CompanyStatusAction | null>(null);
  const active = company.status === 'active';

  return (
    <>
      <div className={`${CARD} flex min-h-24 flex-wrap items-center justify-between gap-3 px-5 py-4`}>
        <div className="min-w-0">
          <h2 className="m-0 text-[26px] font-bold leading-[1.45] text-heading">{company.name}</h2>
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

      <div className="grid gap-5 sm:grid-cols-3">
        <Metric label="عدد المساهمين" value={company.shareholdersCount} hint="وفق آخر تحديث" />
        <Metric label="عدد الأدمن" value={company.adminsCount} hint="وفق آخر تحديث" />
        <Metric label="آخر تحديث" value={clock(company.updatedAt)} hint={`${company.updatedAt.slice(0, 10) === REPORTED_AT.slice(0, 10) ? 'اليوم' : shortDate(company.updatedAt)} · آخر قيمة موثوقة`} />
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,576fr)_minmax(0,380fr)]">
        <section className={`${CARD} flex flex-col gap-3 p-5`}>
          <h3 className={SECTION_TITLE}>سجل حالة الشركة</h3>
          <p className={SECTION_TEXT}>التاريخ والسبب وحالة الشركة بعد الإجراء.</p>
          {company.history.slice(0, 2).map((event) => (
            <div key={event.at} className="flex flex-col gap-1 rounded-[14px] bg-surface-2 p-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-bold">{ACTION_LABELS[event.action]}</span>
                <CompanyStatus status={event.statusAfter} />
              </div>
              <bdi dir="ltr" className="self-start text-xs text-text-muted">{shortDate(event.at)} · {clock(event.at)}</bdi>
              <span className="text-[13px]">{event.reason}</span>
            </div>
          ))}
          <PlatformButton variant="secondary" className="w-42.5 self-end" onClick={() => navigate(platformCompanyHistoryPath(company.id))}>
            عرض السجل الكامل
          </PlatformButton>
        </section>

        <section className={`${CARD} flex flex-col gap-3 p-5`}>
          <h3 className={SECTION_TITLE}>إدارة حالة الشركة</h3>
          <p className={SECTION_TEXT}>يُسجل كل إجراء مع سببه في التدقيق المركزي.</p>
          <PlatformButton variant={active ? 'danger' : 'blue'} onClick={() => { setDone(null); setDialog(active ? 'suspended' : 'reactivated'); }}>
            {active ? 'إيقاف الشركة' : 'إعادة تفعيل الشركة'}
          </PlatformButton>
          <div className="my-1 border-t border-border" />
          <h3 className={SECTION_TITLE}>استعادة حساب السوبر أدمن</h3>
          <p className={SECTION_TEXT}>مساعدة استثنائية بعد التحقق الموثوق من ممثل الشركة المخول.</p>
          <PlatformButton variant="secondary" onClick={() => navigate(platformCompanyRecoveryPath(company.id))}>مساعدة في استعادة الوصول</PlatformButton>
        </section>
      </div>

      {done === 'suspended' && (
        <PlatformAlert tone="success" title="تم إيقاف الشركة بنجاح">تم إبطال سياقات جلسات الشركة. تم حفظ السبب في سجل حالة الشركة.</PlatformAlert>
      )}
      {done === 'reactivated' && (
        <PlatformAlert tone="success" title="تمت إعادة تفعيل الشركة بنجاح">يمكن لمستخدمي الشركة تسجيل الدخول من جديد. لا يتم استعادة الجلسات القديمة.</PlatformAlert>
      )}
      {dialog && (
        <CompanyStatusDialog company={company} action={dialog} onClose={() => setDialog(null)} onDone={() => { setDone(dialog); setDialog(null); }} />
      )}
    </>
  );
}

function NewCompany({ company, back }: { company: PlatformCompany; back: React.ReactNode }) {
  const field = (id: string, label: string, value: string, ltr = false) => (
    <TextField id={id} label={label} value={value} disabled dir={ltr ? 'ltr' : undefined} inputClassName={platformInput()} />
  );
  return (
    <>
      <PageHeading title={company.name} subtitle={<>أنشئت <bdi dir="ltr">{shortDate(company.createdAt)}</bdi>&nbsp;&nbsp; • &nbsp;&nbsp;<bdi dir="ltr">{company.slug}</bdi></>} action={back} />
      <PlatformAlert tone="success" title="تمت تهيئة الشركة بنجاح">تم إنشاء قاعدة البيانات المستقلة وحساب السوبر أدمن ومنحه جميع صلاحيات الشركة.</PlatformAlert>
      <section className={`${CARD} flex flex-col gap-3.5 p-6`}>
        <div className="flex flex-col gap-2.5">
          <h3 className={SECTION_TITLE}>بيانات الشركة</h3>
          <p className={SECTION_TEXT}>البيانات المعتمدة بعد اكتمال التهيئة</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {field('company-name', 'اسم الشركة', company.name)}
          {field('company-slug', 'المعرف الفريد', company.slug, true)}
        </div>
        <div className="border-t border-border" />
        <div className="flex flex-col gap-2.5">
          <h3 className={SECTION_TITLE}>السوبر أدمن</h3>
          <p className={SECTION_TEXT}>تم إنشاء الحساب ومنحه جميع صلاحيات إدارة الشركة تلقائيًا.</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {field('admin-name', 'الاسم الكامل', company.superAdminName)}
          {field('admin-email', 'البريد الإلكتروني', company.superAdminEmail, true)}
        </div>
      </section>
    </>
  );
}
