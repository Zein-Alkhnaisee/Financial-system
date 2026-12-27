import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { Checkbox, TextField, Textarea } from '@/ui';
import { isApiError } from '@/api';
import { AsyncState } from '@/components';
import { PATHS, platformCompanyPath } from '@/configs/paths';
import { Facts, PlatformAlert, PlatformButton, PlatformPage, Tile, platformInput } from '@/features/platform';
import { CompanyCard } from '../components/CompanyCard.tsx';
import { MissingPage } from '../components/CompanyUi.tsx';
import { clock, shortDate } from '../components/companyFormat.ts';
import { useCompany } from '../components/useCompany.ts';
import { recoverySchema, type RecoveryForm } from '../schemas/companySchemas.ts';
import { recoverSuperAdmin } from '../services/companiesApi.ts';
import type { PlatformCompany } from '../types/companies.types.ts';

const TITLE = 'استعادة حساب السوبر أدمن';
/** صف الإقرار: خلفية للصف ومربع أكبر، ويحمرّ عند غياب التحقق */
const CHECK_ROW =
  "rounded-sm [&>label]:min-h-13 [&>label]:items-center [&>label]:gap-3 [&>label]:px-4 [&_label_span_span]:text-[15px] [&_input]:m-0 [&_input]:size-5! [&_input]:appearance-none [&_input]:rounded-[6px] [&_input]:border [&_input]:bg-surface [&_input:checked]:border-primary [&_input:checked]:bg-primary [&_input:checked]:after:block [&_input:checked]:after:text-center [&_input:checked]:after:text-sm [&_input:checked]:after:leading-[18px] [&_input:checked]:after:font-bold [&_input:checked]:after:text-white [&_input:checked]:after:content-['✓']";
const LIST = { label: 'الشركات', href: `#${PATHS.admin.companies}` };

