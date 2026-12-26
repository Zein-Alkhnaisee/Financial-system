import { useMutation, useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { TextField } from '@/ui';
import { isApiError } from '@/api';
import { PATHS, platformCompanyRequestPath } from '@/configs/paths';
import { useHeaderMeta } from '@/layouts/DashboardLayout/HeaderActionsContext.tsx';
import { PlatformAlert, PlatformButton, SectionHeading, platformInput } from '@/features/platform';
import { CARD, PageHeading } from '../components/CompanyUi.tsx';
import { createCompanySchema } from '../schemas/companySchemas.ts';
import { createCompany } from '../services/provisioningApi.ts';
import type { CreateCompanyInput } from '../types/companies.types.ts';

interface FieldConfig { name: keyof CreateCompanyInput; label: string; hint?: string; placeholder: string; ltr?: boolean; type?: string }

const COMPANY_FIELDS: FieldConfig[] = [
  { name: 'name', label: 'اسم الشركة *', placeholder: 'أدخل اسم الشركة' },
  { name: 'slug', label: 'المعرف الفريد للشركة *', placeholder: 'company-name', hint: 'أحرف إنجليزية صغيرة وأرقام وشرطة، ويبدأ بحرف.', ltr: true },
];
const ADMIN_FIELDS: FieldConfig[] = [
  { name: 'superAdminName', label: 'الاسم الكامل *', placeholder: 'أدخل الاسم الكامل' },
  { name: 'superAdminEmail', label: 'البريد الإلكتروني *', placeholder: 'admin@company.com', hint: 'تصل إليه دعوة التفعيل. يجب ألا يكون مستخدمًا في أي حساب إداري.', ltr: true, type: 'email' },
];

/** أسماء الحقول في الخادم ← أسماؤها في النموذج */
const SERVER_FIELDS = { name: 'name', slug: 'slug', admin_name: 'superAdminName', admin_email: 'superAdminEmail' } as const;

/** أخطاء الخادم التي تخص حقلًا بعينه */
function serverFieldErrors(error: unknown): Array<[keyof CreateCompanyInput, string]> {
  if (!isApiError(error)) return [];
  if (error.code.startsWith('TENANT_SLUG_')) return [['slug', error.message]];
  if (error.code === 'EMAIL_TAKEN') return [['superAdminEmail', error.message]];
  return Object.entries(SERVER_FIELDS).flatMap(([key, field]) => (error.errors?.[key]?.[0] ? [[field, error.errors[key][0]] as [keyof CreateCompanyInput, string]] : []));
}

/** PA09: يرسل طلب الإنشاء، ثم تتابعه CompanyRequestPage */
export function CreateCompanyPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  useHeaderMeta({ title: 'إضافة شركة جديدة', breadcrumb: [{ label: 'الشركات', href: `#${PATHS.admin.companies}` }, { label: 'إضافة شركة' }] });
  const { control, handleSubmit, setError } = useForm<CreateCompanyInput>({
    resolver: zodResolver(createCompanySchema),
    defaultValues: { name: '', slug: '', superAdminName: '', superAdminEmail: '' },
  });
  const create = useMutation({
    mutationFn: createCompany,
    onSuccess: (request) => {
      queryClient.setQueryData(['platform', 'request', request.id], request);
      void queryClient.invalidateQueries({ queryKey: ['platform', 'requests'] });
      navigate(platformCompanyRequestPath(request.id), { replace: true });
    },
    onError: (error) => serverFieldErrors(error).forEach(([field, message]) => setError(field, { message })),
  });
  const toList = () => navigate(PATHS.admin.companies);
  const generalError = create.isError && serverFieldErrors(create.error).length === 0;

  const fields = (list: FieldConfig[]) => (
    <div className="grid items-start gap-5 min-[640px]:grid-cols-2">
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
        subtitle="أنشئ شركة مستقلة، وتُرسل دعوة التفعيل إلى السوبر أدمن الخاص بها."
        action={<PlatformButton variant="secondary" className="w-45" onClick={toList}>العودة إلى الشركات</PlatformButton>}
      />
      <form onSubmit={handleSubmit((values) => create.mutate(values))} noValidate className={`${CARD} flex flex-col gap-5 p-4 min-[640px]:p-6`}>
        <SectionHeading title="بيانات الشركة" text="الحقول المعلّمة بعلامة النجمة (*) إلزامية." />
        {fields(COMPANY_FIELDS)}
        <div className="border-t border-border" />
        <SectionHeading title="بيانات السوبر أدمن" text="المسؤول الأول عن الشركة. حسابه ضمن هذه الشركة فقط." />
        {fields(ADMIN_FIELDS)}
        <PlatformAlert tone="info" title="كيف يدخل السوبر أدمن؟">تصله دعوة على بريده صالحة 48 ساعة، ويضع كلمة مروره بنفسه. يملك جميع صلاحيات إدارة شركته تلقائيًا.</PlatformAlert>
        {generalError && (
          <PlatformAlert title="تعذر إرسال الطلب">
            {isApiError(create.error) ? create.error.message : 'حدث خطأ غير متوقع.'} يمكنك إعادة الإرسال بأمان، فالبيانات نفسها لا تنشئ طلبًا ثانيًا.
          </PlatformAlert>
        )}
        <div className="border-t border-border" />
        <div className="flex flex-wrap gap-3">
          <PlatformButton type="submit" variant="primary" className="w-45" loading={create.isPending}>إنشاء الشركة</PlatformButton>
          <PlatformButton variant="secondary" className="w-29" onClick={toList}>إلغاء</PlatformButton>
        </div>
      </form>
    </>
  );
}
