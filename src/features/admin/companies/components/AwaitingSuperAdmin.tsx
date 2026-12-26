import type { ReactNode } from 'react';
import { PlatformAlert, PlatformButton, PlatformStatus, SectionHeading } from '@/features/platform';
import type { PlatformCompany, SuperAdminInvitee } from '../types/companies.types.ts';
import type { InviteMode } from './InviteSuperAdminDialog.tsx';
import { CARD, CompanyStatus, PageHeading } from './CompanyUi.tsx';
import { clock, shortDate } from './companyFormat.ts';

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-[9px] bg-surface-2 px-3 py-2.5">
      <div className="text-sm font-medium text-text-muted">{label}</div>
      <div className="font-bold break-words text-heading">{children}</div>
    </div>
  );
}

const TITLE = 'm-0 text-lg font-bold text-heading';
const ROW = 'flex flex-wrap items-center justify-between gap-3';
const DIVIDER = 'border-t border-border';

/**
 * PA11: شركة نشطة بلا سوبر أدمن مفعّل.
 * المبلغ المدفوع وتعديل بيانات الشركة في التصميم لا endpoint لهما بعد، ورقم التواصل أُلغي بقرار.
 */
export function AwaitingSuperAdmin({ company, invitee, inviteeLoading, back, onInvite, onSuspend, onHistory }: {
  company: PlatformCompany;
  invitee: SuperAdminInvitee | null;
  inviteeLoading: boolean;
  back: ReactNode;
  onInvite: (mode: InviteMode) => void;
  onSuspend: () => void;
  onHistory: () => void;
}) {
  const unknown = inviteeLoading ? '…' : '—';
  return (
    <>
      <PageHeading
        title={company.name}
        subtitle={<>معرّف الشركة: <bdi dir="ltr">{company.slug}</bdi>&nbsp; • &nbsp;أنشئت <bdi dir="ltr">{shortDate(company.createdAt)}</bdi></>}
        action={back}
      />
      <section className={`${CARD} flex flex-col gap-4 p-4 min-[640px]:p-6`}>
        <div className={ROW}>
          <h3 className={TITLE}>بيانات الشركة</h3>
          <CompanyStatus status={company.status} />
        </div>
        <div className="grid gap-3 min-[640px]:grid-cols-3 min-[640px]:gap-5">
          <Field label="عدد المساهمين">{company.shareholdersCount ?? '—'}</Field>
          <Field label="عدد الأدمن">{company.adminsCount ?? '—'}</Field>
          <Field label="آخر تحديث للعدادات">
            {company.updatedAt ? <bdi dir="ltr">{shortDate(company.updatedAt)} · {clock(company.updatedAt)}</bdi> : 'لم يُحسب بعد'}
          </Field>
        </div>

        <div className={DIVIDER} />
        <div className={ROW}>
          <h3 className={TITLE}>دعوة السوبر أدمن</h3>
          <PlatformStatus kind="pending" label="بانتظار التفعيل" className="w-37.5" />
        </div>
        <div className="grid gap-3 min-[640px]:grid-cols-2 min-[640px]:gap-5">
          <Field label="الاسم">{invitee?.name ?? unknown}</Field>
          <Field label={invitee?.fromRequest ? 'البريد الإلكتروني (كما في طلب الإنشاء)' : 'البريد الإلكتروني'}>
            {invitee ? <bdi dir="ltr" className="break-all">{invitee.email}</bdi> : unknown}
          </Field>
        </div>
        <PlatformAlert tone="info" title="الحساب غير مفعّل بعد">
          {invitee || inviteeLoading
            ? 'تم إنشاء الشركة وإصدار دعوة للسوبر أدمن على البريد الإلكتروني. لا ينشأ حساب السوبر أدمن إلا عند قبول الدعوة.'
            : 'لم نجد بيانات الدعوة السابقة لهذه الشركة. أرسل دعوة بالاسم والبريد، ولا ينشأ حساب السوبر أدمن إلا عند قبولها.'}
        </PlatformAlert>
        <div className="flex flex-wrap gap-3 max-[479px]:[&>button]:w-full">
          {invitee || inviteeLoading ? (
            <>
              <PlatformButton className="w-50" disabled={inviteeLoading} onClick={() => onInvite('resend')}>إعادة إرسال الدعوة</PlatformButton>
              <PlatformButton variant="secondary" className="w-57.5" disabled={inviteeLoading} onClick={() => onInvite('replace')}>استبدال البريد الإلكتروني</PlatformButton>
            </>
          ) : (
            <PlatformButton className="w-50" onClick={() => onInvite('first')}>إرسال دعوة</PlatformButton>
          )}
        </div>

        <div className={DIVIDER} />
        <SectionHeading title="إدارة حالة الشركة" text="يمكن إيقاف الشركة بسبب إلزامي، ولا يؤدي ذلك إلى حذفها." />
        <div className="flex flex-wrap gap-3 max-[479px]:[&>button]:w-full">
          <PlatformButton variant="danger" className="w-45" onClick={onSuspend}>إيقاف الشركة</PlatformButton>
          {/* ليس في التصميم: يظهر فقط لشركة سبق إيقافها كي لا يضيع سجلها */}
          {company.history.some((e) => e.action !== 'created') && (
            <PlatformButton variant="secondary" className="w-45" onClick={onHistory}>عرض سجل الحالة</PlatformButton>
          )}
        </div>
      </section>
    </>
  );
}
