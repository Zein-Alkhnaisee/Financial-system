import { useState, type ReactNode } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Checkbox, EmptyState, Textarea, TextField } from '@/ui';
import { AsyncState } from '@/components';
import { PATHS, platformCompanyPath } from '@/configs/paths';
import { useHeaderMeta } from '@/layouts/DashboardLayout/HeaderActionsContext.tsx';
import { PlatformAlert, PlatformButton, platformInput } from '@/features/platform';
import { CARD, PageHeading } from '../components/CompanyUi.tsx';
import { useCompany } from '../components/useCompany.ts';
import { requestAccessRecovery } from '../services/companiesApi.ts';
import type { PlatformCompany } from '../types/companies.types.ts';

const TITLE = 'استعادة حساب السوبر أدمن';
const SECTION_TITLE = 'm-0 text-lg font-bold text-heading';
const SECTION_TEXT = 'm-0 text-[13px] text-text-muted';
/** صف الإقرار: خلفية للصف ومربع أكبر، ويحمرّ عند غياب التحقق */
const CHECK_ROW =
  "rounded-[14px] [&>label]:min-h-11 [&>label]:items-center [&>label]:gap-2.5 [&>label]:px-3 [&_label_span_span]:text-[15px] [&_input]:m-0 [&_input]:size-5! [&_input]:appearance-none [&_input]:rounded-[6px] [&_input]:border [&_input]:bg-surface [&_input:checked]:border-primary [&_input:checked]:bg-primary [&_input:checked]:after:block [&_input:checked]:after:text-center [&_input:checked]:after:text-sm [&_input:checked]:after:leading-[18px] [&_input:checked]:after:font-bold [&_input:checked]:after:text-white [&_input:checked]:after:content-['✓']";
const NOTES = '[&_[data-rl-field]]:gap-3! [&_label]:font-bold! [&_textarea]:min-h-23! [&_textarea]:resize-none [&_textarea]:p-3.5 [&_textarea]:text-sm!';

/** PA07: مساعدة استثنائية في استعادة وصول السوبر أدمن */
export function AccessRecoveryPage() {
  const query = useCompany();
  const navigate = useNavigate();

  return (
    <AsyncState isLoading={query.isLoading} isError={query.isError} onRetry={() => query.refetch()}>
      {query.data ? (
        <Recovery company={query.data} />
      ) : (
        <div className={`${CARD} flex flex-col items-center gap-4 p-6`}>
          <EmptyState title="الشركة غير موجودة" description="تحقق من الرابط أو ارجع إلى القائمة." />
          <PlatformButton variant="secondary" className="w-45" onClick={() => navigate(PATHS.admin.companies)}>العودة إلى الشركات</PlatformButton>
        </div>
      )}
    </AsyncState>
  );
}

