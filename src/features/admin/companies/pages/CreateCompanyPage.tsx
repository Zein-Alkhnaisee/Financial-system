import { useMutation, useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { TextField } from '@/ui';
import { PATHS, platformCompanyPath } from '@/configs/paths';
import { useHeaderMeta } from '@/layouts/DashboardLayout/HeaderActionsContext.tsx';
import { PlatformAlert, PlatformButton, platformInput } from '@/features/platform';
import { CARD, PageHeading } from '../components/CompanyUi.tsx';
import { CreationResult, ProgressStage } from '../components/CreationResult.tsx';
import { createCompanySchema } from '../schemas/companySchemas.ts';
import { CompanyError, createPlatformCompany } from '../services/companiesApi.ts';
import type { CreateCompanyInput } from '../types/companies.types.ts';

interface FieldConfig { name: keyof CreateCompanyInput; label: string; hint?: string; placeholder: string; ltr?: boolean; type?: string }

const COMPANY_FIELDS: FieldConfig[] = [
  { name: 'name', label: 'اسم الشركة *', placeholder: 'أدخل اسم الشركة' },
  { name: 'slug', label: 'المعرف الفريد للشركة *', placeholder: 'company-name', hint: 'معرف فريد للشركة داخل النظام.', ltr: true },
];
const ADMIN_FIELDS: FieldConfig[] = [
  { name: 'superAdminName', label: 'الاسم الكامل *', placeholder: 'أدخل الاسم الكامل' },
  { name: 'superAdminEmail', label: 'البريد الإلكتروني *', placeholder: 'admin@company.com', hint: 'يجب ألا يكون البريد مستخدمًا في أي حساب إداري.', ltr: true, type: 'email' },
];

/** PA09 إلى PA09-F */
export function CreateCompanyPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  useHeaderMeta({ title: 'إضافة شركة جديدة', breadcrumb: [{ label: 'الشركات' }, { label: 'إضافة شركة' }] });
  const { control, handleSubmit, setError } = useForm<CreateCompanyInput>({
    resolver: zodResolver(createCompanySchema),
    defaultValues: { name: '', slug: '', superAdminName: '', superAdminEmail: '' },
  });
  const create = useMutation({
    mutationFn: (input: CreateCompanyInput) => createPlatformCompany(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['platform', 'companies'] }),
    onError: (error) => {
      const code = error instanceof CompanyError ? error.code : 'failed';
      if (code === 'slug-taken') setError('slug', { message: 'هذا المعرف مستخدم مسبقًا. اختر معرفًا آخر.' });
      if (code === 'email-taken') setError('superAdminEmail', { message: 'البريد مستخدم بالفعل على مستوى النظام.' });
    },
  });
  const toList = () => navigate(PATHS.admin.companies);
  const fieldError = create.error instanceof CompanyError && create.error.code !== 'failed';
  const input = create.variables;

  if (create.isPending && input) {
    return (
      <CreationResult symbol="…" tone="info" title="جارٍ إنشاء الشركة" subtitle="يتم الآن تهيئة الشركة وحساب السوبر أدمن. يرجى الانتظار." input={input}>
        <ul className="m-3 flex list-none flex-col gap-2 p-0">
          <ProgressStage kind="active" state="اكتمل" label="التحقق من البيانات" />
          <ProgressStage kind="pending" state="جارٍ التنفيذ" label="تهيئة قاعدة بيانات الشركة والجداول والإعدادات" />
          <ProgressStage kind="neutral" state="بانتظار" label="إنشاء حساب السوبر أدمن ومنح الصلاحيات" />
        </ul>
        <PlatformButton disabled>جارٍ إنشاء الشركة…</PlatformButton>
      </CreationResult>
    );
  }

  if (create.data && input) {
    const company = create.data;
    return (
      <CreationResult symbol="✓" tone="success" title="تم إنشاء الشركة بنجاح" subtitle={`أصبحت ${company.name} متاحة ضمن قائمة الشركات.`} input={input}>
        <PlatformAlert tone="success" title="تم إنشاء السوبر أدمن">تم إنشاء الحساب ومنحه جميع صلاحيات إدارة الشركة. لا يتطلب ذلك صلاحيات مالية لمدير المنصة.</PlatformAlert>
        <div className="flex flex-wrap gap-3">
          <PlatformButton variant="primary" className="w-47.5" onClick={() => navigate(platformCompanyPath(company.id), { state: { created: true } })}>عرض تفاصيل الشركة</PlatformButton>
          <PlatformButton variant="secondary" className="w-43.5" onClick={toList}>العودة إلى الشركات</PlatformButton>
        </div>
      </CreationResult>
    );
  }

  if (create.isError && !fieldError && input) {
    return (
      <CreationResult symbol="!" tone="danger" title="تعذر إنشاء الشركة" subtitle="لم نتمكن من إتمام العملية. تحقق من التفاصيل ثم أعد المحاولة." input={input}>
        <PlatformAlert tone="danger" title="لم يتم تأكيد إنشاء الشركة">راجع قائمة الشركات للتأكد من الحالة قبل إعادة المحاولة، لتجنب التكرار.</PlatformAlert>
        <div className="flex flex-wrap gap-3">
          {/* القيم تبقى محفوظة في النموذج */}
          <PlatformButton className="w-43.5" onClick={() => create.reset()}>مراجعة البيانات</PlatformButton>
          <PlatformButton variant="secondary" className="w-44.5" onClick={toList}>العودة إلى الشركات</PlatformButton>
        </div>
      </CreationResult>
    );
  }

  const fields = (list: FieldConfig[]) => (
    <div className="grid items-start gap-5 sm:grid-cols-2">
      {list.map((f) => (
        <Controller key={f.name} name={f.name} control={control} render={({ field, fieldState }) => (
          <TextField id={f.name} name={f.name} label={f.label} hint={f.hint} placeholder={f.placeholder} type={f.type} dir={f.ltr ? 'ltr' : undefined} autoComplete="off" inputClassName={platformInput(!!fieldState.error)} error={fieldState.error?.message} value={field.value} onChange={field.onChange} />
        )} />
      ))}
    </div>
  );

  return (
    <>
      <PageHeading
        title="إضافة شركة جديدة"
        subtitle="أنشئ شركة مستقلة وحساب السوبر أدمن الخاص بها في خطوة واحدة."
        action={<PlatformButton variant="secondary" className="w-45" onClick={toList}>العودة إلى الشركات</PlatformButton>}
      />
      <form onSubmit={handleSubmit((values) => create.mutate(values))} noValidate className={`${CARD} flex flex-col gap-5 p-6`}>
        <div className="flex flex-col gap-4">
          <h3 className="m-0 text-lg font-bold text-heading">بيانات الشركة</h3>
          <p className="m-0 text-[13px] text-text-muted">الحقول المعلّمة بعلامة النجمة (*) إلزامية.</p>
        </div>
        {fields(COMPANY_FIELDS)}
        <div className="border-t border-border" />
        <div className="flex flex-col gap-4">
          <h3 className="m-0 text-lg font-bold text-heading">بيانات السوبر أدمن</h3>
          <p className="m-0 text-[13px] text-text-muted">سيُنشأ الحساب ضمن الشركة الجديدة فقط.</p>
        </div>
        {fields(ADMIN_FIELDS)}
        <PlatformAlert tone="info" title="صلاحيات السوبر أدمن">تُمنح جميع صلاحيات إدارة الشركة تلقائيًا، دون اختيار يدوي.</PlatformAlert>
        <div className="border-t border-border" />
        <div className="flex flex-wrap gap-3">
          <PlatformButton type="submit" variant="primary" className="w-45">إنشاء الشركة</PlatformButton>
          <PlatformButton variant="secondary" className="w-29" onClick={toList}>إلغاء</PlatformButton>
        </div>
      </form>
    </>
  );
}