/** PA07: نقل حساب السوبر أدمن إلى بريد جديد حين يفقد الوصول إلى بريده */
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
  const [reviewing, setReviewing] = useState(false);
  const { control, handleSubmit, setError, getValues } = useForm<RecoveryForm>({
    resolver: zodResolver(recoverySchema),
    mode: 'onTouched',
    defaultValues: { newEmail: '', reason: '', verified: false },
  });
  const verified = useWatch({ control, name: 'verified' });
  const recover = useMutation({
    mutationFn: ({ newEmail, reason }: RecoveryForm) => recoverSuperAdmin(company.id, newEmail, reason),
    onError: (error) => {
      if (!isApiError(error)) return;
      // خطأ يخص حقلًا: نعود إلى النموذج ونعرضه عنده
      const email = error.code === 'EMAIL_TAKEN' ? 'البريد الإلكتروني مستخدم في حساب إداري. اختر بريدًا آخر.' : error.errors?.new_email?.[0];
      const reason = error.errors?.reason?.[0];
      if (email) setError('newEmail', { message: email });
      if (reason) setError('reason', { message: reason });
      if (email || reason) setReviewing(false);
    },
  });
  const toDetails = () => navigate(platformCompanyPath(company.id));
  const suspended = company.status === 'suspended';

  const step = recover.isSuccess ? (
    <Tile title="تم نقل حساب السوبر أدمن">
      <div aria-live="polite" className="flex flex-col items-start gap-5">
        <PlatformAlert tone="success" title="أُرسل رابط تعيين كلمة المرور">
          إلى <bdi dir="ltr" className="break-all">{recover.data.email}</bdi>، صالح حتى <bdi dir="ltr">{shortDate(recover.data.linkExpiresAt)} {clock(recover.data.linkExpiresAt)}</bdi>. إن انتهت صلاحيته، يطلب صاحب البريد «نسيت كلمة المرور» من صفحة الدخول.
        </PlatformAlert>
        <Facts className="w-full" rows={[
          ['السوبر أدمن', recover.data.name || '—'],
          ['البريد الجديد', <bdi key="email" dir="ltr" className="break-all">{recover.data.email}</bdi>],
        ]} />
        <PlatformButton onClick={toDetails}>العودة إلى تفاصيل الشركة</PlatformButton>
      </div>
    </Tile>
  ) : suspended ? (
    <Tile title="الشركة موقوفة">
      <div className="flex flex-col items-start gap-5">
        <PlatformAlert tone="warning" title="الاستعادة غير متاحة الآن">أعد تفعيل الشركة أولًا من صفحة تفاصيلها، ثم تابع استعادة الحساب.</PlatformAlert>
        <PlatformButton onClick={toDetails}>العودة إلى تفاصيل الشركة</PlatformButton>
      </div>
    </Tile>
  ) : reviewing ? (
    <Tile title="تأكيد نقل الحساب" text={`${company.name}، حساب السوبر أدمن الحالي`}>
      <div className="flex flex-col gap-5">
        <Facts rows={[
          ['البريد الجديد', <bdi key="email" dir="ltr" className="break-all">{getValues('newEmail').trim()}</bdi>],
          ['سبب الاستعادة', getValues('reason').trim()],
        ]} />
        <PlatformAlert tone="warning" title="أثر التأكيد فوري">
          تبطل كلمة المرور الحالية وتُلغى جميع جلسات الحساب. يصل رابط تعيين كلمة المرور إلى البريد الجديد لمدة 60 دقيقة، ويصل إشعار بالنقل إلى البريد القديم.
        </PlatformAlert>
        {recover.isError && (
          <PlatformAlert tone="danger" title="لم يتأكد نقل الحساب">{isApiError(recover.error) ? recover.error.message : 'حدث خطأ غير متوقع. أعد المحاولة.'}</PlatformAlert>
        )}
        <div className="flex flex-wrap gap-3">
          <PlatformButton variant="primary" loading={recover.isPending} onClick={handleSubmit((values) => recover.mutate(values))}>تأكيد نقل الحساب</PlatformButton>
          <PlatformButton variant="secondary" disabled={recover.isPending} onClick={() => { recover.reset(); setReviewing(false); }}>تعديل البيانات</PlatformButton>
        </div>
      </div>
    </Tile>
  ) : (
    <Tile title="التحقق من ممثل الشركة المخول" text="يجب إتمام التحقق الموثوق وفق الإجراء الأمني المعتمد قبل المساعدة.">
      <form noValidate onSubmit={handleSubmit(() => { recover.reset(); setReviewing(true); })} className="flex flex-col gap-5">
        <Controller name="newEmail" control={control} render={({ field, fieldState }) => (
          <TextField id="recovery-email" label="البريد الإلكتروني الجديد للسوبر أدمن *" hint="يصل إليه رابط تعيين كلمة المرور. يجب ألا يكون مستخدمًا في أي حساب إداري." type="email" dir="ltr" autoComplete="off" inputClassName={platformInput(!!fieldState.error)} error={fieldState.error?.message} value={field.value} onChange={field.onChange} />
        )} />
        <Controller name="reason" control={control} render={({ field, fieldState }) => (
          <Textarea
            id="recovery-reason"
            label="سبب الاستعادة وكيف تم التحقق *"
            rows={3}
            maxLength={500}
            placeholder="اكتب ملخصًا موجزًا لعملية التحقق، دون إدخال أسرار أو بيانات حساسة."
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
          />
        )} />
        <Controller name="verified" control={control} render={({ field, fieldState }) => (
          <div>
            <div className={`${CHECK_ROW} ${fieldState.error ? 'bg-danger-soft [&_input]:border-danger' : 'bg-surface-2 [&_input]:border-border-control'}`}>
              <Checkbox
                id="recovery-confirmed"
                label="أؤكد إتمام التحقق الموثوق من ممثل الشركة المخول"
                checked={field.value}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => field.onChange(e.target.checked)}
              />
            </div>
            {fieldState.error && <p role="alert" className="m-0 mt-2 text-[13px] text-danger">{fieldState.error.message}</p>}
          </div>
        )} />
        <div className="flex flex-wrap gap-3 max-[479px]:[&>button]:flex-1">
          <PlatformButton type="submit" variant="primary" disabled={!verified}>متابعة الاستعادة</PlatformButton>
          <PlatformButton variant="secondary" onClick={toDetails}>إلغاء</PlatformButton>
        </div>
      </form>
    </Tile>
  );

  return (
    <PlatformPage
      crumbs={[LIST, { label: company.name, href: `#${platformCompanyPath(company.id)}` }, { label: 'الاستعادة' }]}
      title={TITLE}
      subtitle="نقل الحساب الحالي إلى بريد جديد، بعد تحقق موثوق من ممثل الشركة المخول."
      actions={<PlatformButton variant="secondary" onClick={toDetails}>العودة إلى التفاصيل</PlatformButton>}
      card={<CompanyCard company={company} />}
      aside={
        <PlatformAlert tone="warning" title="تنبيه أمني">
          يُستخدم فقط حين يفقد السوبر أدمن الوصول إلى بريده. ينقل الحساب نفسه بصلاحياته وتاريخه ولا ينشئ حسابًا بديلًا، ولا يتيح انتحال جلسة السوبر أدمن أو الوصول للبيانات المالية.
        </PlatformAlert>
      }
    >
      {step}
    </PlatformPage>
  );
}
