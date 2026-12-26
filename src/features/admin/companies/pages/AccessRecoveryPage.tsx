import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Checkbox, Textarea } from '@/ui';
import { AsyncState } from '@/components';
import { PATHS, platformCompanyPath } from '@/configs/paths';
import { PlatformAlert, PlatformButton, PlatformPage, Tile } from '@/features/platform';
import { CompanyCard } from '../components/CompanyCard.tsx';
import { MissingPage } from '../components/CompanyUi.tsx';
import { useCompany } from '../components/useCompany.ts';
import { requestAccessRecovery } from '../services/companiesApi.ts';
import type { PlatformCompany } from '../types/companies.types.ts';

const TITLE = 'استعادة حساب السوبر أدمن';
/** صف الإقرار: خلفية للصف ومربع أكبر، ويحمرّ عند غياب التحقق */
const CHECK_ROW =
  "rounded-sm [&>label]:min-h-13 [&>label]:items-center [&>label]:gap-3 [&>label]:px-4 [&_label_span_span]:text-[15px] [&_input]:m-0 [&_input]:size-5! [&_input]:appearance-none [&_input]:rounded-[6px] [&_input]:border [&_input]:bg-surface [&_input:checked]:border-primary [&_input:checked]:bg-primary [&_input:checked]:after:block [&_input:checked]:after:text-center [&_input:checked]:after:text-sm [&_input:checked]:after:leading-[18px] [&_input:checked]:after:font-bold [&_input:checked]:after:text-white [&_input:checked]:after:content-['✓']";
const LIST = { label: 'الشركات', href: `#${PATHS.admin.companies}` };