function Recovery({ company }: { company: PlatformCompany }) {
  const navigate = useNavigate();
  const [confirmed, setConfirmed] = useState(false);
  const [touched, setTouched] = useState(false);
  const [notes, setNotes] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const recover = useMutation({ mutationFn: () => requestAccessRecovery(company.id, notes) });
  const toDetails = () => navigate(platformCompanyPath(company.id));
  const onForm = !reviewing && recover.isIdle;
  useHeaderMeta({
    title: TITLE,
    breadcrumb: [{ label: 'الشركات' }, { label: company.name }, ...(onForm ? [{ label: 'الاستعادة' }] : [])],
  });

  if (recover.isSuccess) {
    return (
      <Result title="تم توثيق إجراء المساعدة">
        <PlatformAlert tone="success" title="تم تسجيل الإجراء في التدقيق المركزي">
          تم إثبات التحقق ومتابعة مسار الاستعادة المعتمد للحساب الحالي. لا يعني ذلك اكتمال تغيير بيانات المصادقة.
        </PlatformAlert>
        <PlatformButton className="w-55 self-start" onClick={toDetails}>العودة إلى تفاصيل الشركة</PlatformButton>
      </Result>
    );
  }

  if (recover.isError) {
    return (
      <Result title="تعذر متابعة الاستعادة">
        <PlatformAlert tone="danger" title="لم يكتمل الإجراء">
          لم يتم تأكيد نجاح الاستعادة. راجع متطلبات التحقق أو حالة الطلب قبل المحاولة مرة أخرى.
        </PlatformAlert>
        <div className="flex flex-wrap gap-3">
          {/* الإقرار والملاحظات تبقى محفوظة */}
          <PlatformButton className="w-45" onClick={() => { recover.reset(); setReviewing(false); }}>مراجعة التحقق</PlatformButton>
          <PlatformButton variant="secondary" className="w-45" onClick={toDetails}>العودة إلى التفاصيل</PlatformButton>
        </div>
      </Result>
    );
  }

  if (reviewing) {
    return (
      <section className={`${CARD} flex flex-col gap-5 p-7`}>
        <div className="flex flex-col gap-4">
          <h2 className={SECTION_TITLE}>تأكيد متابعة الاستعادة</h2>
          <p className={SECTION_TEXT}>{company.name} · حساب السوبر أدمن الحالي</p>
        </div>
        <PlatformAlert tone="success" title="تم التحقق من ممثل الشركة المخول">
          تتم المساعدة وفق مسار استعادة المصادقة المعتمد، ولا يتم إنشاء حساب آخر أو نقل الملكية.
        </PlatformAlert>
        <PlatformAlert tone="info" title="أثر تحديث المصادقة">
          عند نجاح تغيير كلمة المرور أو البريد المحقق أو إعادة إعداد التحقق الثنائي، تُلغى جميع جلسات الحساب ويُطلب تسجيل الدخول من جديد.
        </PlatformAlert>
        <p className="m-0 text-sm text-text-muted">توثّق العملية في التدقيق المركزي، دون إظهار بيانات مالية أو أسرار مصادقة.</p>
        <div className="flex flex-wrap gap-3">
          <PlatformButton className="w-45" loading={recover.isPending} onClick={() => recover.mutate()}>تأكيد المتابعة</PlatformButton>
          <PlatformButton variant="secondary" className="w-32.5" disabled={recover.isPending} onClick={() => setReviewing(false)}>إلغاء</PlatformButton>
        </div>
      </section>
    );
  }

  const invalid = touched && !confirmed;
  const field = (id: string, label: string, value: string, ltr = false) => (
    <TextField id={id} label={label} value={value} disabled dir={ltr ? 'ltr' : undefined} inputClassName={platformInput()} />
  );

  return (
    <>
      <PageHeading
        title="مساعدة في استعادة الوصول"
        subtitle="مسار استثنائي للحساب الحالي بعد تحقق موثوق من ممثل الشركة المخول."
        action={<PlatformButton variant="secondary" className="w-45" onClick={toDetails}>العودة إلى التفاصيل</PlatformButton>}
      />
      <PlatformAlert tone="warning" title="تنبيه أمني">
        يُستخدم هذا المسار فقط عند فقد الوصول الذاتي. لا ينشئ حسابًا بديلًا، ولا يتيح انتحال جلسة السوبر أدمن أو الوصول للبيانات المالية.
      </PlatformAlert>
      <form
        noValidate
        onSubmit={(e) => { e.preventDefault(); if (confirmed) setReviewing(true); }}
        className={`${CARD} flex flex-col gap-4 p-6`}
      >
        <div className="flex flex-col gap-3.5">
          <h3 className={SECTION_TITLE}>الحساب المعني</h3>
          <p className={SECTION_TEXT}>{company.name} · الحساب الحالي للسوبر أدمن</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {field('recovery-name', 'اسم الشركة', company.name)}
          {field('recovery-slug', 'معرف الشركة', company.slug, true)}
        </div>
        <div className="mt-2 border-t border-border" />
        <div className="flex flex-col gap-3.5">
          <h3 className={SECTION_TITLE}>التحقق من ممثل الشركة المخول</h3>
          <p className={SECTION_TEXT}>يجب إتمام التحقق الموثوق وفق الإجراء الأمني المعتمد قبل المساعدة.</p>
        </div>
        <div className={`${CHECK_ROW} ${invalid ? 'bg-danger-soft [&_input]:border-danger' : 'bg-surface-2 [&_input]:border-border-control'}`}>
          <Checkbox
            id="recovery-confirmed"
            label="أؤكد إتمام التحقق الموثوق من ممثل الشركة المخول"
            checked={confirmed}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => { setConfirmed(e.target.checked); setTouched(true); }}
          />
        </div>
        {invalid && <p role="alert" className="m-0 text-[13px] text-danger">لا يمكن متابعة الاستعادة قبل إتمام التحقق الموثوق.</p>}
        <div className={NOTES}>
          <Textarea
            id="recovery-notes"
            label="ملاحظات توثيق التحقق"
            rows={3}
            placeholder="اكتب ملخصًا موجزًا لعملية التحقق، دون إدخال أسرار أو بيانات حساسة."
            value={notes}
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setNotes(e.target.value)}
            onBlur={() => { if (notes.trim()) setTouched(true); }}
          />
        </div>
        <div className="flex flex-wrap gap-3">
          <PlatformButton type="submit" className="w-47.5" disabled={!confirmed}>متابعة الاستعادة</PlatformButton>
          <PlatformButton variant="secondary" className="w-30" onClick={toDetails}>إلغاء</PlatformButton>
        </div>
      </form>
    </>
  );
}

function Result({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={`${CARD} flex flex-col gap-5 p-6 sm:p-9`} aria-live="polite">
      <h2 className="m-0 text-center text-[26px] font-bold leading-[1.45] text-heading">{title}</h2>
      {children}
    </section>
  );
}