/** PA07: مساعدة استثنائية في استعادة وصول السوبر أدمن */
export function AccessRecoveryPage() {
  const query = useCompany();
  const navigate = useNavigate();

  if (query.data) return <Recovery company={query.data} />;
  if (query.data === null) return <MissingPage crumb="الشركات" title="الشركة غير موجودة" description="تحقق من الرابط أو ارجع إلى القائمة." backLabel="العودة إلى الشركات" onBack={() => navigate(PATHS.admin.companies)} />;
  return (
    <PlatformPage crumbs={[LIST, { label: 'الاستعادة' }]} title={TITLE}>
      <AsyncState isLoading={query.isLoading} isError={query.isError} onRetry={() => query.refetch()} />
    </PlatformPage>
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
  const invalid = touched && !confirmed;

  const step = recover.isSuccess ? (
    <Tile title="تم توثيق إجراء المساعدة">
      <div aria-live="polite" className="flex flex-col items-start gap-5">
        <PlatformAlert tone="success" title="تم تسجيل الإجراء في التدقيق المركزي">
          تم إثبات التحقق ومتابعة مسار الاستعادة المعتمد للحساب الحالي. لا يعني ذلك اكتمال تغيير بيانات المصادقة.
        </PlatformAlert>
        <PlatformButton onClick={toDetails}>العودة إلى تفاصيل الشركة</PlatformButton>
      </div>
    </Tile>
  ) : recover.isError ? (
    <Tile title="تعذر متابعة الاستعادة">
      <div aria-live="polite" className="flex flex-col gap-5">
        <PlatformAlert tone="danger" title="لم يكتمل الإجراء">
          لم يتم تأكيد نجاح الاستعادة. راجع متطلبات التحقق أو حالة الطلب قبل المحاولة مرة أخرى.
        </PlatformAlert>
        <div className="flex flex-wrap gap-3">
          {/* الإقرار والملاحظات تبقى محفوظة */}
          <PlatformButton onClick={() => { recover.reset(); setReviewing(false); }}>مراجعة التحقق</PlatformButton>
          <PlatformButton variant="secondary" onClick={toDetails}>العودة إلى التفاصيل</PlatformButton>
        </div>
      </div>
    </Tile>
  ) : reviewing ? (
    <Tile title="تأكيد متابعة الاستعادة" text={`${company.name}، حساب السوبر أدمن الحالي`}>
      <div className="flex flex-col gap-5">
        <PlatformAlert tone="success" title="تم التحقق من ممثل الشركة المخول">
          تتم المساعدة وفق مسار استعادة المصادقة المعتمد، ولا يتم إنشاء حساب آخر أو نقل الملكية.
        </PlatformAlert>
        <PlatformAlert tone="info" title="أثر تحديث المصادقة">
          عند نجاح تغيير كلمة المرور أو البريد المحقق أو إعادة إعداد التحقق الثنائي، تُلغى جميع جلسات الحساب ويُطلب تسجيل الدخول من جديد.
        </PlatformAlert>
        <p className="m-0 text-sm/6 text-text-muted">توثّق العملية في التدقيق المركزي، دون إظهار بيانات مالية أو أسرار مصادقة.</p>
        <div className="flex flex-wrap gap-3">
          <PlatformButton loading={recover.isPending} onClick={() => recover.mutate()}>تأكيد المتابعة</PlatformButton>
          <PlatformButton variant="secondary" disabled={recover.isPending} onClick={() => setReviewing(false)}>إلغاء</PlatformButton>
        </div>
      </div>
    </Tile>
  ) : (
    <Tile title="التحقق من ممثل الشركة المخول" text="يجب إتمام التحقق الموثوق وفق الإجراء الأمني المعتمد قبل المساعدة.">
      <form noValidate onSubmit={(e) => { e.preventDefault(); if (confirmed) setReviewing(true); }} className="flex flex-col gap-5">
        <div>
          <div className={`${CHECK_ROW} ${invalid ? 'bg-danger-soft [&_input]:border-danger' : 'bg-surface-2 [&_input]:border-border-control'}`}>
            <Checkbox
              id="recovery-confirmed"
              label="أؤكد إتمام التحقق الموثوق من ممثل الشركة المخول"
              checked={confirmed}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => { setConfirmed(e.target.checked); setTouched(true); }}
            />
          </div>
          {invalid && <p role="alert" className="m-0 mt-2 text-[13px] text-danger">لا يمكن متابعة الاستعادة قبل إتمام التحقق الموثوق.</p>}
        </div>
        <Textarea
          id="recovery-notes"
          label="ملاحظات توثيق التحقق"
          rows={3}
          placeholder="اكتب ملخصًا موجزًا لعملية التحقق، دون إدخال أسرار أو بيانات حساسة."
          value={notes}
          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setNotes(e.target.value)}
          onBlur={() => { if (notes.trim()) setTouched(true); }}
        />
        <div className="flex flex-wrap gap-3 max-[479px]:[&>button]:flex-1">
          <PlatformButton type="submit" disabled={!confirmed}>متابعة الاستعادة</PlatformButton>
          <PlatformButton variant="secondary" onClick={toDetails}>إلغاء</PlatformButton>
        </div>
      </form>
    </Tile>
  );

  return (
    <PlatformPage
      crumbs={[LIST, { label: company.name, href: `#${platformCompanyPath(company.id)}` }, { label: 'الاستعادة' }]}
      title={TITLE}
      subtitle="مسار استثنائي للحساب الحالي بعد تحقق موثوق من ممثل الشركة المخول."
      actions={<PlatformButton variant="secondary" onClick={toDetails}>العودة إلى التفاصيل</PlatformButton>}
      card={<CompanyCard company={company} />}
      aside={
        <PlatformAlert tone="warning" title="تنبيه أمني">
          يُستخدم هذا المسار فقط عند فقد الوصول الذاتي. لا ينشئ حسابًا بديلًا، ولا يتيح انتحال جلسة السوبر أدمن أو الوصول للبيانات المالية.
        </PlatformAlert>
      }
    >
      {step}
    </PlatformPage>
  );
}
